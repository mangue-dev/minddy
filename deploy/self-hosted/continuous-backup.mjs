// Continuous backups of a self-hosted server (MIN-654), around WAL-G.
//
// `minddyctl backup continuous` and `minddyctl restore --to` run it in the
// minddy-ops image:
//
//   run          the `continuous-backup` service (compose.continuous.yml): sends
//                each WAL file PostgreSQL leaves in the spool, takes a base
//                backup every day (a full one every week) and copies the new
//                Storage files every hour
//   check        writes, reads back and deletes a small object in the bucket
//   status       what is saved, and how far back a restore can go
//   fetch        downloads what a restore to a chosen moment needs
//   fetch-wal    downloads the WAL files sent since `fetch`
//   place-files  puts the downloaded Storage files that are missing back
//
// WAL-G compresses and encrypts everything (libsodium) before it leaves the
// server. One chain of backups lives under
// <prefix>continuous/<MINDDY_BACKUP_CONTINUOUS_ID>/. minddyctl starts a new
// chain when continuous backups are turned on and after each restore, so two
// histories of the database never mix, even when the old server still runs.

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statfsSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const DAY_MS = 24 * 3_600_000;
const HOUR_MS = 3_600_000;
const SEGMENT_BYTES = 16 * 1024 * 1024;
/** A full base backup, then this many daily differences: one full backup a week. */
const DELTA_STEPS = 6;
const DEFAULT_DAYS = 21;
/** From 01:00 UTC, before the usual nightly archive. */
const BASE_HOUR = 1;

const SEGMENT = /^[0-9A-F]{24}$/;
const WAL_NAME = /^([0-9A-F]{24}(\.[0-9A-F]{8}\.backup)?|[0-9A-F]{8}\.history)$/;
const FILES_NAME = /^(\d{8}T\d{6}Z)\.(full|part)\.tar$/;

export class BackupError extends Error {}

function fail(message) {
  throw new BackupError(message);
}

// --- Settings -------------------------------------------------------------

/** The variables WAL-G needs, from backup.env. Nothing else of this process reaches it. */
export function walgEnvironment(values) {
  const missing = ["S3_ENDPOINT", "S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY", "CONTINUOUS_ID", "CONTINUOUS_KEY"]
    .map((name) => `MINDDY_BACKUP_${name}`).filter((name) => !values[name]);
  if (missing.length) fail(`${missing.join(", ")} missing from backup.env.`);
  if (!/^[A-Za-z0-9-]+$/.test(values.MINDDY_BACKUP_CONTINUOUS_ID)) fail("MINDDY_BACKUP_CONTINUOUS_ID holds unexpected characters.");
  if (!/^[0-9a-f]{64}$/.test(values.MINDDY_BACKUP_CONTINUOUS_KEY)) fail("MINDDY_BACKUP_CONTINUOUS_KEY must be 64 hexadecimal characters.");
  if (!values.MINDDY_BACKUP_S3_ENDPOINT.startsWith("https://")) fail("MINDDY_BACKUP_S3_ENDPOINT must be an https:// address.");
  const prefix = (values.MINDDY_BACKUP_S3_PREFIX || "").replace(/^\/+/, "");
  return {
    PATH: values.PATH,
    HOME: "/tmp",
    USER: "postgres",
    ...Object.fromEntries(Object.entries(values).filter(([name]) => /^PG[A-Z]+$/.test(name))),
    AWS_ENDPOINT: values.MINDDY_BACKUP_S3_ENDPOINT.replace(/\/+$/, ""),
    AWS_REGION: values.MINDDY_BACKUP_S3_REGION || "us-east-1",
    AWS_S3_FORCE_PATH_STYLE: "true",
    AWS_ACCESS_KEY_ID: values.MINDDY_BACKUP_S3_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: values.MINDDY_BACKUP_S3_SECRET_ACCESS_KEY,
    WALG_S3_PREFIX: `s3://${values.MINDDY_BACKUP_S3_BUCKET}/${prefix}continuous/${values.MINDDY_BACKUP_CONTINUOUS_ID}`,
    WALG_COMPRESSION_METHOD: "zstd",
    WALG_LIBSODIUM_KEY: values.MINDDY_BACKUP_CONTINUOUS_KEY,
    WALG_LIBSODIUM_KEY_TRANSFORM: "hex",
    WALG_DELTA_MAX_STEPS: String(DELTA_STEPS),
    // A WAL file sent again after an interruption is compared with the stored
    // one, never written over it: a bucket that locks its objects accepts that.
    WALG_PREVENT_WAL_OVERWRITE: "true",
  };
}

/**
 * How many full backups to keep so that every moment of the last `days` days
 * can be restored: the oldest one kept is always at least that old.
 */
export function fullBackupsToKeep(value) {
  const days = value === undefined || value === "" ? DEFAULT_DAYS : Number(value);
  if (!Number.isInteger(days) || days < 7 || days > 365) fail("MINDDY_BACKUP_CONTINUOUS_DAYS must be a whole number from 7 to 365.");
  return Math.ceil(days / (DELTA_STEPS + 1)) + 1;
}

// --- WAL file names --------------------------------------------------------

/** The position of a WAL file, without its timeline. */
function segmentNumber(name) {
  return BigInt(`0x${name.slice(8, 16)}`) * 256n + BigInt(`0x${name.slice(16, 24)}`);
}

function segmentPosition(number) {
  const hex = (value) => value.toString(16).toUpperCase().padStart(8, "0");
  return `${hex(number / 256n)}${hex(number % 256n)}`;
}

/** Whether WAL files are missing between two that follow each other in the bucket. */
export function hasGap(previous, name) {
  return segmentNumber(name) > segmentNumber(previous) + 1n;
}

/** The WAL files of `names` a recovery from `first` to `last` reads; fails when one is missing. */
export function neededSegments(names, first, last) {
  const from = segmentNumber(first);
  const to = last === null ? null : segmentNumber(last);
  const wanted = names.filter((name) => SEGMENT.test(name))
    .filter((name) => segmentNumber(name) >= from && (to === null || segmentNumber(name) <= to))
    .sort((a, b) => (segmentNumber(a) < segmentNumber(b) ? -1 : segmentNumber(a) > segmentNumber(b) ? 1 : 0));
  let expected = from;
  for (const name of wanted) {
    if (segmentNumber(name) > expected) break;
    if (segmentNumber(name) === expected) expected += 1n;
  }
  const end = to ?? (wanted.length ? segmentNumber(wanted.at(-1)) : from);
  if (expected <= end) fail(`the WAL file ${segmentPosition(expected)} is missing from the backups: the changes after it cannot be replayed.`);
  return wanted;
}

// --- Choosing what a restore needs ----------------------------------------

/** `latest`, or an ISO date and time with its time zone. */
export function parseMoment(text, now = Date.now()) {
  if (text === "latest") return null;
  const match = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(:\d{2})?(Z|[+-]\d{2}:\d{2})$/.exec(text ?? "");
  const time = match ? Date.parse(`${match[1]}T${match[2]}${match[3] ?? ":00"}${match[4]}`) : NaN;
  if (Number.isNaN(time)) fail("--to takes latest, or a date and time with its time zone, such as 2026-12-24T14:30:00Z or 2026-12-24T15:30+01:00.");
  if (time > now) fail("--to is in the future.");
  return time;
}

/** The last WAL file a base backup needs: the one it finished in. */
function finishSegment(base) {
  return `${base.wal_file_name.slice(0, 8)}${segmentPosition((BigInt(base.finish_lsn) - 1n) / BigInt(SEGMENT_BYTES))}`;
}

/**
 * The base backups whose own WAL files are in the bucket. One is listed a few
 * seconds before its last WAL file leaves the spool; until then, or forever
 * if the server is lost at that moment, a restore starts from an earlier one.
 */
export function usableBases(bases, names) {
  const stored = new Set(names.filter((name) => SEGMENT.test(name)).map(segmentNumber));
  return bases.filter((base) => base.finish_time).filter((base) => {
    for (let number = segmentNumber(base.wal_file_name); number <= segmentNumber(finishSegment(base)); number += 1n) {
      if (!stored.has(number)) return false;
    }
    return true;
  });
}

/**
 * The base backup to start from and the last WAL file to replay. The base
 * backup after the moment ends the WAL needed: it finished later.
 */
export function chooseBase(bases, moment) {
  const sorted = bases.toSorted((a, b) => Date.parse(a.finish_time) - Date.parse(b.finish_time));
  if (!sorted.length) fail("this folder holds no complete base backup: there is nothing to restore from.");
  if (moment === null) return { base: sorted.at(-1), last: null };
  const base = sorted.findLast((candidate) => Date.parse(candidate.finish_time) <= moment);
  if (!base) fail(`the backups go back to ${sorted[0].finish_time.slice(0, 19)}Z, not further.`);
  const next = sorted.find((candidate) => Date.parse(candidate.finish_time) > moment);
  return { base, last: next ? finishSegment(next) : null };
}

function stampOf(time) {
  return new Date(time).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

/**
 * The Storage archives that together hold every file present at the moment:
 * the last full one before it, then each following one up to the first taken
 * after it. A stored file never changes (each version has its own path), so
 * an archive too many adds files without a row and damages nothing.
 */
export function chooseFiles(names, moment) {
  const archives = names.filter((name) => FILES_NAME.test(name)).toSorted();
  const target = moment === null ? "~" : stampOf(moment);
  const isFull = (name) => FILES_NAME.exec(name)[2] === "full";
  const start = Math.max(archives.findLastIndex((name) => isFull(name) && name.slice(0, 16) <= target), archives.findIndex(isFull));
  if (start === -1) return [];
  const end = archives.findIndex((name, index) => index >= start && name.slice(0, 16) >= target);
  return archives.slice(start, end === -1 ? undefined : end + 1);
}

/** The Storage archives no kept base backup needs: older than the last full one before `oldest`. */
export function expiredFiles(names, oldest) {
  const archives = names.filter((name) => FILES_NAME.test(name)).toSorted();
  const limit = stampOf(oldest);
  const keepFrom = archives.findLast((name) => FILES_NAME.exec(name)[2] === "full" && name.slice(0, 16) <= limit);
  return keepFrom ? archives.filter((name) => name < keepFrom) : [];
}

/** Object names from `wal-g st ls`, without the compression extension. */
export function parseListing(text) {
  return text.split("\n").filter((line) => line.startsWith("obj ")).map((line) => line.trim().split(/\s+/).at(-1).replace(/\.zst$/, ""));
}

// --- Running WAL-G ----------------------------------------------------------

function walg(context, args, { input } = {}) {
  return new Promise((done, stop) => {
    const child = spawn(context.walg, args, { env: context.env, stdio: [input ? "pipe" : "ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (chunk) => { stdout += chunk; });
    // Its progress goes to stderr: only the end tells why it failed.
    child.stderr.setEncoding("utf8").on("data", (chunk) => { stderr = (stderr + chunk).slice(-4_000); });
    child.on("error", stop);
    const fed = input ? pipeline(input, child.stdin).catch((error) => error) : null;
    child.on("close", async (code) => {
      const inputError = await fed;
      if (code !== 0) stop(new BackupError(`wal-g ${args.slice(0, 2).join(" ")} failed: ${stderr.trim().split("\n").slice(-3).join(" | ") || `exit ${code}`}`));
      else if (inputError) stop(inputError);
      else done(stdout);
    });
  });
}

async function listObjects(context, folder) {
  return parseListing(await walg(context, ["st", "ls", `${folder}/`]));
}

async function listBases(context) {
  const text = await walg(context, ["backup-list", "--detail", "--json"]).catch((error) => {
    // An empty chain: WAL-G answers "No backups found" and may exit with an error.
    if (/no backups found/i.test(error.message)) return "[]";
    throw error;
  });
  return text.trim() ? JSON.parse(text) ?? [] : [];
}

// --- The service --------------------------------------------------------------

function writeAtomically(file, content) {
  writeFileSync(`${file}.tmp`, content, { mode: 0o600 });
  renameSync(`${file}.tmp`, file);
}

export function readState(folder) {
  try {
    return JSON.parse(readFileSync(join(folder, "state.json"), "utf8"));
  } catch {
    return {};
  }
}

/** Every stored file, with what changes when its content does. */
export function scanFiles(root) {
  const entries = {};
  const visit = (folder) => {
    for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
      const path = folder ? `${folder}/${entry.name}` : entry.name;
      if (entry.isDirectory()) visit(path);
      else if (entry.isFile()) {
        // An upload that fails removes its file between the listing and here.
        const stat = statSync(join(root, path), { throwIfNoEntry: false });
        if (stat) entries[path] = `${stat.size}:${stat.ctimeMs}`;
      }
    }
  };
  visit("");
  return entries;
}

export function createService(context) {
  const { stateDir, spool, storage, dataDir, now = Date.now, log = (line) => console.log(`${new Date(now()).toISOString()} ${line}`) } = context;
  const state = readState(stateDir);
  const retryAt = { base: 0, files: 0 };
  // Since when something is not in the backups, by job; the oldest is shown.
  const unsaved = { base: state.base ? null : now(), files: null };

  function save() {
    writeAtomically(join(stateDir, "state.json"), JSON.stringify(state));
    // minddyctl reads these two for the administration's Instance tab.
    if (state.wal) writeAtomically(join(stateDir, "last-sent"), `${state.wal.at}\n`);
    const since = [unsaved.base, unsaved.files].filter((value) => value !== null);
    if (since.length) writeAtomically(join(stateDir, "unsaved-since"), `${new Date(Math.min(...since)).toISOString()}\n`);
    else rmSync(join(stateDir, "unsaved-since"), { force: true });
  }

  /** Sends the spool, oldest file first. Returns whether everything left. */
  async function sendWal() {
    const names = readdirSync(spool).filter((name) => WAL_NAME.test(name)).toSorted();
    for (const name of names) {
      await walg(context, ["wal-push", join(spool, name)]);
      unlinkSync(join(spool, name));
      if (SEGMENT.test(name)) {
        if (state.wal && hasGap(state.wal.name, name)) {
          // Archiving was off for a while (an older release, for one): the
          // files before and after do not follow each other any more.
          log(`WAL files are missing between ${state.wal.name} and ${name}: a new base backup is needed.`);
          state.baseRequired = true;
          unsaved.base ??= now();
          retryAt.base = 0;
        }
        state.wal = { at: new Date(now()).toISOString(), name };
      }
      save();
    }
  }

  function baseDue() {
    if (now() < retryAt.base) return false;
    if (!state.base || state.baseRequired) return true;
    const date = new Date(now());
    return state.base.at.slice(0, 10) !== date.toISOString().slice(0, 10) && date.getUTCHours() >= BASE_HOUR;
  }

  async function takeBase() {
    log("base backup: start.");
    const startedAt = new Date(now()).toISOString();
    // After missing WAL files, a difference would still be sound (WAL-G reads
    // the pages themselves), but a full backup leaves nothing to reason about.
    await walg(context, ["backup-push", dataDir, ...(state.baseRequired ? ["--full"] : [])]);
    state.base = { at: startedAt };
    state.baseRequired = false;
    unsaved.base = null;
    save();
    log("base backup: done.");
    await expire();
  }

  /** Retention. A bucket that locks its objects may refuse: tomorrow's pass tries again. */
  async function expire() {
    try {
      await walg(context, ["delete", "retain", "FULL", String(context.keepFull), "--confirm"]);
      const bases = await listBases(context);
      if (!bases.length) return;
      const oldest = Math.min(...bases.map((base) => Date.parse(base.start_time)));
      for (const name of expiredFiles(await listObjects(context, "files"), oldest)) await walg(context, ["st", "rm", `files/${name}.zst`]);
    } catch (error) {
      log(`the expired backups could not be deleted: ${error.message}`);
    }
  }

  function filesDue() {
    return now() >= retryAt.files && (!state.files || now() - Date.parse(state.files.at) >= HOUR_MS);
  }

  async function copyFiles() {
    const startedAt = now();
    const stamp = stampOf(startedAt);
    const entries = scanFiles(storage);
    const previous = readFiles();
    const full = !previous || startedAt - Date.parse(previous.fullAt) >= (DELTA_STEPS + 1) * DAY_MS;
    const changed = full ? Object.keys(entries) : Object.keys(entries).filter((path) => previous.entries[path] !== entries[path]);
    if (full || changed.length) {
      const name = `files/${stamp}.${full ? "full" : "part"}.tar`;
      try {
        await sendTar(name, changed);
      } catch (error) {
        // Half an archive must not look like a whole one.
        await walg(context, ["st", "rm", `${name}.zst`]).catch(() => {});
        throw error;
      }
      log(`Storage files: ${changed.length} sent${full ? " (full copy)" : ""}.`);
    }
    const at = new Date(startedAt).toISOString();
    writeAtomically(join(stateDir, "files.json"), JSON.stringify({ fullAt: full ? at : previous.fullAt, entries }));
    state.files = { at };
    unsaved.files = null;
    save();
  }

  function readFiles() {
    try {
      return JSON.parse(readFileSync(join(stateDir, "files.json"), "utf8"));
    } catch {
      return null;
    }
  }

  async function sendTar(name, paths) {
    // --xattrs: Storage keeps each file's type and cache rule there. A file
    // deleted since the listing is no error; an unreadable one is.
    const tar = spawn(context.tar ?? "tar", ["--create", "--xattrs", "--xattrs-include=user.*", "--warning=no-file-changed", "-C", storage, "--null", "--verbatim-files-from", "-T", "-"], { stdio: ["pipe", "pipe", "pipe"] });
    let errors = "";
    tar.stderr.setEncoding("utf8").on("data", (chunk) => { errors += chunk; });
    const closed = new Promise((done, stop) => { tar.on("close", done); tar.on("error", stop); });
    closed.catch(() => {});
    tar.stdin.on("error", () => {});
    tar.stdin.end(paths.map((path) => `${path}\0`).join(""));
    await walg(context, ["st", "put", "--read-stdin", "--force", `${name}`], { input: tar.stdout });
    const code = await closed;
    const problems = tarProblems(errors);
    if (code !== 0 && (code === null || problems.length)) fail(`the Storage files could not be read: ${problems[0] ?? `tar stopped (${code})`}`);
  }

  async function attempt(job, work, delay) {
    try {
      await work();
    } catch (error) {
      retryAt[job] = now() + delay;
      if (job === "files") unsaved.files ??= state.files ? Date.parse(state.files.at) : now();
      save();
      log(`${job === "base" ? "base backup" : "Storage files"}: FAILED, next try in ${delay / 60_000} minutes. ${error.message}`);
    }
  }

  return {
    state, sendWal, save,
    /** The daily and hourly jobs, one after the other. */
    async jobs() {
      if (baseDue()) await attempt("base", takeBase, HOUR_MS);
      if (filesDue()) await attempt("files", copyFiles, 10 * 60_000);
    },
  };
}

/** What tar reports besides files deleted while it read. */
export function tarProblems(text) {
  return text.split("\n").filter((line) => line && !/No such file or directory|File removed before we read it|Exiting with failure status due to previous errors/.test(line));
}

const pause = (milliseconds) => new Promise((done) => { setTimeout(done, milliseconds); });

async function run(context) {
  const service = createService(context);
  service.save();
  console.log(`${new Date().toISOString()} continuous backups started.`);
  // WAL files keep leaving while a long base backup runs.
  const sending = (async () => {
    for (;;) {
      let delay = 10_000;
      try {
        await service.sendWal();
      } catch (error) {
        delay = 60_000;
        console.log(`${new Date().toISOString()} WAL: FAILED, next try in a minute. ${error.message}`);
      }
      await pause(delay);
    }
  })();
  const working = (async () => {
    for (;;) {
      await service.jobs();
      await pause(10_000);
    }
  })();
  await Promise.race([sending, working]);
}

// --- Commands of minddyctl ------------------------------------------------------

async function check(context) {
  const name = `check-${stampOf(Date.now())}`;
  const file = `/tmp/${name}`;
  writeFileSync(file, `${name}\n`);
  await walg(context, ["st", "put", "--force", file, name]);
  await walg(context, ["st", "get", `${name}.zst`, `${file}.back`]);
  if (readFileSync(`${file}.back`, "utf8") !== `${name}\n`) fail("the bucket returned another content than the one written.");
  await walg(context, ["st", "rm", `${name}.zst`]).catch(() => {
    console.log("! the bucket refuses to delete objects: expired backups will stay in it until you remove them.");
  });
  console.log("✓ the bucket accepts, returns and deletes an encrypted object.");
}

const shown = (iso) => (iso ? `${iso.slice(0, 16).replace("T", " ")} UTC` : "none yet");

async function status(context) {
  const state = readState(context.stateDir);
  console.log(`Changes last sent:       ${shown(state.wal?.at)}`);
  console.log(`Last base backup:        ${shown(state.base?.at)}`);
  console.log(`Storage files last read: ${shown(state.files?.at)}`);
  const bases = await listBases(context);
  const oldest = bases.map((base) => base.finish_time).filter(Boolean).toSorted()[0];
  console.log(oldest ? `A restore can go back to any moment since ${shown(oldest)}.` : "Nothing can be restored yet: the first base backup is not finished.");
}

async function downloadWal(context, into, plan) {
  const folder = join(into, "wal");
  const have = new Set(readdirSync(folder));
  const stored = await listObjects(context, "wal_005");
  const wanted = neededSegments([...new Set([...stored, ...have])], plan.first, plan.last);
  const missing = [...wanted, ...stored.filter((name) => name.endsWith(".history"))].filter((name) => !have.has(name));
  const next = missing.values();
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (const name of next) await walg(context, ["st", "get", `wal_005/${name}.zst`, join(folder, name)]);
  }));
  return wanted;
}

async function fetchBackups(context, { to, into }) {
  const moment = parseMoment(to);
  const bases = await listBases(context);
  const stored = await listObjects(context, "wal_005");
  const { base, last } = chooseBase(usableBases(bases, stored), moment);
  const plan = { first: base.wal_file_name, last };
  const listed = neededSegments(stored, plan.first, plan.last);
  const needed = Math.max(...bases.map((candidate) => candidate.uncompressed_size)) + listed.length * SEGMENT_BYTES;
  const { bavail, bsize } = statfsSync(into);
  if (bavail * bsize < needed * 1.1) {
    fail(`the restore needs about ${Math.ceil((needed * 1.1) / 1e9)} GB free on this disk, which has ${Math.floor((bavail * bsize) / 1e9)} GB.`);
  }
  for (const folder of ["data", "wal", "files"]) mkdirSync(join(into, folder), { mode: 0o700 });
  console.log(`→ download the base backup of ${shown(base.finish_time)}.`);
  await walg(context, ["backup-fetch", join(into, "data"), base.backup_name]);
  console.log(`→ download ${listed.length} WAL file${listed.length === 1 ? "" : "s"}.`);
  await downloadWal(context, into, plan);
  const archives = chooseFiles(await listObjects(context, "files"), moment);
  console.log(`→ download the Storage files (${archives.length} archive${archives.length === 1 ? "" : "s"}).`);
  for (const name of archives) await walg(context, ["st", "get", `files/${name}.zst`, join(into, "files", name)]);
  writeFileSync(join(into, "plan.json"), JSON.stringify(plan));
  writeFileSync(join(into, "data", "recovery.signal"), "");
  // For minddyctl: where PostgreSQL stops, and whether later WAL files may matter.
  const target = moment === null ? "latest" : new Date(moment).toISOString().replace(/\.\d{3}Z$/, "+00");
  writeFileSync(join(into, "restore.env"), `TARGET=${target}\nBOUNDED=${last === null ? "no" : "yes"}\n`);
}

function placeFiles({ into, storage }) {
  for (const name of readdirSync(join(into, "files")).filter((entry) => FILES_NAME.test(entry)).toSorted()) {
    const result = spawnSync("tar", ["--extract", "--xattrs", "--xattrs-include=user.*", "--skip-old-files", "--preserve-permissions", "-C", storage, "-f", join(into, "files", name)], { encoding: "utf8" });
    if (result.status !== 0) fail(`${name} could not be unpacked: ${result.stderr.trim().split("\n")[0]}`);
  }
}

function option(args, name) {
  const index = args.indexOf(name);
  const value = index === -1 ? undefined : args[index + 1];
  if (!value) fail(`${name} is missing.`);
  return value;
}

export async function main([command, ...args], values = process.env) {
  if (command === "place-files") return placeFiles({ into: option(args, "--into"), storage: option(args, "--storage") });
  const context = {
    walg: values.MINDDY_WALG || "/opt/wal-g/wal-g",
    env: walgEnvironment(values),
    keepFull: fullBackupsToKeep(values.MINDDY_BACKUP_CONTINUOUS_DAYS),
    stateDir: "/state", spool: "/wal-spool", storage: "/storage", dataDir: "/var/lib/postgresql/data",
  };
  if (!existsSync(context.walg)) fail(`${context.walg} is missing. Run minddyctl backup continuous --on again.`);
  switch (command) {
    case "run": return run(context);
    case "check": return check(context);
    case "status": return status(context);
    case "fetch": return fetchBackups(context, { to: option(args, "--to"), into: option(args, "--into") });
    case "fetch-wal": {
      const into = option(args, "--into");
      await downloadWal(context, into, JSON.parse(readFileSync(join(into, "plan.json"), "utf8")));
      return undefined;
    }
    default: return fail(`unknown command: ${command ?? ""}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(`continuous-backup: ${error instanceof BackupError ? error.message : error?.stack ?? error}`);
    process.exitCode = 1;
  });
}
