/**
 * MIN-1145: hot backup, verification and restoration of a self-hosted server.
 *
 * The minddy-ops image runs this module for `minddyctl backup`, `minddyctl
 * backup verify` and `minddyctl restore`. It needs Node, psql, pg_dump,
 * pg_restore and GNU tar, all in the image, and never the Docker socket.
 *
 * An archive is one file, `minddy-<UTC time>-v<release>.minddy-backup`:
 *
 *   header   "MINDDYBK", format byte, length, JSON (key derivation, created, release)
 *   records  AES-256-GCM, 1 MiB of plaintext each, numbered, the last one marked
 *
 * The plaintext is a tar stream: manifest.json, database/minddy.dump
 * (pg_dump custom format), config/ (the deployment file, which holds
 * MINDDY_DATA_ROOT_KEY and the JWT secret) and storage/ (the Storage files of
 * the complete profile). The key comes from the backup passphrase through
 * scrypt. A record that was changed, reordered or cut off fails to decrypt,
 * so a damaged archive never restores silently.
 *
 * The database is read inside one exported snapshot: the row counts of the
 * manifest and pg_dump see the same point in time while the instance runs.
 */
import { spawn, spawnSync } from "node:child_process";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scryptSync } from "node:crypto";
import {
  closeSync, createReadStream, createWriteStream, existsSync, lstatSync, mkdirSync, openSync, readdirSync,
  readFileSync, readSync, renameSync, rmSync, statfsSync, statSync, unlinkSync, writeFileSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";
import { PassThrough, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

import { connectionSettings, migrate, psqlDatabase } from "./self-hosting-migrate.mjs";

export const ARCHIVE_SUFFIX = ".minddy-backup";
export const MAGIC = Buffer.from("MINDDYBK");
export const FORMAT = 1;
export const CHUNK_BYTES = 1024 * 1024;
const TAG_BYTES = 16;
const KEY_BYTES = 32;
/** scrypt cost of new archives: about 128 MiB and a fraction of a second. */
export const DEFAULT_KDF = { N: 2 ** 17, r: 8, p: 1 };
/** An archive header cannot ask for more than this: the passphrase prompt is not a denial of service. */
const KDF_LIMITS = { N: 2 ** 20, r: 16, p: 4 };
const MAX_HEADER_BYTES = 64 * 1024;

/** Schemas the archive holds; minddy writes to the first three, the fourth is the migration history. */
export const DUMP_SCHEMAS = ["public", "auth", "storage", "supabase_migrations"];
/** Restored as data: the services create the auth and storage tables, the migrations the public ones. */
export const RESTORE_SCHEMAS = ["public", "auth", "storage"];
/** Their own services fill these on a new database; restoring them would collide. */
export const RESTORE_SKIP = new Set(["auth.schema_migrations", "storage.migrations"]);
const ARCHIVE_NAME = /^minddy-(\d{8}T\d{6}Z)-v(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\.minddy-backup$/;
const SAFE_MARGIN_BYTES = 256 * 1024 * 1024;
/** GNU tar: the image ships it; tests on another system can point here to it. */
const TAR = process.env.MINDDY_TAR || "tar";

export class BackupError extends Error {}

export function fail(message) {
  throw new BackupError(message);
}

// ---------------------------------------------------------------------------
// Names, passphrase, sizes
// ---------------------------------------------------------------------------

/** 20261212T033000Z, the UTC time an archive is named after. */
export function backupId(date = new Date()) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function archiveName(id, release) {
  return `minddy-${id}-v${release}${ARCHIVE_SUFFIX}`;
}

export function parseArchiveName(name) {
  const match = ARCHIVE_NAME.exec(name);
  if (!match) return null;
  const [, id, release] = match;
  const time = Date.parse(`${id.slice(0, 4)}-${id.slice(4, 6)}-${id.slice(6, 8)}T${id.slice(9, 11)}:${id.slice(11, 13)}:${id.slice(13, 15)}Z`);
  return Number.isNaN(time) ? null : { id, release, time };
}

/** The passphrase file holds the passphrase on its first line. */
export function readPassphrase(file) {
  if (!file || !existsSync(file)) {
    fail(`the backup passphrase file ${file || "(none)"} is missing. Set one with: minddyctl backup passphrase`);
  }
  const passphrase = readFileSync(file, "utf8").replace(/\r?\n$/, "");
  if (passphrase.length < 12) fail(`the backup passphrase in ${file} is shorter than 12 characters.`);
  return passphrase;
}

/** Compares dotted release numbers; a pre-release sorts before its release. */
export function compareReleases(a, b) {
  const parse = (value) => {
    const [core, pre = ""] = String(value).replace(/^v/, "").split("-", 2);
    return { parts: core.split(".").map((part) => Number.parseInt(part, 10) || 0), pre };
  };
  const left = parse(a);
  const right = parse(b);
  for (let index = 0; index < 3; index += 1) {
    const difference = (left.parts[index] ?? 0) - (right.parts[index] ?? 0);
    if (difference !== 0) return Math.sign(difference);
  }
  if (left.pre === right.pre) return 0;
  if (!left.pre) return 1;
  if (!right.pre) return -1;
  return left.pre < right.pre ? -1 : 1;
}

export function formatBytes(bytes) {
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit += 1; }
  return `${unit === 0 ? value : value.toFixed(1)} ${units[unit]}`;
}

/**
 * The space a backup needs before it starts: the staged dump, then the
 * archive, which holds the dump, the Storage files and the configuration.
 * A dump is smaller than the database it comes from.
 */
export function requiredSpace({ databaseBytes = 0, storageBytes = 0 }) {
  return 2 * databaseBytes + storageBytes + SAFE_MARGIN_BYTES;
}

/** Refuses to start a backup that would fill the disk of its destination. */
export function assertFreeSpace(directory, needed, { statfs = statfsSync } = {}) {
  const stats = statfs(directory);
  const available = Number(stats.bavail) * Number(stats.bsize);
  if (available < needed) {
    fail(`${directory} has ${formatBytes(available)} free and this backup needs about ${formatBytes(needed)}. ` +
      "Free some space, lower the retention in /etc/minddy/backup.env, or choose another folder with --output. Nothing was written.");
  }
  return available;
}

// ---------------------------------------------------------------------------
// Encryption
// ---------------------------------------------------------------------------

function nonce(counter, last) {
  const value = Buffer.alloc(12);
  value.writeBigUInt64BE(BigInt(counter), 3);
  value[11] = last ? 1 : 0;
  return value;
}

export function encodeHeader(meta) {
  const json = Buffer.from(JSON.stringify(meta));
  const length = Buffer.alloc(4);
  length.writeUInt32BE(json.length);
  return Buffer.concat([MAGIC, Buffer.from([FORMAT]), length, json]);
}

/** Parses the header at the start of `buffer`; returns null until it is complete. */
export function decodeHeader(buffer) {
  if (buffer.length < MAGIC.length + 5) return null;
  if (!buffer.subarray(0, MAGIC.length).equals(MAGIC)) fail("this file is not a minddy backup archive.");
  if (buffer[MAGIC.length] !== FORMAT) fail(`this archive uses format ${buffer[MAGIC.length]}; this release reads format ${FORMAT}. Use a newer minddy release.`);
  const length = buffer.readUInt32BE(MAGIC.length + 1);
  if (length > MAX_HEADER_BYTES) fail("the archive header is damaged.");
  const end = MAGIC.length + 5 + length;
  if (buffer.length < end) return null;
  let meta;
  try { meta = JSON.parse(buffer.subarray(MAGIC.length + 5, end).toString("utf8")); } catch { fail("the archive header is damaged."); }
  const kdf = meta?.kdf;
  if (kdf?.name !== "scrypt" || typeof kdf.salt !== "string" ||
      !Number.isSafeInteger(kdf.N) || kdf.N < 2 || kdf.N > KDF_LIMITS.N || (kdf.N & (kdf.N - 1)) !== 0 ||
      !Number.isSafeInteger(kdf.r) || kdf.r < 1 || kdf.r > KDF_LIMITS.r ||
      !Number.isSafeInteger(kdf.p) || kdf.p < 1 || kdf.p > KDF_LIMITS.p ||
      meta.chunkBytes !== CHUNK_BYTES) {
    fail("the archive header is damaged or asks for unsupported key derivation settings.");
  }
  return { meta, bytes: buffer.subarray(0, end), length: end };
}

function deriveKey(passphrase, { salt, N, r, p }) {
  return scryptSync(passphrase.normalize("NFC"), Buffer.from(salt, "base64"), KEY_BYTES, { N, r, p, maxmem: 256 * N * r + 1024 * 1024 });
}

/** Encrypts a stream into the archive format. `meta` lands in the authenticated header. */
export function createEncryptor(passphrase, meta = {}, { kdf = DEFAULT_KDF } = {}) {
  const salt = randomBytes(16).toString("base64");
  const header = encodeHeader({ ...meta, chunkBytes: CHUNK_BYTES, kdf: { name: "scrypt", salt, ...kdf } });
  const key = deriveKey(passphrase, { salt, ...kdf });
  let pending = Buffer.alloc(0);
  let counter = 0;
  let started = false;
  const start = (stream) => {
    if (!started) stream.push(header);
    started = true;
  };
  const seal = (chunk, last) => {
    const cipher = createCipheriv("aes-256-gcm", key, nonce(counter, last));
    cipher.setAAD(header);
    counter += 1;
    return Buffer.concat([cipher.update(chunk), cipher.final(), cipher.getAuthTag()]);
  };
  return new Transform({
    transform(data, _encoding, callback) {
      start(this);
      pending = pending.length ? Buffer.concat([pending, data]) : data;
      // Keep at least one byte back, so the last record is never empty unless the input is.
      while (pending.length > CHUNK_BYTES) {
        this.push(seal(pending.subarray(0, CHUNK_BYTES), false));
        pending = pending.subarray(CHUNK_BYTES);
      }
      callback();
    },
    flush(callback) {
      start(this);
      this.push(seal(pending, true));
      key.fill(0);
      callback();
    },
  });
}

/** Decrypts an archive stream; `onHeader` receives the header before any plaintext. */
export function createDecryptor(passphrase, { onHeader } = {}) {
  let buffered = Buffer.alloc(0);
  let header;
  let key;
  let counter = 0;
  const record = CHUNK_BYTES + TAG_BYTES;
  const open = (data, last) => {
    const decipher = createDecipheriv("aes-256-gcm", key, nonce(counter, last));
    decipher.setAAD(header);
    decipher.setAuthTag(data.subarray(data.length - TAG_BYTES));
    try {
      const plain = Buffer.concat([decipher.update(data.subarray(0, data.length - TAG_BYTES)), decipher.final()]);
      counter += 1;
      return plain;
    } catch {
      if (counter === 0) fail("the passphrase does not open this archive, or its first block is damaged.");
      fail(`the archive is damaged at block ${counter + 1}: it was changed or cut off.`);
    }
  };
  return new Transform({
    transform(data, _encoding, callback) {
      try {
        buffered = buffered.length ? Buffer.concat([buffered, data]) : data;
        if (!header) {
          const decoded = decodeHeader(buffered);
          if (!decoded) return callback();
          header = Buffer.from(decoded.bytes);
          onHeader?.(decoded.meta);
          key = deriveKey(passphrase, decoded.meta.kdf);
          buffered = buffered.subarray(decoded.length);
        }
        // A full record followed by more data is not the last one.
        while (buffered.length > record) {
          this.push(open(buffered.subarray(0, record), false));
          buffered = buffered.subarray(record);
        }
        callback();
      } catch (error) {
        callback(error);
      }
    },
    flush(callback) {
      try {
        if (!header) fail("the archive ends before its header: it is empty or cut off.");
        if (buffered.length < TAG_BYTES) fail("the archive is cut off: its last block is missing.");
        this.push(open(buffered, true));
        key.fill(0);
        callback();
      } catch (error) {
        callback(error);
      }
    },
  });
}

/** Reads the header of an archive without the passphrase: release, creation time, scope. */
export function readArchiveHeader(file) {
  const fd = openSync(file, "r");
  try {
    const buffer = Buffer.alloc(MAX_HEADER_BYTES + MAGIC.length + 5);
    const read = readSync(fd, buffer, 0, buffer.length, 0);
    const decoded = decodeHeader(buffer.subarray(0, read));
    if (!decoded) fail(`${file} is cut off before the end of its header.`);
    return decoded.meta;
  } finally {
    closeSync(fd);
  }
}

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------

export async function sha256File(file) {
  const hash = createHash("sha256");
  await pipeline(createReadStream(file), hash);
  return hash.digest("hex");
}

/** Every regular file under `root`, sorted, with its size and SHA-256. Links are refused. */
export async function walkFiles(root) {
  const entries = [];
  const visit = async (directory, prefix) => {
    for (const name of readdirSync(directory).sort()) {
      const path = join(directory, name);
      const relative = prefix ? `${prefix}/${name}` : name;
      const stats = lstatSync(path);
      if (stats.isDirectory()) await visit(path, relative);
      else if (stats.isFile()) entries.push({ path: relative, size: stats.size, sha256: await sha256File(path) });
      else if (stats.isSymbolicLink()) fail(`${path} is a symbolic link; the Storage folder should hold regular files only.`);
    }
  };
  if (existsSync(root)) await visit(root, "");
  return entries;
}

export function writeJsonAtomic(file, value, mode = 0o644) {
  mkdirSync(dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, { mode });
  renameSync(temporary, file);
}

function run(command, args, { env, input, allowStatus = [0] } = {}) {
  const result = spawnSync(command, args, {
    input, encoding: "utf8", maxBuffer: 256 * 1024 * 1024, env: { ...process.env, ...env },
  });
  if (result.error?.code === "ENOENT") fail(`${command} is missing. The operations image ships it.`);
  if (result.error) fail(result.error.message);
  if (!allowStatus.includes(result.status)) fail(`${command} failed: ${(result.stderr || result.stdout || `exit ${result.status}`).trim()}`);
  return result;
}

/** Waits for a child process; resolves with its status and the end of its stderr. */
function completion(child, name) {
  let stderr = "";
  child.stderr?.on("data", (data) => { stderr = (stderr + data).slice(-8192); });
  return new Promise((resolvePromise, reject) => {
    child.once("error", (error) => reject(error.code === "ENOENT" ? new BackupError(`${name} is missing. The operations image ships it.`) : error));
    child.once("close", (status, signal) => resolvePromise({ status: status ?? (signal ? 128 : 1), stderr: stderr.trim() }));
  });
}

// ---------------------------------------------------------------------------
// Database
// ---------------------------------------------------------------------------

export function quoteIdent(name) {
  return `"${String(name).replaceAll('"', '""')}"`;
}

export function quoteTable(qualified) {
  const [schema, ...rest] = qualified.split(".");
  return `${quoteIdent(schema)}.${quoteIdent(rest.join("."))}`;
}

export function quoteLiteral(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

/**
 * A psql session kept open between queries, for the exported snapshot.
 * Each query ends with a marker line so its output can be split.
 */
export function openPsqlSession({ dbUrl, psql = process.env.MINDDY_PSQL || "psql", spawnProcess = spawn }) {
  const { conninfo, env } = connectionSettings(dbUrl);
  const child = spawnProcess(psql, [
    "--no-psqlrc", "--quiet", "--tuples-only", "--no-align", "--set", "ON_ERROR_STOP=1", "--dbname", conninfo,
  ], { stdio: ["pipe", "pipe", "pipe"], env: { ...process.env, ...env, PGAPPNAME: "minddy-backup", PGCONNECT_TIMEOUT: "10" } });
  let stdout = "";
  let stderr = "";
  let waiting = null;
  let closed = null;
  const settle = () => {
    if (!waiting) return;
    const end = stdout.indexOf(`${waiting.marker}\n`);
    if (end !== -1) {
      const output = stdout.slice(0, end);
      stdout = stdout.slice(end + waiting.marker.length + 1);
      const { resolve: done } = waiting;
      waiting = null;
      done(output.split("\n").map((line) => line.trimEnd()).filter(Boolean));
    } else if (closed) {
      const { reject } = waiting;
      waiting = null;
      reject(new BackupError(`psql stopped: ${stderr.trim() || `exit ${closed.status}`}`));
    }
  };
  child.stdout.setEncoding("utf8");
  child.stderr.setEncoding("utf8");
  child.stdout.on("data", (data) => { stdout += data; settle(); });
  child.stderr.on("data", (data) => { stderr = (stderr + data).slice(-8192); });
  child.on("error", (error) => { closed = { status: 1 }; stderr += error.message; settle(); });
  child.on("close", (status) => { closed = { status }; settle(); });
  let sequence = 0;
  return {
    query(sql) {
      if (closed) return Promise.reject(new BackupError(`psql stopped: ${stderr.trim()}`));
      const marker = `__minddy_backup_${process.pid}_${sequence += 1}__`;
      return new Promise((resolvePromise, reject) => {
        waiting = { marker, resolve: resolvePromise, reject };
        child.stdin.write(`${sql}\n\\echo ${marker}\n`);
      });
    },
    async close() {
      if (!closed) {
        child.stdin.end("\\q\n");
        await new Promise((resolvePromise) => (closed ? resolvePromise() : child.once("close", resolvePromise)));
      }
    },
  };
}

/** The SQL that counts the rows of every table in one statement, read inside the snapshot. */
export function countRowsSql(tables) {
  if (tables.length === 0) return "SELECT '' WHERE false;";
  return `${tables.map((table) => `SELECT ${quoteLiteral(table)} || '|' || count(*) FROM ${quoteTable(table)}`).join("\nUNION ALL\n")};`;
}

const TABLES_SQL = (schemas) => `SELECT n.nspname || '.' || c.relname FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE c.relkind = 'r' AND n.nspname IN (${schemas.map(quoteLiteral).join(", ")})
ORDER BY 1;`;

const HEAD_SQL = `SELECT CASE WHEN to_regclass('supabase_migrations.schema_migrations') IS NULL THEN ''
ELSE (SELECT coalesce(max(version), '') FROM supabase_migrations.schema_migrations) END;`;

export function parseCounts(lines) {
  const counts = {};
  for (const line of lines) {
    const index = line.lastIndexOf("|");
    if (index === -1) continue;
    counts[line.slice(0, index)] = Number(line.slice(index + 1));
  }
  return counts;
}

/**
 * Dumps the database inside one exported snapshot and returns what the
 * manifest records about it. The instance keeps running.
 */
export async function captureDatabase({ dbUrl, file, schemas = DUMP_SCHEMAS, session = openPsqlSession({ dbUrl }), pgDump = "pg_dump" }) {
  try {
    await session.query("BEGIN ISOLATION LEVEL REPEATABLE READ, READ ONLY;");
    const [snapshot] = await session.query("SELECT pg_export_snapshot();");
    if (!snapshot) fail("PostgreSQL did not export a snapshot.");
    const [serverVersion] = await session.query("SHOW server_version;");
    const [databaseBytes] = await session.query("SELECT pg_database_size(current_database());");
    const [migrationHead = ""] = await session.query(HEAD_SQL);
    if (!migrationHead) fail("the database has no migration history: it is not a minddy database.");
    const extensions = (await session.query("SELECT e.extname || '|' || n.nspname FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace ORDER BY 1;"))
      .map((line) => { const [name, schema] = line.split("|"); return { name, schema }; });
    const tables = await session.query(TABLES_SQL(schemas));
    const counts = parseCounts(await session.query(countRowsSql(tables)));
    const { conninfo, env } = connectionSettings(dbUrl);
    const child = spawn(pgDump, [
      "--format=custom", `--snapshot=${snapshot}`, "--file", file,
      ...schemas.flatMap((schema) => ["--schema", schema]),
      "--dbname", conninfo,
    ], { stdio: ["ignore", "ignore", "pipe"], env: { ...process.env, ...env, PGAPPNAME: "minddy-backup" } });
    const { status, stderr } = await completion(child, pgDump);
    if (status !== 0) fail(`pg_dump failed: ${stderr || `exit ${status}`}`);
    await session.query("COMMIT;");
    return {
      file: "database/minddy.dump",
      size: statSync(file).size,
      sha256: await sha256File(file),
      databaseBytes: Number(databaseBytes) || 0,
      serverVersion,
      migrationHead,
      schemas,
      extensions,
      tables: counts,
    };
  } finally {
    await session.close();
  }
}

/** A database's size, read before a backup to check the destination's free space. */
export function databaseSize(dbUrl) {
  const { conninfo, env } = connectionSettings(dbUrl);
  const result = run(process.env.MINDDY_PSQL || "psql", ["--no-psqlrc", "--tuples-only", "--no-align", "--dbname", conninfo, "--command", "SELECT pg_database_size(current_database());"], { env });
  return Number(result.stdout.trim()) || 0;
}

/** One line of `pg_restore --list`: its entry type, schema and name. */
const TOC_TYPES = [
  "MATERIALIZED VIEW DATA", "PUBLICATION TABLES IN SCHEMA", "TEXT SEARCH CONFIGURATION", "TEXT SEARCH DICTIONARY",
  "SEQUENCE OWNED BY", "PUBLICATION TABLE", "MATERIALIZED VIEW", "CHECK CONSTRAINT", "DOMAIN CONSTRAINT",
  "EVENT TRIGGER", "FK CONSTRAINT", "FOREIGN TABLE", "SEQUENCE SET", "STATISTICS DATA", "ROW SECURITY",
  "TABLE DATA", "DEFAULT ACL", "LARGE OBJECT", "BLOB DATA", "USER MAPPING",
];

export function parseTocLine(line) {
  const match = /^(\d+); \d+ \d+ (.+)$/.exec(line);
  if (!match) return null;
  const rest = match[2];
  const type = TOC_TYPES.find((candidate) => rest.startsWith(`${candidate} `)) ?? rest.split(" ", 1)[0];
  const tokens = rest.slice(type.length + 1).split(" ");
  return { id: match[1], type, schema: tokens[0], name: tokens.slice(1, -1).join(" ") || tokens[1] || "", line };
}

/** The data entries a restore loads: table rows and sequence positions, minus the services' own tables. */
export function dataRestoreList(toc, { schemas = RESTORE_SCHEMAS, skip = RESTORE_SKIP } = {}) {
  const lines = [];
  const tables = [];
  for (const line of toc.split("\n")) {
    const entry = parseTocLine(line);
    if (!entry || !["TABLE DATA", "SEQUENCE SET"].includes(entry.type) || !schemas.includes(entry.schema)) continue;
    const qualified = `${entry.schema}.${entry.name}`;
    if (skip.has(qualified)) continue;
    lines.push(line);
    if (entry.type === "TABLE DATA") tables.push(qualified);
  }
  return { list: `${lines.join("\n")}\n`, tables };
}

/** The entries a stand-alone verification restores: everything but what ties the dump to the live cluster. */
export function verifyRestoreList(toc) {
  const dropped = new Set(["PUBLICATION TABLE", "PUBLICATION TABLES IN SCHEMA", "EVENT TRIGGER", "DEFAULT ACL", "ACL"]);
  const lines = [];
  for (const line of toc.split("\n")) {
    const entry = parseTocLine(line);
    if (!entry) continue;
    if (dropped.has(entry.type)) continue;
    // The verification database already has a public schema.
    if (entry.type === "SCHEMA" && entry.name === "public") continue;
    if (entry.type === "COMMENT" && entry.name === "SCHEMA public") continue;
    lines.push(line);
  }
  return `${lines.join("\n")}\n`;
}

function tableList(dump) {
  return run("pg_restore", ["--list", dump]).stdout;
}

/**
 * Loads the archive's rows into a database whose schema is at the archive's
 * migration head: existing rows of those tables are removed first, and all
 * of it runs in one transaction with triggers and foreign keys held off.
 */
export async function loadData({ dbUrl, dump, work, log = console.log }) {
  const { list, tables } = dataRestoreList(tableList(dump));
  const { conninfo, env } = connectionSettings(dbUrl);
  const present = new Set(run("psql", ["--no-psqlrc", "--tuples-only", "--no-align", "--dbname", conninfo, "--command", TABLES_SQL(RESTORE_SCHEMAS)], { env })
    .stdout.split("\n").map((line) => line.trim()).filter(Boolean));
  const missing = tables.filter((table) => !present.has(table));
  if (missing.length > 0) {
    fail(`the new database has no ${missing.slice(0, 5).join(", ")}${missing.length > 5 ? ", …" : ""}. ` +
      "Its Auth or Storage service differs from the one that made the archive. Nothing was loaded.");
  }
  const listFile = join(work, "restore.list");
  writeFileSync(listFile, list, { mode: 0o600 });
  log(`→ load ${tables.length} tables in one transaction.`);
  // The transaction is opened here and committed only once pg_restore has
  // exited cleanly: `--single-transaction` would commit at the end of input,
  // so a pg_restore that died mid-stream would leave a half-loaded database.
  // A session that ends with the transaction open is rolled back.
  const psql = spawn("psql", [
    "--no-psqlrc", "--quiet", "--set", "ON_ERROR_STOP=1", "--dbname", conninfo, "--file", "-",
  ], { stdio: ["pipe", "ignore", "pipe"], env: { ...process.env, ...env, PGAPPNAME: "minddy-restore" } });
  const restore = spawn("pg_restore", ["--data-only", "--use-list", listFile, "--file", "-", dump], { stdio: ["ignore", "pipe", "pipe"] });
  const psqlDone = completion(psql, "psql");
  const restoreDone = completion(restore, "pg_restore");
  // psql stopped first (a failed statement): pg_restore would block on a full pipe.
  psqlDone.then(() => { if (restore.exitCode === null && restore.signalCode === null) restore.kill(); }, () => {});
  psql.stdin.on("error", () => {});
  psql.stdin.write("BEGIN;\nSET session_replication_role = replica;\nSET statement_timeout = 0;\n");
  if (tables.length > 0) psql.stdin.write(`TRUNCATE TABLE ${tables.map(quoteTable).join(", ")} CASCADE;\n`);
  restore.stdout.pipe(psql.stdin, { end: false });
  const restored = await restoreDone;
  psql.stdin.end(restored.status === 0 ? "COMMIT;\n" : undefined);
  const loaded = await psqlDone;
  rmSync(listFile, { force: true });
  if (loaded.status !== 0) fail(`the data did not load and nothing was changed: ${loaded.stderr || `exit ${loaded.status}`}`);
  if (restored.status !== 0) fail(`pg_restore could not read the dump and nothing was changed: ${restored.stderr || `exit ${restored.status}`}`);
  return tables;
}

/** Row counts of the given tables, for the comparison with the manifest. */
export function countRows(dbUrl, tables) {
  const { conninfo, env } = connectionSettings(dbUrl);
  return parseCounts(run("psql", ["--no-psqlrc", "--tuples-only", "--no-align", "--dbname", conninfo, "--file", "-"], {
    env, input: countRowsSql(tables),
  }).stdout.split("\n").map((line) => line.trim()).filter(Boolean));
}

export function compareCounts(expected, actual, tables = Object.keys(expected)) {
  const differences = [];
  for (const table of tables) {
    if (!(table in actual)) differences.push(`${table}: missing`);
    else if (actual[table] !== expected[table]) differences.push(`${table}: ${actual[table]} rows, the archive has ${expected[table]}`);
  }
  return differences;
}

// ---------------------------------------------------------------------------
// Archive creation and opening
// ---------------------------------------------------------------------------

/** Files of the configuration folder an archive carries, when they exist. */
export const CONFIG_FILES = ["minddy.env", "minddyctl.conf", "backup.env"];

/**
 * Writes an archive. With `dbUrl` and a Storage folder it is complete; without
 * them (managed profile) it carries the configuration and keys only.
 */
export async function createBackup({
  output, passphrase, release, mode, supabaseRelease, configDir, envFile,
  dbUrl, storageDir, now = new Date(), log = console.log, kdf, statfs = statfsSync,
}) {
  if (!output) fail("--output is required.");
  mkdirSync(output, { recursive: true, mode: 0o700 });
  const id = backupId(now);
  const name = archiveName(id, release);
  const target = join(output, name);
  if (existsSync(target)) fail(`${target} already exists.`);
  const complete = Boolean(dbUrl);
  const storageFiles = complete && storageDir ? await walkFiles(storageDir) : [];
  const storageBytes = storageFiles.reduce((sum, entry) => sum + entry.size, 0);
  const databaseBytes = complete ? databaseSize(dbUrl) : 0;
  assertFreeSpace(output, requiredSpace({ databaseBytes, storageBytes }), { statfs });

  const stage = join(output, `.${name}.staging`);
  rmSync(stage, { recursive: true, force: true });
  mkdirSync(join(stage, "config"), { recursive: true, mode: 0o700 });
  const partial = `${target}.partial`;
  try {
    const config = [];
    for (const file of CONFIG_FILES) {
      const source = file === "minddy.env" ? envFile : join(configDir, file);
      if (!source || !existsSync(source)) continue;
      const copy = join(stage, "config", file);
      writeFileSync(copy, readFileSync(source), { mode: 0o600 });
      config.push({ file: `config/${file}`, size: statSync(copy).size, sha256: await sha256File(copy) });
    }
    if (!config.some((entry) => entry.file === "config/minddy.env")) fail(`${envFile} is missing.`);
    let database = null;
    if (complete) {
      mkdirSync(join(stage, "database"), { mode: 0o700 });
      log("→ dump the database inside one snapshot; the instance keeps running.");
      database = await captureDatabase({ dbUrl, file: join(stage, "database/minddy.dump") });
    }
    const manifest = {
      format: FORMAT,
      id,
      createdAt: now.toISOString(),
      release,
      mode,
      scope: complete ? "complete" : "configuration",
      supabaseRelease: supabaseRelease ?? null,
      database,
      storage: complete && storageDir ? { root: "storage", files: storageFiles.length, bytes: storageBytes, entries: storageFiles } : null,
      config,
    };
    writeJsonAtomic(join(stage, "manifest.json"), manifest, 0o600);

    log(`→ write ${name}.`);
    const args = ["--create", "--file=-", "--format=posix", "--numeric-owner", "--xattrs", "--xattrs-include=user.*",
      "-C", stage, "manifest.json", "config", ...(database ? ["database"] : [])];
    if (manifest.storage) {
      if (basename(storageDir) !== "storage") fail("the Storage folder must be mounted at a path ending in /storage.");
      args.push("-C", dirname(storageDir), "storage");
    }
    const tar = spawn(TAR, args, { stdio: ["ignore", "pipe", "pipe"] });
    const tarDone = completion(tar, "tar");
    const hash = createHash("sha256");
    const counter = new PassThrough();
    let bytes = 0;
    counter.on("data", (chunk) => { hash.update(chunk); bytes += chunk.length; });
    await pipeline(tar.stdout, createEncryptor(passphrase, { release, createdAt: manifest.createdAt, scope: manifest.scope, mode }, kdf ? { kdf } : {}), counter, createWriteStream(partial, { mode: 0o600 }));
    const { status, stderr } = await tarDone;
    const warnings = [];
    // GNU tar exits 1 when a file changed while it was read: a Storage upload during the backup.
    if (status === 1) warnings.push(`a Storage file changed while it was copied: ${stderr.split("\n").at(-1)}`);
    else if (status !== 0) fail(`tar failed: ${stderr || `exit ${status}`}`);
    const deleted = manifest.storage ? manifest.storage.entries.filter((entry) => !existsSync(join(storageDir, entry.path))).length : 0;
    if (deleted > 0) warnings.push(`${deleted} Storage file(s) were deleted while the backup ran; a restore brings back their rows without them.`);
    renameSync(partial, target);
    return { archive: target, name, bytes, sha256: hash.digest("hex"), manifest, warnings };
  } finally {
    rmSync(stage, { recursive: true, force: true });
    rmSync(partial, { force: true });
  }
}

/**
 * Decrypts an archive into `into` and checks every file the manifest lists.
 * With `sameOwner`, Storage files keep their numeric owner (restoration).
 */
export async function openArchive({ archive, passphrase, into, sameOwner = false, log = console.log }) {
  if (!existsSync(archive)) fail(`${archive} does not exist.`);
  rmSync(into, { recursive: true, force: true });
  mkdirSync(into, { recursive: true, mode: 0o700 });
  let header;
  const tar = spawn(TAR, [
    "--extract", "--file=-", "--numeric-owner", "--xattrs", "--xattrs-include=user.*",
    sameOwner ? "--same-owner" : "--no-same-owner", "-C", into,
  ], { stdio: ["pipe", "ignore", "pipe"] });
  const tarDone = completion(tar, "tar");
  tar.stdin.on("error", () => {});
  try {
    await pipeline(createReadStream(archive), createDecryptor(passphrase, { onHeader: (meta) => { header = meta; } }), tar.stdin);
  } catch (error) {
    tar.kill();
    await tarDone;
    rmSync(into, { recursive: true, force: true });
    throw error;
  }
  const { status, stderr } = await tarDone;
  if (status !== 0) {
    rmSync(into, { recursive: true, force: true });
    fail(`the archive did not unpack: ${stderr || `exit ${status}`}`);
  }
  const manifestFile = join(into, "manifest.json");
  if (!existsSync(manifestFile)) fail("the archive has no manifest.json.");
  const manifest = JSON.parse(readFileSync(manifestFile, "utf8"));
  if (manifest.format !== FORMAT) fail(`the manifest uses format ${manifest.format}; this release reads format ${FORMAT}.`);
  const { problems, storageChanged } = await checkFiles(into, manifest);
  if (problems.length > 0) fail(`the archive does not match its manifest:\n  ${problems.slice(0, 10).join("\n  ")}`);
  if (storageChanged.length > 0) {
    log(`! ${storageChanged.length} Storage file(s) changed or were deleted while the backup ran; their rows come back without them:\n  ${storageChanged.slice(0, 10).join("\n  ")}`);
  }
  log(`✓ archive opened: minddy ${manifest.release}, ${manifest.scope} backup of ${manifest.createdAt}.`);
  return { manifest, header };
}

/**
 * Sizes and SHA-256 of the dump, the configuration and every Storage file,
 * against the manifest. Storage files are listed before the database dump and
 * copied after it, while the instance runs: one deleted or replaced in between
 * is reported in `storageChanged`, not as a damaged archive. The archive
 * itself is authenticated, so that difference can only come from the backup.
 */
export async function checkFiles(root, manifest) {
  const problems = [];
  const storageChanged = [];
  const expect = async (path, size, sha256, into = problems) => {
    const file = join(root, path);
    if (!existsSync(file)) return into.push(`${path}: missing`);
    if (statSync(file).size !== size) return into.push(`${path}: size differs`);
    if (await sha256File(file) !== sha256) into.push(`${path}: SHA-256 differs`);
  };
  for (const entry of manifest.config ?? []) await expect(entry.file, entry.size, entry.sha256);
  if (manifest.database) await expect(manifest.database.file, manifest.database.size, manifest.database.sha256);
  for (const entry of manifest.storage?.entries ?? []) await expect(`storage/${entry.path}`, entry.size, entry.sha256, storageChanged);
  return { problems, storageChanged };
}

/**
 * Whether this release can restore the archive: not a newer release, a
 * migration head this release ships, and the same pinned Supabase release.
 */
export function assertRestorable(manifest, { release, migrations, supabaseRelease }) {
  if (compareReleases(manifest.release, release) > 0) {
    fail(`the archive comes from minddy ${manifest.release}, newer than this installation (${release}). Install ${manifest.release} or later, then restore.`);
  }
  if (manifest.database) {
    const head = manifest.database.migrationHead;
    if (!migrations.some((migration) => migration.version === head)) {
      fail(`the archive's last migration (${head}) is not part of minddy ${release}. Install the release the archive comes from (${manifest.release}).`);
    }
    if (manifest.supabaseRelease && supabaseRelease && manifest.supabaseRelease !== supabaseRelease) {
      fail(`the archive was made with Supabase ${manifest.supabaseRelease}; this installation pins ${supabaseRelease}. ` +
        `Restore with minddy ${manifest.release}, then update.`);
    }
  }
}

/**
 * Restores the database of an opened archive into a newly started complete
 * profile: migrations up to the archive's head, the rows, then the
 * migrations the archive predates. Migrations run as `migrateUrl`'s role
 * (postgres, as minddyctl migrate does) so the objects keep their usual
 * owner; the rows load as the superuser `dbUrl`, which may write the auth
 * and storage schemas.
 */
export async function restoreDatabase({ dbUrl, migrateUrl = dbUrl, root, manifest, work = root, log = console.log }) {
  if (!manifest.database) fail("this archive holds no database: it is a configuration backup of a managed instance.");
  const database = psqlDatabase({ dbUrl: migrateUrl });
  log(`→ apply migrations up to ${manifest.database.migrationHead}, the archive's last one.`);
  migrate({ database, until: manifest.database.migrationHead, log });
  const tables = await loadData({ dbUrl, dump: join(root, manifest.database.file), work, log });
  const differences = compareCounts(manifest.database.tables, countRows(dbUrl, tables), tables);
  if (differences.length > 0) fail(`the restored rows differ from the archive:\n  ${differences.slice(0, 10).join("\n  ")}`);
  log(`✓ ${tables.length} tables restored, row counts match the archive.`);
  log("→ apply the migrations newer than the archive.");
  migrate({ database, log });
  return tables;
}

// ---------------------------------------------------------------------------
// Verification in a throwaway database
// ---------------------------------------------------------------------------

export async function waitForDatabase(dbUrl, { timeoutMs = 180_000, sleep = (ms) => new Promise((done) => setTimeout(done, ms)) } = {}) {
  const { conninfo, env } = connectionSettings(dbUrl);
  const deadline = Date.now() + timeoutMs;
  let last = "";
  while (Date.now() < deadline) {
    const result = spawnSync("psql", ["--no-psqlrc", "--tuples-only", "--no-align", "--dbname", conninfo, "--command", "SELECT 1"], {
      encoding: "utf8", env: { ...process.env, ...env, PGCONNECT_TIMEOUT: "5" },
    });
    if (result.status === 0 && result.stdout.trim() === "1") return;
    last = (result.stderr || "").trim();
    await sleep(2000);
  }
  fail(`the verification database did not start: ${last}`);
}

function prepareVerificationSql(manifest) {
  const dumped = new Set(manifest.database.schemas);
  const statements = [
    "DROP SCHEMA IF EXISTS auth CASCADE;",
    "DROP SCHEMA IF EXISTS storage CASCADE;",
    "DROP SCHEMA IF EXISTS supabase_migrations CASCADE;",
    "DROP SCHEMA IF EXISTS public CASCADE;",
    "CREATE SCHEMA public;",
  ];
  for (const { name, schema } of manifest.database.extensions ?? []) {
    if (name === "plpgsql" || dumped.has(schema)) continue;
    statements.push(`DO $minddy$ BEGIN
  CREATE SCHEMA IF NOT EXISTS ${quoteIdent(schema)};
  CREATE EXTENSION IF NOT EXISTS ${quoteIdent(name)} WITH SCHEMA ${quoteIdent(schema)};
EXCEPTION WHEN others THEN RAISE WARNING 'extension % not available: %', ${quoteLiteral(name)}, SQLERRM;
END $minddy$;`);
  }
  return statements.join("\n");
}

const KEY_SAMPLE_SQL = `SELECT CASE WHEN to_regclass('public.envelope_data_keys') IS NULL THEN '' ELSE (
  SELECT coalesce(string_agg(row_json, E'\\n'), '') FROM (
    SELECT json_build_object('scope_kind', scope_kind, 'scope_id', scope_id, 'purpose', purpose,
      'version', version, 'wrapped_key', wrapped_key)::text AS row_json
    FROM public.envelope_data_keys ORDER BY scope_kind, scope_id, purpose, version LIMIT 20) sample) END;`;

/**
 * Restores the dump into a throwaway PostgreSQL (the same image as the
 * instance's database), then checks the tables, their row counts, the
 * migration head and that the archived root key opens a sample of the
 * stored data keys.
 */
export async function verifyDatabase({ dbUrl, root, manifest, log = console.log }) {
  const { conninfo, env } = connectionSettings(dbUrl);
  await waitForDatabase(dbUrl);
  run("psql", ["--no-psqlrc", "--quiet", "--set", "ON_ERROR_STOP=1", "--dbname", conninfo, "--file", "-"], {
    env, input: prepareVerificationSql(manifest),
  });
  const dump = join(root, manifest.database.file);
  const listFile = join(root, "verify.list");
  writeFileSync(listFile, verifyRestoreList(tableList(dump)), { mode: 0o600 });
  log("→ restore the dump into a throwaway database.");
  const restored = run("pg_restore", ["--no-owner", "--no-privileges", "--use-list", listFile, "--dbname", conninfo, dump], {
    env, allowStatus: [0, 1],
  });
  const ignored = Number(/errors ignored on restore: (\d+)/.exec(restored.stderr)?.[1] ?? 0);
  const errors = restored.stderr.split("\n").filter((line) => line.startsWith("pg_restore: error:")).slice(0, 5);
  const tables = Object.keys(manifest.database.tables);
  const present = new Set(run("psql", ["--no-psqlrc", "--tuples-only", "--no-align", "--dbname", conninfo, "--command", TABLES_SQL(manifest.database.schemas)], { env })
    .stdout.split("\n").map((line) => line.trim()).filter(Boolean));
  const differences = compareCounts(manifest.database.tables, countRows(dbUrl, tables.filter((table) => present.has(table))), tables);
  const head = run("psql", ["--no-psqlrc", "--tuples-only", "--no-align", "--dbname", conninfo, "--command", HEAD_SQL], { env }).stdout.trim();
  const problems = [...differences];
  if (head !== manifest.database.migrationHead) problems.push(`migration head ${head || "missing"}, the archive records ${manifest.database.migrationHead}`);
  const sample = run("psql", ["--no-psqlrc", "--tuples-only", "--no-align", "--dbname", conninfo, "--command", KEY_SAMPLE_SQL], { env }).stdout.trim();
  const keys = await checkKeySample(sample, root);
  if (keys.problem) problems.push(keys.problem);
  return {
    ok: problems.length === 0,
    tables: tables.length,
    rows: Object.values(manifest.database.tables).reduce((sum, value) => sum + value, 0),
    problems,
    restoreWarnings: ignored,
    restoreErrors: errors,
    keysOpened: keys.opened,
  };
}

/** Opens up to 20 wrapped data keys with the root key of the archived configuration. */
export async function checkKeySample(sample, root) {
  const { parseEnvironment } = await import("./self-hosting-install.mjs");
  const values = parseEnvironment(readFileSync(join(root, "config/minddy.env"), "utf8"));
  if (!sample) return { opened: 0 };
  const { parseRegistryOutput, verifyRootRecords } = await import("./rewrap-data-root.mjs");
  if (!values.MINDDY_DATA_ROOT_KEY) return { opened: 0, problem: "the database holds encrypted data keys but the archived configuration has no MINDDY_DATA_ROOT_KEY" };
  try {
    return { opened: await verifyRootRecords(parseRegistryOutput(sample), values.MINDDY_DATA_ROOT_KEY) };
  } catch {
    return { opened: 0, problem: "the archived MINDDY_DATA_ROOT_KEY does not open the stored data keys" };
  }
}

// ---------------------------------------------------------------------------
// Retention
// ---------------------------------------------------------------------------

function isoWeek(time) {
  const date = new Date(time);
  const day = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - day + 3);
  const year = date.getUTCFullYear();
  const first = new Date(Date.UTC(year, 0, 4));
  return `${year}-W${1 + Math.round(((date - first) / 86_400_000 - 3 + ((first.getUTCDay() + 6) % 7)) / 7)}`;
}

/**
 * The archives to delete: keep the newest archive of each of the last
 * `keepDaily` days that have one, and of each of the last `keepWeekly` weeks.
 * The newest archive and `protect` (the one just written) always stay, even
 * with both counts at 0: an update records that archive as its way back.
 */
export function expiredArchives(names, { keepDaily = 7, keepWeekly = 4, protect = null } = {}) {
  const archives = names.map((name) => ({ name, parsed: parseArchiveName(name) }))
    .filter((archive) => archive.parsed)
    .sort((a, b) => b.parsed.time - a.parsed.time);
  const keep = new Set(protect ? [protect] : []);
  if (archives.length > 0) keep.add(archives[0].name);
  const pick = (keyOf, count) => {
    const seen = new Set();
    for (const archive of archives) {
      const key = keyOf(archive.parsed.time);
      if (seen.has(key)) continue;
      if (seen.size >= count) break;
      seen.add(key);
      keep.add(archive.name);
    }
  };
  pick((time) => new Date(time).toISOString().slice(0, 10), keepDaily);
  pick(isoWeek, keepWeekly);
  return archives.filter((archive) => !keep.has(archive.name)).map((archive) => archive.name);
}

export function pruneArchives(directory, options, { log = console.log } = {}) {
  const expired = expiredArchives(readdirSync(directory), options);
  for (const name of expired) {
    unlinkSync(join(directory, name));
    log(`  removed the expired archive ${name}`);
  }
  return expired;
}

// ---------------------------------------------------------------------------
// S3-compatible copy
// ---------------------------------------------------------------------------

function hmac(key, value) {
  return createHmac("sha256", key).update(value).digest();
}

function sha256Hex(value) {
  return createHash("sha256").update(value).digest("hex");
}

function encodeRfc3986(value) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);
}

/** AWS Signature Version 4 for S3: returns the headers to send, Authorization included. */
export function signS3Request({ method, url, region, accessKeyId, secretAccessKey, headers = {}, payloadHash = "UNSIGNED-PAYLOAD", now = new Date() }) {
  const target = new URL(url);
  const amzDate = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const day = amzDate.slice(0, 8);
  const all = { ...headers, host: target.host, "x-amz-content-sha256": payloadHash, "x-amz-date": amzDate };
  const names = Object.keys(all).map((name) => name.toLowerCase()).sort();
  const lower = Object.fromEntries(Object.entries(all).map(([name, value]) => [name.toLowerCase(), String(value).trim().replace(/\s+/g, " ")]));
  const query = [...target.searchParams.entries()]
    .map(([key, value]) => [encodeRfc3986(key), encodeRfc3986(value)])
    .sort(([a, x], [b, y]) => (a === b ? (x < y ? -1 : 1) : a < b ? -1 : 1))
    .map(([key, value]) => `${key}=${value}`).join("&");
  const path = target.pathname.split("/").map((segment) => encodeRfc3986(decodeURIComponent(segment))).join("/");
  const canonical = [method, path || "/", query, ...names.map((name) => `${name}:${lower[name]}`), "", names.join(";"), payloadHash].join("\n");
  const scope = `${day}/${region}/s3/aws4_request`;
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256Hex(canonical)].join("\n");
  const key = hmac(hmac(hmac(hmac(`AWS4${secretAccessKey}`, day), region), "s3"), "aws4_request");
  const signature = createHmac("sha256", key).update(toSign).digest("hex");
  return {
    ...Object.fromEntries(names.filter((name) => name !== "host").map((name) => [name, lower[name]])),
    authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${names.join(";")}, Signature=${signature}`,
  };
}

/** Remote settings from backup.env, or null when no destination is set. */
export function remoteSettings(values) {
  const endpoint = values.MINDDY_BACKUP_S3_ENDPOINT;
  if (!endpoint) return null;
  const settings = {
    endpoint: endpoint.replace(/\/+$/, ""),
    bucket: values.MINDDY_BACKUP_S3_BUCKET,
    region: values.MINDDY_BACKUP_S3_REGION || "us-east-1",
    prefix: (values.MINDDY_BACKUP_S3_PREFIX || "").replace(/^\/+/, ""),
    accessKeyId: values.MINDDY_BACKUP_S3_ACCESS_KEY_ID,
    secretAccessKey: values.MINDDY_BACKUP_S3_SECRET_ACCESS_KEY,
  };
  if (!settings.endpoint.startsWith("https://") && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(settings.endpoint)) {
    fail("MINDDY_BACKUP_S3_ENDPOINT must be an https:// address.");
  }
  for (const key of ["bucket", "accessKeyId", "secretAccessKey"]) {
    if (!settings[key]) fail(`MINDDY_BACKUP_S3_${key === "bucket" ? "BUCKET" : key === "accessKeyId" ? "ACCESS_KEY_ID" : "SECRET_ACCESS_KEY"} is missing from backup.env.`);
  }
  return settings;
}

const PART_BYTES = 64 * 1024 * 1024;

async function s3(settings, method, path, { query = "", body, headers = {}, payloadHash, fetchImpl = fetch } = {}) {
  const url = `${settings.endpoint}/${encodeRfc3986(settings.bucket)}/${path.split("/").map(encodeRfc3986).join("/")}${query ? `?${query}` : ""}`;
  const signed = signS3Request({ method, url, region: settings.region, accessKeyId: settings.accessKeyId, secretAccessKey: settings.secretAccessKey, headers, payloadHash: payloadHash ?? (body ? sha256Hex(body) : sha256Hex("")) });
  const response = await fetchImpl(url, { method, headers: signed, body });
  if (!response.ok) {
    const text = (await response.text()).slice(0, 300).replace(/\s+/g, " ");
    fail(`the copy to ${settings.endpoint} failed (${method} ${response.status}): ${text}`);
  }
  return response;
}

/** Copies an archive to the S3-compatible destination, in 64 MiB parts. */
export async function uploadArchive(file, settings, { fetchImpl = fetch } = {}) {
  const key = `${settings.prefix}${basename(file)}`;
  const size = statSync(file).size;
  const fd = openSync(file, "r");
  try {
    const part = (index) => {
      const length = Math.min(PART_BYTES, size - index * PART_BYTES);
      const buffer = Buffer.alloc(length);
      readSync(fd, buffer, 0, length, index * PART_BYTES);
      return buffer;
    };
    if (size <= PART_BYTES) {
      await s3(settings, "PUT", key, { body: part(0), fetchImpl });
      return key;
    }
    const created = await (await s3(settings, "POST", key, { query: "uploads=", fetchImpl })).text();
    const uploadId = /<UploadId>([^<]+)<\/UploadId>/.exec(created)?.[1];
    if (!uploadId) fail("the S3 destination did not start a multipart upload.");
    const etags = [];
    try {
      for (let index = 0; index * PART_BYTES < size; index += 1) {
        const response = await s3(settings, "PUT", key, { query: `partNumber=${index + 1}&uploadId=${encodeRfc3986(uploadId)}`, body: part(index), fetchImpl });
        etags.push(response.headers.get("etag"));
      }
      const xml = `<CompleteMultipartUpload>${etags.map((etag, index) => `<Part><PartNumber>${index + 1}</PartNumber><ETag>${etag}</ETag></Part>`).join("")}</CompleteMultipartUpload>`;
      await s3(settings, "POST", key, { query: `uploadId=${encodeRfc3986(uploadId)}`, body: Buffer.from(xml), headers: { "content-type": "application/xml" }, fetchImpl });
    } catch (error) {
      await s3(settings, "DELETE", key, { query: `uploadId=${encodeRfc3986(uploadId)}`, fetchImpl }).catch(() => {});
      throw error;
    }
    return key;
  } finally {
    closeSync(fd);
  }
}
