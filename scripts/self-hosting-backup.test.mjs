import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { buffer } from "node:stream/consumers";
import { test } from "node:test";

import {
  archiveName, assertFreeSpace, assertRestorable, backupId, CHUNK_BYTES, checkFiles, compareCounts, compareReleases,
  countRowsSql, createBackup, createDecryptor, createEncryptor, dataRestoreList, decodeHeader, expiredArchives,
  openArchive, parseArchiveName, parseTocLine, readArchiveHeader, readPassphrase, remoteSettings, requiredSpace,
  signS3Request, uploadArchive, verifyRestoreList, walkFiles,
} from "./self-hosting-backup.mjs";
import { backupSettings } from "./self-hosting-ops.mjs";

const FAST = { kdf: { N: 1024, r: 8, p: 1 } };
const PASSPHRASE = "correct horse battery staple";
const TAR = process.env.MINDDY_TAR || "tar";
const GNU_TAR = /GNU tar/.test(spawnSync(TAR, ["--version"], { encoding: "utf8" }).stdout ?? "");

function temporary(t) {
  const dir = mkdtempSync(join(tmpdir(), "minddy-backup-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

async function seal(data, passphrase = PASSPHRASE) {
  return buffer(Readable.from([data]).pipe(createEncryptor(passphrase, { release: "0.51.0" }, FAST)));
}

async function open(data, passphrase = PASSPHRASE) {
  return buffer(Readable.from([data]).pipe(createDecryptor(passphrase)));
}

test("an archive decrypts to the bytes it was made from, at any size", async () => {
  for (const size of [0, 1, CHUNK_BYTES - 1, CHUNK_BYTES, CHUNK_BYTES + 1, 3 * CHUNK_BYTES + 17]) {
    const plain = randomBytes(size);
    const sealed = await seal(plain);
    assert.ok(sealed.subarray(0, 8).equals(Buffer.from("MINDDYBK")), `magic at size ${size}`);
    assert.ok((await open(sealed)).equals(plain), `round trip at size ${size}`);
  }
});

test("the header is readable without the passphrase and authenticated with it", async (t) => {
  const sealed = await seal(Buffer.from("data"));
  const { meta } = decodeHeader(sealed);
  assert.equal(meta.release, "0.51.0");
  assert.equal(meta.kdf.name, "scrypt");
  const file = join(temporary(t), "a.minddy-backup");
  writeFileSync(file, sealed);
  assert.equal(readArchiveHeader(file).release, "0.51.0");

  // Editing the clear header (here the release) breaks every record.
  const edited = Buffer.from(sealed.toString("latin1").replace('"0.51.0"', '"0.51.1"'), "latin1");
  await assert.rejects(open(edited), /passphrase does not open this archive/);
});

test("a wrong passphrase, a changed byte or a cut-off end is refused", async () => {
  const plain = randomBytes(2 * CHUNK_BYTES + 5);
  const sealed = await seal(plain);
  await assert.rejects(open(sealed, "another passphrase entirely"), /passphrase does not open this archive/);

  const changed = Buffer.from(sealed);
  changed[changed.length - CHUNK_BYTES] ^= 1;
  await assert.rejects(open(changed), /damaged at block/);

  // Cutting at a record boundary leaves valid records but no final one.
  const { length } = decodeHeader(sealed);
  await assert.rejects(open(sealed.subarray(0, length + 2 * (CHUNK_BYTES + 16))), /damaged at block 2/);
  await assert.rejects(open(sealed.subarray(0, length + 3)), /cut off|passphrase does not open/);
  await assert.rejects(open(sealed.subarray(0, 10)), /ends before its header/);
});

test("a header asking for an unbounded key derivation is refused before deriving", () => {
  const header = (kdf) => {
    const json = Buffer.from(JSON.stringify({ chunkBytes: CHUNK_BYTES, kdf: { name: "scrypt", salt: "AAAA", r: 8, p: 1, ...kdf } }));
    const length = Buffer.alloc(4);
    length.writeUInt32BE(json.length);
    return Buffer.concat([Buffer.from("MINDDYBK"), Buffer.from([1]), length, json]);
  };
  assert.ok(decodeHeader(header({ N: 1024 })));
  assert.throws(() => decodeHeader(header({ N: 2 ** 24 })), /unsupported key derivation/);
  assert.throws(() => decodeHeader(header({ N: 1000 })), /unsupported key derivation/);
  assert.throws(() => decodeHeader(Buffer.from("NOTMINDDY.........")), /not a minddy backup archive/);
});

test("archive names carry the UTC time and the release, and sort by time", () => {
  const id = backupId(new Date("2026-12-12T03:30:05.123Z"));
  assert.equal(id, "20261212T033005Z");
  const name = archiveName(id, "0.51.0");
  assert.equal(name, "minddy-20261212T033005Z-v0.51.0.minddy-backup");
  assert.deepEqual(parseArchiveName(name), { id, release: "0.51.0", time: Date.parse("2026-12-12T03:30:05Z") });
  assert.equal(parseArchiveName("minddy-20261212T033005Z-v0.51.0.minddy-backup.partial"), null);
  assert.equal(parseArchiveName("notes.txt"), null);
});

test("retention keeps the newest archive of each recent day and week", () => {
  const names = [];
  for (let day = 0; day < 40; day += 1) {
    const date = new Date(Date.UTC(2026, 11, 31 - day, 3, 30));
    names.push(archiveName(backupId(date), "0.51.0"));
    if (day === 0) names.push(archiveName(backupId(new Date(date.getTime() - 3600_000)), "0.51.0"));
  }
  names.push("unrelated.txt");
  const expired = new Set(expiredArchives(names, { keepDaily: 7, keepWeekly: 4 }));
  const kept = names.filter((name) => !expired.has(name) && name.endsWith(".minddy-backup"));
  assert.ok(!expired.has("unrelated.txt"));
  // Seven days, plus the newest of the four latest weeks when they fall before those days.
  assert.ok(kept.includes(archiveName("20261231T033000Z", "0.51.0")));
  assert.ok(!kept.includes(archiveName("20261231T023000Z", "0.51.0")), "an older archive of the same day goes");
  assert.equal(kept.filter((name) => name >= archiveName("20261225T033000Z", "0.51.0")).length, 7);
  assert.ok(kept.length >= 7 && kept.length <= 11, `kept ${kept.length}`);
  assert.ok(!kept.includes(archiveName("20261122T033000Z", "0.51.0")));
  assert.deepEqual(expiredArchives(names.slice(0, 3), { keepDaily: 7, keepWeekly: 4 }).length, 1);
});

test("retention never removes the newest archive nor the one just written", () => {
  const names = [0, 1, 2].map((day) => archiveName(backupId(new Date(Date.UTC(2026, 11, 31 - day, 3, 30))), "0.51.0"));
  assert.deepEqual(expiredArchives(names, { keepDaily: 0, keepWeekly: 0 }), names.slice(1));
  assert.deepEqual(expiredArchives(names, { keepDaily: 0, keepWeekly: 0, protect: names[2] }), [names[1]]);
});

test("a backup that would fill its disk is refused before writing", () => {
  const needed = requiredSpace({ databaseBytes: 2 * 1024 ** 3, storageBytes: 5 * 1024 ** 3 });
  assert.equal(needed, 9 * 1024 ** 3 + 256 * 1024 ** 2);
  const statfs = (bytes) => () => ({ bavail: bytes / 4096, bsize: 4096 });
  assert.throws(() => assertFreeSpace("/backups", needed, { statfs: statfs(4 * 1024 ** 3) }), /4\.0 GiB free and this backup needs about 9\.3 GiB/);
  assert.equal(assertFreeSpace("/backups", needed, { statfs: statfs(16 * 1024 ** 3) }), 16 * 1024 ** 3);
});

test("the passphrase file must hold a passphrase of 12 characters or more", (t) => {
  const dir = temporary(t);
  assert.throws(() => readPassphrase(join(dir, "missing")), /minddyctl backup passphrase/);
  writeFileSync(join(dir, "short"), "too short\n");
  assert.throws(() => readPassphrase(join(dir, "short")), /shorter than 12/);
  writeFileSync(join(dir, "ok"), "a long enough passphrase\n");
  assert.equal(readPassphrase(join(dir, "ok")), "a long enough passphrase");
});

test("Storage files are listed with their size and SHA-256; links are refused", async (t) => {
  const root = join(temporary(t), "storage");
  mkdirSync(join(root, "stub/stub/attachments/a.png"), { recursive: true });
  writeFileSync(join(root, "stub/stub/attachments/a.png/v1"), "png bytes");
  writeFileSync(join(root, "stub/stub/readme"), "");
  const entries = await walkFiles(root);
  assert.deepEqual(entries.map((entry) => entry.path), ["stub/stub/attachments/a.png/v1", "stub/stub/readme"]);
  assert.equal(entries[0].size, 9);
  assert.equal(entries[1].sha256, "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  assert.deepEqual(await walkFiles(join(root, "missing")), []);
  spawnSync("ln", ["-s", "/etc/passwd", join(root, "link")]);
  await assert.rejects(walkFiles(root), /symbolic link/);
});

test("the manifest check names every file whose bytes changed", async (t) => {
  const root = temporary(t);
  mkdirSync(join(root, "config"));
  mkdirSync(join(root, "storage"));
  writeFileSync(join(root, "config/minddy.env"), "A=1\n");
  writeFileSync(join(root, "storage/f"), "same size");
  const manifest = {
    config: [{ file: "config/minddy.env", size: 4, sha256: "x" }],
    database: null,
    storage: { entries: [{ path: "f", size: 9, sha256: (await walkFiles(join(root, "storage")))[0].sha256 }, { path: "gone", size: 1, sha256: "y" }] },
  };
  assert.deepEqual(await checkFiles(root, manifest), {
    problems: ["config/minddy.env: SHA-256 differs"],
    // Deleted while the backup ran: the archive stays restorable.
    storageChanged: ["storage/gone: missing"],
  });
});

test("row counts are read in one statement and compared table by table", () => {
  assert.equal(countRowsSql(['public.issues', 'auth.us"ers']),
    `SELECT 'public.issues' || '|' || count(*) FROM "public"."issues"\nUNION ALL\nSELECT 'auth.us"ers' || '|' || count(*) FROM "auth"."us""ers";`);
  assert.deepEqual(compareCounts({ "public.a": 2, "public.b": 1, "public.c": 0 }, { "public.a": 2, "public.b": 3 }),
    ["public.b: 3 rows, the archive has 1", "public.c: missing"]);
});

const TOC = `;
; Archive created at 2026-12-12 03:30:00 UTC
5; 2615 2200 SCHEMA - public pg_database_owner
6; 0 0 COMMENT - SCHEMA public pg_database_owner
310; 1259 17000 TABLE public issues postgres
311; 1259 17001 TABLE auth users supabase_auth_admin
4012; 0 17000 TABLE DATA public issues postgres
4013; 0 17001 TABLE DATA auth users supabase_auth_admin
4014; 0 17002 TABLE DATA auth schema_migrations supabase_auth_admin
4015; 0 17003 TABLE DATA storage migrations supabase_storage_admin
4016; 0 17004 TABLE DATA storage objects supabase_storage_admin
4017; 0 17005 TABLE DATA supabase_migrations schema_migrations postgres
4018; 0 0 SEQUENCE SET public issue_number_seq postgres
4019; 0 0 PUBLICATION TABLE public supabase_realtime issues postgres
4020; 0 0 POLICY public issues Members read issues postgres
`;

test("pg_restore list lines split into type, schema and name", () => {
  assert.deepEqual(parseTocLine("4012; 0 17000 TABLE DATA public issues postgres"), {
    id: "4012", type: "TABLE DATA", schema: "public", name: "issues", line: "4012; 0 17000 TABLE DATA public issues postgres",
  });
  assert.equal(parseTocLine("4020; 0 0 POLICY public issues Members read issues postgres").name, "issues Members read issues");
  assert.equal(parseTocLine("; comment"), null);
});

test("a restore loads application, account and file rows, never the services' own history", () => {
  const { list, tables } = dataRestoreList(TOC);
  assert.deepEqual(tables, ["public.issues", "auth.users", "storage.objects"]);
  assert.match(list, /SEQUENCE SET public issue_number_seq/);
  assert.doesNotMatch(list, /schema_migrations|storage migrations|PUBLICATION|POLICY|TABLE public/);
});

test("a verification restores the whole dump except what ties it to the live cluster", () => {
  const list = verifyRestoreList(TOC);
  assert.match(list, /TABLE public issues/);
  assert.match(list, /TABLE DATA supabase_migrations schema_migrations/);
  assert.match(list, /POLICY public issues Members/);
  assert.doesNotMatch(list, /SCHEMA - public|COMMENT - SCHEMA public|PUBLICATION TABLE/);
});

test("an archive restores only on the same or a later release, at a known migration and Supabase pin", () => {
  const manifest = { release: "0.51.0", supabaseRelease: "self-hosted/v0.8.4", database: { migrationHead: "20270101000000" } };
  const migrations = [{ version: "20270101000000" }, { version: "20270201000000" }];
  assert.doesNotThrow(() => assertRestorable(manifest, { release: "0.52.0", migrations, supabaseRelease: "self-hosted/v0.8.4" }));
  assert.throws(() => assertRestorable(manifest, { release: "0.50.9", migrations, supabaseRelease: "self-hosted/v0.8.4" }), /newer than this installation/);
  assert.throws(() => assertRestorable(manifest, { release: "0.52.0", migrations: migrations.slice(1), supabaseRelease: "self-hosted/v0.8.4" }), /not part of minddy 0\.52\.0/);
  assert.throws(() => assertRestorable(manifest, { release: "0.52.0", migrations, supabaseRelease: "self-hosted/v0.9.0" }), /pins self-hosted\/v0\.9\.0/);
  assert.doesNotThrow(() => assertRestorable({ release: "0.51.0", database: null }, { release: "0.51.0", migrations: [], supabaseRelease: "x" }));
  assert.equal(compareReleases("0.51.0-rc.1", "0.51.0"), -1);
  assert.equal(compareReleases("v0.10.0", "0.9.12"), 1);
});

test("S3 requests are signed with AWS Signature Version 4", () => {
  // The GET Object example of the Amazon S3 Signature Version 4 documentation.
  const headers = signS3Request({
    method: "GET",
    url: "https://examplebucket.s3.amazonaws.com/test.txt",
    region: "us-east-1",
    accessKeyId: "AKIAIOSFODNN7EXAMPLE",
    secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    headers: { Range: "bytes=0-9" },
    payloadHash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    now: new Date("2013-05-24T00:00:00Z"),
  });
  assert.equal(headers.authorization,
    "AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, " +
    "SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, " +
    "Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41");
});

test("the S3 destination is optional, complete when set, and only over HTTPS", (t) => {
  assert.equal(remoteSettings({}), null);
  assert.throws(() => remoteSettings({ MINDDY_BACKUP_S3_ENDPOINT: "http://s3.example.com", MINDDY_BACKUP_S3_BUCKET: "b" }), /https/);
  assert.throws(() => remoteSettings({ MINDDY_BACKUP_S3_ENDPOINT: "https://s3.example.com", MINDDY_BACKUP_S3_BUCKET: "b" }), /ACCESS_KEY_ID/);
  const dir = temporary(t);
  writeFileSync(join(dir, "backup.env"), [
    "MINDDY_BACKUP_KEEP_DAILY=3",
    "MINDDY_BACKUP_S3_ENDPOINT=https://s3.example.com/",
    "MINDDY_BACKUP_S3_BUCKET=minddy-backups",
    "MINDDY_BACKUP_S3_PREFIX=/server-1/",
    "MINDDY_BACKUP_S3_ACCESS_KEY_ID=id",
    "MINDDY_BACKUP_S3_SECRET_ACCESS_KEY=secret",
  ].join("\n"));
  const settings = backupSettings(dir);
  assert.equal(settings.keepDaily, 3);
  assert.equal(settings.keepWeekly, 4);
  assert.deepEqual(settings.remote, {
    endpoint: "https://s3.example.com", bucket: "minddy-backups", region: "us-east-1", prefix: "server-1/", accessKeyId: "id", secretAccessKey: "secret",
  });
  writeFileSync(join(dir, "backup.env"), "MINDDY_BACKUP_KEEP_DAILY=-1\n");
  assert.throws(() => backupSettings(dir), /whole number/);
});

test("an archive goes to S3 in one request, or in parts past 64 MiB", async (t) => {
  const dir = temporary(t);
  const settings = { endpoint: "https://s3.example.com", bucket: "b", region: "auto", prefix: "p/", accessKeyId: "id", secretAccessKey: "secret" };
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ method: init.method, url, size: init.body?.length ?? 0 });
    const body = url.includes("uploads=") ? "<InitiateMultipartUploadResult><UploadId>up-1</UploadId></InitiateMultipartUploadResult>" : "";
    return new Response(body, { status: 200, headers: { etag: `"e${calls.length}"` } });
  };
  const small = join(dir, "small.minddy-backup");
  writeFileSync(small, "x".repeat(10));
  assert.equal(await uploadArchive(small, settings, { fetchImpl }), "p/small.minddy-backup");
  assert.deepEqual(calls.map((call) => `${call.method} ${call.url}`), ["PUT https://s3.example.com/b/p/small.minddy-backup"]);

  calls.length = 0;
  const large = join(dir, "large.minddy-backup");
  writeFileSync(large, Buffer.alloc(64 * 1024 * 1024 + 5));
  await uploadArchive(large, settings, { fetchImpl });
  assert.deepEqual(calls.map((call) => `${call.method} ${new URL(call.url).search} ${call.size}`), [
    "POST ?uploads= 0",
    `PUT ?partNumber=1&uploadId=up-1 ${64 * 1024 * 1024}`,
    "PUT ?partNumber=2&uploadId=up-1 5",
    `POST ?uploadId=up-1 ${calls[3].size}`,
  ]);
});

test("a configuration backup of a managed instance opens and matches its manifest", { skip: !GNU_TAR && "needs GNU tar (set MINDDY_TAR)" }, async (t) => {
  const dir = temporary(t);
  const config = join(dir, "etc");
  mkdirSync(config);
  writeFileSync(join(config, "minddy.env"), "MINDDY_DATA_ROOT_KEY=" + "ab".repeat(32) + "\n");
  writeFileSync(join(config, "minddyctl.conf"), "MINDDY_MODE=managed\n");
  const statfs = () => ({ bavail: 1e9, bsize: 4096 });
  const result = await createBackup({
    output: join(dir, "backups"), passphrase: PASSPHRASE, release: "0.51.0", mode: "managed",
    configDir: config, envFile: join(config, "minddy.env"), now: new Date("2026-12-12T03:30:00Z"), log: () => {}, kdf: FAST.kdf, statfs,
  });
  assert.equal(result.name, "minddy-20261212T033000Z-v0.51.0.minddy-backup");
  assert.equal(result.manifest.scope, "configuration");
  assert.equal(statSync(result.archive).mode & 0o777, 0o600);
  assert.doesNotMatch(readFileSync(result.archive, "latin1"), /MINDDY_DATA_ROOT_KEY/);

  const { manifest } = await openArchive({ archive: result.archive, passphrase: PASSPHRASE, into: join(dir, "open"), log: () => {} });
  assert.deepEqual(manifest.config.map((entry) => entry.file), ["config/minddy.env", "config/minddyctl.conf"]);
  assert.equal(readFileSync(join(dir, "open/config/minddy.env"), "utf8"), readFileSync(join(config, "minddy.env"), "utf8"));
  await assert.rejects(openArchive({ archive: result.archive, passphrase: "not the passphrase", into: join(dir, "open2"), log: () => {} }), /passphrase does not open/);
});
