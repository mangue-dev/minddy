import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

const script = path.resolve("scripts/check-encrypted-column-access.mjs");

function check(file: string, source: string) {
  const root = mkdtempSync(path.join(tmpdir(), "minddy-encrypted-access-"));
  try {
    execFileSync("git", ["init", "--quiet", root]);
    for (const directory of ["app", "lib", path.dirname(file)]) {
      mkdirSync(path.join(root, directory), { recursive: true });
    }
    writeFileSync(path.join(root, file), source);
    return spawnSync(process.execPath, [script], { cwd: root, encoding: "utf8" });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

describe("encrypted access CI guard", () => {
  it.each([
    ["app/api/unsafe.ts", 'service.rpc("create_project_invitation_guarded", params)'],
    ["lib/unsafe.ts", 'service.rpc("create_project_invitation_encrypted_guarded", params)'],
    ["components/unsafe.tsx", 'service.from("project_invitations").select("*")'],
    ["scripts/unsafe.mjs", 'service.from("project_invitations").update(patch)'],
    ["app/unsafe.ts", 'service.from("envelope_data_keys").select("*")'],
    ["lib/unsafe.ts", 'service.rpc("rotate_envelope_data_key", params)'],
    ["lib/server/export.ts", 'service.from("user_scratchpad").select("content")'],
    ["components/notes.tsx", 'client.from("user_scratchpad").update(patch)'],
    ["lib/server/export.ts", 'service.from("stat_events").select("*")'],
    ["lib/server/export.ts", 'service.from("categories").select("name")'],
    ["lib/server/export.ts", 'service.from("issues").select("title")'],
    ["app/unsafe.ts", 'service.from("comments").select("issue:issues(id, title)")'],
    ["app/unsafe.ts", 'service.rpc("migrate_issue_ciphertext", params)'],
    ["lib/server/export.ts", 'service.rpc("delete_category_guarded", params)'],
    ["app/unsafe.ts", 'service.from("stat_events").insert(rows)'],
    // A sealed table read by a file the reviewed inventory does not list.
    ["app/unsafe.ts", 'service.from("projects").select("id")'],
    ["captures/world/seed/005-carnet.mjs", 'client.from("user_scratchpad").select("user_id,content")'],
    ["lib/server/unreviewed-reader.ts", 'client.from(table).select("title")'],
    ["lib/server/trash.ts", 'service.from(table).select("title")'],
    ["lib/server/encryption/forge-attachment-readiness.ts", 'service.from("envelope_data_keys").select("*")'],
    ["lib/server/encryption/forge-attachment-readiness.ts", 'service.rpc("create_envelope_data_key_if_absent", params)'],
    ["lib/server/encryption/forge-attachment-readiness.ts", 'service.from("envelope_data_keys").select("version"); await decodeAttachmentObject(path,bytes); createHash("sha256"); service.from("forge_attachment_objects").update(patch)'],
  ])("rejects unreviewed access in %s", (file, source) => {
    const result = check(file, source);
    expect(result.status, result.stdout + result.stderr).toBe(1);
    expect(result.stderr).toContain(file);
  });

  it.each([
    ["lib/server/members.ts", 'service.rpc("create_project_invitation_guarded", params)'],
    ["lib/server/encryption/registry.ts", 'service.from("envelope_data_keys").select("*")'],
    ["lib/server/encryption/forge-attachment-readiness.ts", 'service.from("envelope_data_keys").select("version"); await decodeAttachmentObject(path,bytes); createHash("sha256")'],
    ["app/safe.ts", 'service.from("project_members").select("*")'],
    ["lib/server/scratchpad.ts", 'client.from("user_scratchpad").select("*")'],
    ["lib/server/stat-events.ts", 'service.from("stat_events").select("*")'],
    ["lib/server/issue-store.ts", 'client.from("issues").select("*")'],
    ["lib/server/encryption/stat-events-backfill.ts", 'service.from("stat_events").update(patch)'],
    ["lib/server/encryption/scratchpad-backfill.ts", 'service.from("user_scratchpad").update(patch)'],
    ["captures/world/seed/005-carnet.mjs", 'client.from("user_scratchpad").select("user_id")'],
  ])("allows reviewed access in %s", (file, source) => {
    const result = check(file, source);
    expect(result.status, result.stdout + result.stderr).toBe(0);
  });
});
