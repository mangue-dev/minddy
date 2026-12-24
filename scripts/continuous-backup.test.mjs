import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  chooseBase, chooseFiles, createService, expiredFiles, fullBackupsToKeep, hasGap, neededSegments,
  parseListing, parseMoment, scanFiles, tarProblems, usableBases, walgEnvironment,
} from "../deploy/self-hosted/continuous-backup.mjs";

const SETTINGS = {
  MINDDY_BACKUP_S3_ENDPOINT: "https://s3.example.com/",
  MINDDY_BACKUP_S3_BUCKET: "backups",
  MINDDY_BACKUP_S3_PREFIX: "/minddy/",
  MINDDY_BACKUP_S3_ACCESS_KEY_ID: "id",
  MINDDY_BACKUP_S3_SECRET_ACCESS_KEY: "secret",
  MINDDY_BACKUP_CONTINUOUS_ID: "20261224T160000Z-1a2b",
  MINDDY_BACKUP_CONTINUOUS_KEY: "ab".repeat(32),
};
const segment = (number) => `0000000100000000000000${number.toString(16).toUpperCase().padStart(2, "0")}`;

test("WAL-G gets one folder per chain, the encryption key and nothing it does not need", () => {
  const env = walgEnvironment({ ...SETTINGS, PGHOST: "db", UNRELATED: "x" });
  assert.equal(env.WALG_S3_PREFIX, "s3://backups/minddy/continuous/20261224T160000Z-1a2b");
  assert.equal(env.AWS_ENDPOINT, "https://s3.example.com");
  assert.equal(env.WALG_LIBSODIUM_KEY, SETTINGS.MINDDY_BACKUP_CONTINUOUS_KEY);
  assert.equal(env.PGHOST, "db");
  assert.ok(!("UNRELATED" in env));
});

test("backups never leave without a key or over plain HTTP", () => {
  assert.throws(() => walgEnvironment({ ...SETTINGS, MINDDY_BACKUP_CONTINUOUS_KEY: "" }), /MINDDY_BACKUP_CONTINUOUS_KEY missing/);
  assert.throws(() => walgEnvironment({ ...SETTINGS, MINDDY_BACKUP_CONTINUOUS_KEY: "short" }), /64 hexadecimal/);
  assert.throws(() => walgEnvironment({ ...SETTINGS, MINDDY_BACKUP_S3_ENDPOINT: "http://s3.example.com" }), /https/);
});

test("retention keeps a full backup at least as old as the days asked for", () => {
  assert.equal(fullBackupsToKeep(undefined), 4);
  assert.equal(fullBackupsToKeep("7"), 2);
  assert.equal(fullBackupsToKeep("30"), 6);
  for (const value of ["3", "1.5", "many", "400"]) assert.throws(() => fullBackupsToKeep(value), /from 7 to 365/);
});

test("WAL files follow each other across the end of a log file", () => {
  assert.equal(hasGap("0000000100000000000000FF", "000000010000000100000000"), false);
  assert.equal(hasGap(segment(3), segment(3)), false);
  assert.equal(hasGap(segment(3), segment(5)), true);
});

test("a restore reads the WAL files between its bounds and refuses a missing one", () => {
  const names = [segment(6), segment(4), segment(5), "00000002.history", segment(7), `${segment(4)}.00000028.backup`];
  assert.deepEqual(neededSegments(names, segment(4), segment(6)), [segment(4), segment(5), segment(6)]);
  assert.deepEqual(neededSegments(names, segment(5), null), [segment(5), segment(6), segment(7)]);
  assert.throws(() => neededSegments([segment(4), segment(6)], segment(4), null), /0000000000000005 is missing/);
  assert.throws(() => neededSegments([segment(4)], segment(4), segment(5)), /0000000000000005 is missing/);
  assert.throws(() => neededSegments([], segment(4), null), /0000000000000004 is missing/);
});

test("a moment needs its time zone and cannot be in the future", () => {
  const now = Date.parse("2026-12-24T16:00:00Z");
  assert.equal(parseMoment("latest", now), null);
  assert.equal(parseMoment("2026-12-24T15:30+01:00", now), Date.parse("2026-12-24T14:30:00Z"));
  assert.equal(parseMoment("2026-12-24 14:30:05Z", now), Date.parse("2026-12-24T14:30:05Z"));
  for (const text of ["2026-12-24T14:30:00", "yesterday", "2026-13-40T10:00Z", "", undefined]) assert.throws(() => parseMoment(text, now), /time zone/);
  assert.throws(() => parseMoment("2026-12-25T00:00:00Z", now), /future/);
});

test("a restore starts from the last base finished before the moment and stops at the next one", () => {
  const base = (day, number) => ({
    backup_name: `base_${day}`, finish_time: `2026-12-${day}T01:00:10.5Z`, wal_file_name: segment(number), finish_lsn: (number + 1) * 16 * 1024 * 1024 + 40,
  });
  const bases = [base(22, 9), base(20, 1), base(21, 5)];
  const chosen = chooseBase(bases, Date.parse("2026-12-21T12:00:00Z"));
  assert.equal(chosen.base.backup_name, "base_21");
  assert.equal(chosen.last, segment(10), "the WAL file the next base backup finished in");
  assert.equal(chooseBase(bases, Date.parse("2026-12-23T00:00:00Z")).last, null);
  assert.equal(chooseBase(bases, null).base.backup_name, "base_22");
  assert.throws(() => chooseBase(bases, Date.parse("2026-12-20T00:00:00Z")), /go back to 2026-12-20T01:00:10Z/);
  assert.throws(() => chooseBase([], null), /no complete base backup/);
});

test("a base backup whose WAL files are not all stored is passed over", () => {
  const segmentBytes = 16 * 1024 * 1024;
  const older = { finish_time: "2026-12-24T01:00:05Z", wal_file_name: segment(2), finish_lsn: 3 * segmentBytes + 40 };
  const newer = { finish_time: "2026-12-25T01:00:05Z", wal_file_name: segment(6), finish_lsn: 7 * segmentBytes + 40 };
  const upTo = (last) => Array.from({ length: last - 1 }, (_, index) => segment(index + 2));
  assert.deepEqual(usableBases([older, newer], upTo(6)), [older]);
  assert.deepEqual(usableBases([older, newer], upTo(7)), [older, newer]);
  assert.deepEqual(usableBases([{ ...older, finish_lsn: 3 * segmentBytes }], [segment(2)]).length, 1, "a backup that ends on the edge of a WAL file does not need the next one");
  assert.deepEqual(usableBases([{ ...older, finish_time: "" }], upTo(7)), []);
});

test("the Storage archives of a moment go from the full one before it to the first one after it", () => {
  const names = ["20261220T010000Z.full.tar", "20261220T020000Z.part.tar", "20261220T030000Z.part.tar", "20261227T010000Z.full.tar", "20261227T020000Z.part.tar"];
  const at = (text) => chooseFiles(names, Date.parse(text));
  assert.deepEqual(at("2026-12-20T01:30:00Z"), names.slice(0, 2));
  assert.deepEqual(at("2026-12-25T00:00:00Z"), names.slice(0, 4), "a file added after the last partial copy is in the next full one");
  assert.deepEqual(at("2026-12-28T00:00:00Z"), names.slice(3));
  assert.deepEqual(at("2026-12-19T00:00:00Z"), names.slice(0, 1));
  assert.deepEqual(chooseFiles(names, null), names.slice(3));
  assert.deepEqual(chooseFiles([], null), []);
  assert.deepEqual(expiredFiles(names, Date.parse("2026-12-27T00:59:00Z")), []);
  assert.deepEqual(expiredFiles(names, Date.parse("2026-12-27T03:00:00Z")), names.slice(0, 3));
});

test("the listing of WAL-G gives the object names", () => {
  assert.deepEqual(parseListing([
    "type size    last modified                     name",
    "dir  0       0001-01-01 00:00:00 +0000 UTC     storage/",
    "obj  809332  2026-12-20 16:08:51.727 +0000 UTC 000000010000000000000017.zst                  ",
  ].join("\n")), ["000000010000000000000017"]);
});

test("a file deleted while tar reads is no failure, an unreadable one is", () => {
  assert.deepEqual(tarProblems("tar: a/b: Cannot stat: No such file or directory\ntar: Exiting with failure status due to previous errors\n"), []);
  assert.equal(tarProblems("tar: a/b: Cannot open: Permission denied\n").length, 1);
});

/** The service on a virtual clock, with a WAL-G that records its calls and fails on request. */
function service(t) {
  const dir = mkdtempSync(join(tmpdir(), "continuous-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const folder of ["state", "spool/archive_status", "storage/a"]) mkdirSync(join(dir, folder), { recursive: true });
  const calls = join(dir, "calls");
  writeFileSync(calls, "");
  writeFileSync(join(dir, "wal-g"), `#!/bin/sh
echo "$*" >> "${calls}"
[ "$2" = put ] && cat > /dev/null
case "$1 $2" in "st ls") cat "${dir}/listing" 2>/dev/null ;; "backup-list --detail") cat "${dir}/bases" 2>/dev/null || echo '[]' ;; esac
if [ -f "${dir}/fail" ] && echo "$*" | grep -q "$(cat "${dir}/fail")"; then echo "ERROR: bucket unreachable" >&2; exit 1; fi
exit 0
`);
  chmodSync(join(dir, "wal-g"), 0o755);
  // GNU tar's options, which macOS does not have: record the paths it is given.
  writeFileSync(join(dir, "tar"), `#!/bin/sh\ntr '\\0' '\\n' | tee "${dir}/sent"\n`);
  chmodSync(join(dir, "tar"), 0o755);
  const clock = { now: Date.parse("2026-12-24T16:00:00Z") };
  const lines = [];
  const make = () => createService({
    walg: join(dir, "wal-g"), tar: join(dir, "tar"), env: { PATH: process.env.PATH }, keepFull: 4, stateDir: join(dir, "state"), spool: join(dir, "spool"),
    storage: join(dir, "storage"), dataDir: "/data", now: () => clock.now, log: (line) => lines.push(line),
  });
  const read = (file) => (existsSync(join(dir, "state", file)) ? readFileSync(join(dir, "state", file), "utf8").trim() : null);
  const take = () => { const text = readFileSync(calls, "utf8").trim(); writeFileSync(calls, ""); return text ? text.split("\n") : []; };
  return { dir, clock, lines, make, read, take, spool: (name) => writeFileSync(join(dir, "spool", name), "wal"), failOn: (pattern) => (pattern ? writeFileSync(join(dir, "fail"), pattern) : rmSync(join(dir, "fail"), { force: true })) };
}

test("the spool leaves oldest first and each file goes only once it is stored", async (t) => {
  const { dir, make, spool, take, read, failOn } = service(t);
  for (const name of [segment(3), segment(2), `${segment(4)}.tmp`]) spool(name);
  const running = make();
  await running.sendWal();
  assert.deepEqual(take(), [segment(2), segment(3)].map((name) => `wal-push ${dir}/spool/${name}`));
  assert.deepEqual(readdirSync(join(dir, "spool")).toSorted(), [`${segment(4)}.tmp`, "archive_status"].toSorted());
  assert.equal(read("last-sent"), "2026-12-24T16:00:00.000Z");
  spool(segment(4));
  failOn("wal-push");
  await assert.rejects(running.sendWal(), /bucket unreachable/);
  assert.ok(existsSync(join(dir, "spool", segment(4))), "a file that was not stored stays in the spool");
});

test("missing WAL files ask for a full base backup, and the administration is told until it exists", async (t) => {
  const { make, spool, take, read, clock } = service(t);
  const running = make();
  running.save();
  assert.ok(read("unsaved-since"), "nothing can be restored before the first base backup");
  await running.jobs();
  assert.ok(take().includes("backup-push /data"));
  assert.equal(read("unsaved-since"), null);
  spool(segment(2));
  await running.sendWal();
  clock.now += 60_000;
  spool(segment(9));
  await running.sendWal();
  assert.equal(read("unsaved-since"), "2026-12-24T16:01:00.000Z");
  take();
  await running.jobs();
  assert.ok(take().includes("backup-push /data --full"));
  assert.equal(read("unsaved-since"), null);
});

test("a base backup is taken once a day after 01:00 UTC, and a failed one again an hour later", async (t) => {
  const { make, take, clock, failOn } = service(t);
  const running = make();
  const bases = async (time) => { clock.now = Date.parse(time); await running.jobs(); return take().filter((call) => call.startsWith("backup-push")).length; };
  assert.equal(await bases("2026-12-24T16:00:00Z"), 1);
  assert.equal(await bases("2026-12-25T00:30:00Z"), 0);
  failOn("backup-push");
  assert.equal(await bases("2026-12-25T01:00:00Z"), 1);
  failOn(null);
  assert.equal(await bases("2026-12-25T01:30:00Z"), 0);
  assert.equal(await bases("2026-12-25T02:00:00Z"), 1);
  assert.equal(await bases("2026-12-25T05:00:00Z"), 0);
  assert.equal(await make().jobs().then(() => take().filter((call) => call.startsWith("backup-push")).length), 0, "a restart does not take another one");
});

test("Storage files leave once each, with a full copy every week", async (t) => {
  const { dir, make, take, clock, read, failOn } = service(t);
  const running = make();
  const copies = async () => { await running.jobs(); return take().filter((call) => call.startsWith("st put")).map((call) => call.split("/").at(-1)); };
  writeFileSync(join(dir, "storage/a/one"), "1");
  assert.deepEqual(await copies(), ["20261224T160000Z.full.tar"]);
  clock.now += 3_600_000;
  assert.deepEqual(await copies(), [], "nothing changed");
  writeFileSync(join(dir, "storage/a/two"), "2");
  clock.now += 3_600_000;
  failOn("st put");
  assert.equal((await copies()).length, 1);
  assert.equal(read("unsaved-since"), "2026-12-24T17:00:00.000Z", "files since the last good copy are not saved");
  failOn(null);
  clock.now += 600_000;
  assert.deepEqual(await copies(), ["20261224T181000Z.part.tar"], "the file that failed to leave is sent again");
  assert.equal(readFileSync(join(dir, "sent"), "utf8"), "a/two\n", "and only that one");
  assert.equal(read("unsaved-since"), null);
  clock.now += 7 * 24 * 3_600_000;
  assert.match((await copies())[0], /\.full\.tar$/);
  assert.deepEqual(Object.keys(scanFiles(join(dir, "storage"))).toSorted(), ["a/one", "a/two"]);
});
