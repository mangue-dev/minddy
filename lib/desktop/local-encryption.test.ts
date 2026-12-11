import { describe, expect, it } from "vitest";

// The bootstrap the cloned release runs after the installer writes the file.
import { encryptionEnvironment } from "../../scripts/self-hosting-encryption.mjs";
import { parseEnvFile } from "./local-account";
import {
  readMaintenancePass,
  runEncryptionCatchUp,
  withCronSecret,
  withLocalEncryption,
  type MaintenancePass,
} from "./local-encryption";
import { withAdminEmail, withConfigOverrides } from "./local-installer";

const ROOT = "a".repeat(64);
const NEW_KEY = "b".repeat(64);
const generate = () => NEW_KEY;

describe("local instance encryption settings (MIN-1141)", () => {
  it("starts a new installation encrypted, and the bootstrap keeps that choice", () => {
    const prepared = withConfigOverrides(withAdminEmail("", "owner@local.minddy.app"));
    const update = withLocalEncryption(prepared, generate);
    expect(update.change).toBe("added");
    const env = parseEnvFile(update.text);
    expect(env.ADMIN_EMAILS).toBe("owner@local.minddy.app");
    expect(env.MINDDY_CONFIG_OVERRIDES).toBe("1");
    expect(env.MINDDY_CONTENT_ENCRYPTION_ENABLED).toBe("true");
    expect(env.MINDDY_DATA_ROOT_KEY).toBe(NEW_KEY);
    expect(encryptionEnvironment(env)).toEqual({
      MINDDY_CONTENT_ENCRYPTION_ENABLED: "true",
      MINDDY_DATA_ROOT_KEY: NEW_KEY,
    });
  });

  it("switches on an installed instance left in clear and keeps its root key", () => {
    const installed = `MINDDY_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321\nMINDDY_CONTENT_ENCRYPTION_ENABLED=false\nMINDDY_DATA_ROOT_KEY=${ROOT}\n`;
    const update = withLocalEncryption(installed, generate);
    expect(update.change).toBe("enabled");
    expect(update.text).toBe(installed.replace("ENABLED=false", "ENABLED=true"));
  });

  it("generates a root for an instance from before encryption, which never wrote one", () => {
    const update = withLocalEncryption("SUPABASE_SERVICE_ROLE_KEY=service\n", generate);
    expect(update.change).toBe("enabled");
    expect(parseEnvFile(update.text)).toMatchObject({
      MINDDY_CONTENT_ENCRYPTION_ENABLED: "true",
      MINDDY_DATA_ROOT_KEY: NEW_KEY,
    });
  });

  it("leaves an encrypted instance and every unsafe file unchanged", () => {
    const encrypted = `MINDDY_CONTENT_ENCRYPTION_ENABLED=true\nMINDDY_DATA_ROOT_KEY=${ROOT}\n`;
    expect(withLocalEncryption(encrypted, generate)).toEqual({ text: encrypted, change: "none" });
    for (const [text, problem] of [
      ["MINDDY_CONTENT_ENCRYPTION_ENABLED=false\n", "missing_root"],
      ["MINDDY_CONTENT_ENCRYPTION_ENABLED=true\n", "missing_root"],
      ["MINDDY_DATA_ROOT_KEY=placeholder\n", "invalid_root"],
      [`MINDDY_CONTENT_ENCRYPTION_ENABLED=yes\nMINDDY_DATA_ROOT_KEY=${ROOT}\n`, "invalid_flag"],
    ] as const) {
      expect(withLocalEncryption(text, generate)).toEqual({ text, change: "none", problem });
    }
  });

  it("adds the maintenance secret once", () => {
    expect(withCronSecret("A=1\n", generate)).toBe(`A=1\nCRON_SECRET=${NEW_KEY}\n`);
    expect(withCronSecret("CRON_SECRET=kept\n", generate)).toBe("CRON_SECRET=kept\n");
  });
});

describe("encryption maintenance passes", () => {
  it("reads progress, unstarted domains and failures from the route's counters", () => {
    expect(readMaintenancePass(200, {
      rotation: { scanned: 2, advanced: 1, failed: 0 },
      issues: { scanned: 50, migrated: 40, unchanged: 10, conflicted: 0, failed: 0, interrupted: false },
      page_content: null,
    })).toEqual({ kind: "pass", progress: 41, unfinished: true, failedDomains: [] });
    expect(readMaintenancePass(503, {
      issues: { scanned: 3, migrated: 0, unchanged: 3, failed: 0 },
      relay_provisioning: { failed: true },
      invitation_failed: true,
    })).toEqual({ kind: "pass", progress: 0, unfinished: false, failedDomains: ["relay_provisioning", "invitations"] });
  });

  it("does not count icons checked again on every pass as progress", () => {
    expect(readMaintenancePass(200, {
      project_icons: { scanned: 1, migrated: 0, verified: 1, conflicted: 0, orphaned: 0, failed: 0, interrupted: false },
    })).toEqual({ kind: "pass", progress: 0, unfinished: false, failedDomains: [] });
  });

  it("recognizes a disabled instance, a refused secret and a broken answer", () => {
    expect(readMaintenancePass(200, { skipped: true })).toEqual({ kind: "disabled" });
    expect(readMaintenancePass(401, { error: "unauthorized" })).toEqual({ kind: "unauthorized" });
    expect(readMaintenancePass(500, { error: "backfill_failed" })).toEqual({ kind: "error" });
    expect(readMaintenancePass(502, null)).toEqual({ kind: "error" });
  });

  const passes = (...answers: MaintenancePass[]) => {
    let index = 0;
    return async () => answers[Math.min(index++, answers.length - 1)];
  };
  const signal = new AbortController().signal;

  it("runs until a pass finds nothing left", async () => {
    const seen: number[] = [];
    const outcome = await runEncryptionCatchUp({
      signal,
      onProgress: (total) => seen.push(total),
      pass: passes(
        { kind: "pass", progress: 30, unfinished: true, failedDomains: [] },
        { kind: "pass", progress: 0, unfinished: true, failedDomains: [] },
        { kind: "error" },
        { kind: "pass", progress: 5, unfinished: false, failedDomains: [] },
        { kind: "pass", progress: 0, unfinished: false, failedDomains: [] },
      ),
    });
    expect(outcome).toEqual({ result: "complete", passes: 5, progress: 35, failedDomains: [] });
    expect(seen).toEqual([30, 35]);
  });

  it("reports domains that still fail once nothing else moves", async () => {
    const outcome = await runEncryptionCatchUp({
      signal,
      pass: passes({ kind: "pass", progress: 0, unfinished: false, failedDomains: ["relay_provisioning"] }),
    });
    expect(outcome.result).toBe("incomplete");
    expect(outcome.failedDomains).toEqual(["relay_provisioning"]);
  });

  it("stops on a disabled instance, a refused secret, repeated errors, the limit and a stop", async () => {
    expect((await runEncryptionCatchUp({ signal, pass: passes({ kind: "disabled" }) })).result).toBe("disabled");
    expect((await runEncryptionCatchUp({ signal, pass: passes({ kind: "unauthorized" }) })).result).toBe("failed");
    const failing = await runEncryptionCatchUp({ signal, pass: async () => { throw new Error("offline"); } });
    expect(failing).toMatchObject({ result: "failed", passes: 3 });
    const busy = await runEncryptionCatchUp({
      signal,
      maxPasses: 4,
      pass: passes({ kind: "pass", progress: 1, unfinished: false, failedDomains: [] }),
    });
    expect(busy).toMatchObject({ result: "unfinished", passes: 4, progress: 4 });
    const controller = new AbortController();
    const stopped = await runEncryptionCatchUp({
      signal: controller.signal,
      pass: async () => {
        controller.abort();
        return { kind: "pass", progress: 1, unfinished: true, failedDomains: [] };
      },
    });
    expect(stopped).toMatchObject({ result: "stopped", passes: 1 });
  });
});
