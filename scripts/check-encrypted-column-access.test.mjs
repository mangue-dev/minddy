import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("..", import.meta.url));
const reader = "lib/server/project-working-set-readers.ts";
const source = readFileSync(join(root, reader), "utf8");
const checker = join(root, "scripts/check-encrypted-column-access.mjs");

function check(files) {
  const directory = mkdtempSync(join(tmpdir(), "minddy-encrypted-reader-"));
  try {
    execFileSync("git", ["init", "--quiet", directory]);
    for (const [file, content] of Object.entries(files)) {
      const target = join(directory, file);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, content);
    }
    return spawnSync(process.execPath, [checker], { cwd: directory, encoding: "utf8" });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test("accepts the exact reviewed complete invitation reader", () => {
  const result = check({ [reader]: source });
  assert.equal(result.status, 0, result.stderr);
});

test("rejects missing invitation decoding or encrypted projection in the reviewed reader", () => {
  for (const changed of [source.replace("await decryptInvitationEmail(row", "await unreviewedDecode(row"),
    source.replace("invited_email_ciphertext", "unreviewed_email")]) {
    assert.notEqual(changed, source);
    const result = check({ [reader]: changed });
    assert.equal(result.status, 1);
    assert.ok(result.stderr.includes(reader));
  }
});

test("the invitation registration does not authorize raw issue or objective readers", () => {
  for (const table of ["issues", "objectives"]) {
    const result = check({ [reader]: `${source}\nauth.supabase.from("${table}").select("*");\n` });
    assert.equal(result.status, 1);
    assert.ok(result.stderr.includes(reader));
  }
});

test("rejects invitation access outside the reviewed path", () => {
  const file = "lib/server/unreviewed-invitations.ts";
  const result = check({ [file]: 'service.from("project_invitations").select("*");' });
  assert.equal(result.status, 1);
  assert.ok(result.stderr.includes(file));
});

const {
  checkEncryptedAccess, effectiveRules, ruleCoverageErrors, seedReadsSealedColumn,
} = await import("./check-encrypted-column-access.mjs");
const policy = JSON.parse(readFileSync(join(root, "lib/server/encryption/data-policy.json"), "utf8"));
const consumers = JSON.parse(readFileSync(join(root, "docs/security/encryption/consumers.json"), "utf8"));
const run = (files, overrides = {}) => checkEncryptedAccess({ files, policy, consumers, ...overrides });

test("every sealed table of the data policy has an access rule", () => {
  assert.deepEqual(ruleCoverageErrors(policy), []);
});

test("a sealed table without a rule fails the check", () => {
  const extended = { ...policy, brand_new_notes: { scope: { kind: "user", column: "user_id" },
    encrypted: ["body"], clear: {} } };
  assert.deepEqual(ruleCoverageErrors(extended), ["brand_new_notes: sealed table has no access rule"]);
  const result = run({}, { policy: extended });
  assert.deepEqual(result.coverageErrors, ["brand_new_notes: sealed table has no access rule"]);
});

test("a table that is not sealed needs no rule", () => {
  const extended = { ...policy, brand_new_flags: { scope: { kind: "user", column: "user_id" },
    encrypted: [], clear: { routing_identity: ["id"] } } };
  assert.deepEqual(ruleCoverageErrors(extended), []);
});

test("the encryption backfill files of a rule come from the consumer inventory", () => {
  const push = effectiveRules(consumers)
    .find((rule) => rule.resources.includes("push_subscriptions"));
  assert.ok(push.allowed.has("lib/server/push/send.ts"));
  assert.ok(push.allowed.has("lib/server/encryption/push-backfill.ts"));
  const stripped = consumers.filter((call) => call.file !== "lib/server/encryption/push-backfill.ts");
  const without = effectiveRules(stripped)
    .find((rule) => rule.resources.includes("push_subscriptions"));
  assert.ok(!without.allowed.has("lib/server/encryption/push-backfill.ts"));
});

test("an inventory-governed table is limited to the files the inventory records", () => {
  const file = "lib/server/pages-new-reader.ts";
  const source = 'service.from("pages").select("id");';
  assert.deepEqual(run({ [file]: source }).violations, [file]);
  const inventory = [...consumers, { file, operation: "from", resource: "pages", line: 1, storage: false }];
  assert.deepEqual(run({ [file]: source }, { consumers: inventory }).violations, []);
});

test("a storage bucket named like a table is not a table access", () => {
  const file = "lib/server/bucket-user.ts";
  assert.deepEqual(run({ [file]: 'await service.storage.from("attachments").remove([path]);' }).violations, []);
});

test("a demo seed may read a sealed table by column, never a sealed column", () => {
  const seed = "captures/world/seed/099-new-seed.mjs";
  const ids = `await sb.from("issues").select("id, number, status").eq("project_id", id);`;
  const title = `await sb.from("issues").select("id, title").eq("project_id", id);`;
  const everything = `await sb.from("issues").select("*");`;
  assert.deepEqual(run({ [seed]: ids }).violations, []);
  assert.deepEqual(run({ [seed]: title }).violations, [seed]);
  assert.deepEqual(run({ [seed]: everything }).violations, [seed]);
  assert.equal(seedReadsSealedColumn(title, "issues", policy), true);
  assert.equal(seedReadsSealedColumn(ids, "issues", policy), false);
});

test("a reviewed seed that reads sealed columns stays allowed", () => {
  const seed = "captures/world/seed/002-projet-aurora.mjs";
  assert.deepEqual(run({ [seed]: 'await sb.from("issues").select("id, title");' }).violations, []);
});

test("runs the check when the script is reached through a symlinked path", () => {
  const directory = mkdtempSync(join(tmpdir(), "minddy-encrypted-link-"));
  try {
    const link = join(directory, "repo");
    symlinkSync(root, link);
    const result = spawnSync(process.execPath, [join(link, "scripts/check-encrypted-column-access.mjs")],
      { cwd: link, encoding: "utf8" });
    assert.match(result.stdout + result.stderr, /Encrypted column access check passed\.|limited to the reviewed server paths/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
