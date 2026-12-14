import { createServer, type Server } from "node:http";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * `desktop/src/local-account.ts` against a fake GoTrue: the admin calls that
 * create or recover the owner, the keychain round trip, the password grant,
 * and turning off a second factor the local instance no longer offers.
 */
const dirs = vi.hoisted(() => ({ userData: "" }));
// Only the asynchronous keychain API exists here: Electron 46 removes the
// synchronous methods, so a call to one of them fails the suite.
const keychain = vi.hoisted(() => ({ available: true, rotated: false, prefix: "enc:" }));
vi.mock("../../desktop/node_modules/electron", () => ({
  app: { getPath: () => dirs.userData },
  safeStorage: {
    isAsyncEncryptionAvailable: async () => keychain.available,
    encryptStringAsync: async (value: string) => Buffer.from(`${keychain.prefix}${value}`),
    decryptStringAsync: async (value: Buffer) => ({
      result: value.toString().replace(/^(?:enc|v2):/, ""),
      shouldReEncrypt: keychain.rotated,
    }),
  },
}));

let server: Server;
let root: string;
interface FakeUser {
  id: string;
  email: string;
  password: string;
  app_metadata?: Record<string, unknown>;
  factors?: string[];
}
let users: FakeUser[];
let calls: string[];

beforeEach(async () => {
  vi.resetModules();
  Object.assign(keychain, { available: true, rotated: false, prefix: "enc:" });
  users = [];
  calls = [];
  dirs.userData = mkdtempSync(path.join(tmpdir(), "minddy-account-"));
  root = mkdtempSync(path.join(tmpdir(), "minddy-clone-"));
  server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      const json = body ? JSON.parse(body) : {};
      calls.push(`${request.method} ${request.url} ${request.headers.apikey}`);
      const send = (status: number, value: unknown) => {
        response.writeHead(status, { "Content-Type": "application/json" });
        response.end(JSON.stringify(value));
      };
      if (request.method === "POST" && request.url === "/auth/v1/admin/users") {
        if (users.some((user) => user.email === json.email)) return send(422, { msg: "already registered" });
        users.push({ id: `u${users.length + 1}`, email: json.email, password: json.password });
        return send(200, { id: users.at(-1)!.id });
      }
      const one = /^\/auth\/v1\/admin\/users\/([^/?]+)(\/factors(?:\/([^/?]+))?)?$/.exec(request.url ?? "");
      const target = one ? users.find((entry) => entry.id === one[1]) : undefined;
      if (one && one[2] && target) {
        if (request.method === "GET") return send(200, (target.factors ?? []).map((id) => ({ id, status: "verified" })));
        if (request.method === "DELETE" && one[3]) {
          target.factors = (target.factors ?? []).filter((id) => id !== one[3]);
          return send(200, {});
        }
      }
      if (request.method === "GET" && one && !one[2]) return target ? send(200, target) : send(404, {});
      if (request.method === "GET" && request.url?.startsWith("/auth/v1/admin/users")) return send(200, { users });
      if (request.method === "PUT" && one && !one[2]) {
        if (!target) return send(404, {});
        if (json.password !== undefined) target.password = json.password;
        if (json.app_metadata !== undefined) target.app_metadata = json.app_metadata;
        return send(200, { id: target.id });
      }
      if (request.method === "DELETE" && request.url?.startsWith("/rest/v1/mfa_recovery_codes?")) return send(204, null);
      if (request.method === "POST" && request.url === "/auth/v1/token?grant_type=password") {
        const user = users.find((entry) => entry.email === json.email && entry.password === json.password);
        if (!user) return send(400, { error: "invalid_grant" });
        // The access token carries the flag: the database refuses that session.
        const enrolled = user.app_metadata?.mfa_enabled === true;
        return send(200, {
          access_token: enrolled ? "access-with-2fa" : "access",
          refresh_token: "refresh",
          user: { id: user.id, app_metadata: user.app_metadata ?? {} },
        });
      }
      send(404, {});
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as { port: number };
  writeFileSync(
    path.join(root, ".env.local"),
    `MINDDY_PUBLIC_SUPABASE_URL=http://127.0.0.1:${port}\nMINDDY_PUBLIC_SUPABASE_ANON_KEY=anon\nSUPABASE_SERVICE_ROLE_KEY=service\n`,
  );
});

afterEach(() => {
  server.close();
  rmSync(dirs.userData, { recursive: true, force: true });
  rmSync(root, { recursive: true, force: true });
});

describe("desktop local account runtime", () => {
  it("creates the owner with the service key, keeps the password encrypted, and signs in with the anon key", async () => {
    const { ensureLocalAccount, localAccountSession } = await import("../../desktop/src/local-account");
    await ensureLocalAccount(root);
    expect(users).toHaveLength(1);
    expect(users[0].email).toBe("owner@local.minddy.app");
    const stored = JSON.parse(readFileSync(path.join(dirs.userData, "local-account.json"), "utf8"));
    expect(stored.password).not.toContain(users[0].password);
    await expect(localAccountSession(root)).resolves.toEqual({ access_token: "access", refresh_token: "refresh" });
    expect(calls[0]).toBe("POST /auth/v1/admin/users service");
    expect(calls.at(-1)).toBe("POST /auth/v1/token?grant_type=password anon");
  });

  it("finds the owner again after a reinstall and gives it a new password", async () => {
    users.push({ id: "kept", email: "owner@local.minddy.app", password: "old" });
    const { ensureLocalAccount, localAccountSession } = await import("../../desktop/src/local-account");
    await ensureLocalAccount(root);
    expect(users).toHaveLength(1);
    expect(users[0].password).not.toBe("old");
    await expect(localAccountSession(root)).resolves.not.toBeNull();
  });

  it("signs nothing in for another folder or without a managed account", async () => {
    const { ensureLocalAccount, localAccountSession } = await import("../../desktop/src/local-account");
    await expect(localAccountSession(root)).resolves.toBeNull();
    await ensureLocalAccount(root);
    await expect(localAccountSession(path.join(root, "elsewhere"))).resolves.toBeNull();
    await expect(localAccountSession(null)).resolves.toBeNull();
  });
  it("signs in with a password stored before the move to the asynchronous keychain", async () => {
    const { ensureLocalAccount, localAccountSession } = await import("../../desktop/src/local-account");
    await ensureLocalAccount(root);
    const file = path.join(dirs.userData, "local-account.json");
    const stored = JSON.parse(readFileSync(file, "utf8"));
    // encryptString() and encryptStringAsync() write the same base64 blob.
    writeFileSync(file, JSON.stringify({ ...stored, password: Buffer.from(`enc:${users[0].password}`).toString("base64") }));
    await expect(localAccountSession(root)).resolves.toEqual({ access_token: "access", refresh_token: "refresh" });
  });

  it("re-encrypts the stored password when the keychain rotated its key", async () => {
    const { ensureLocalAccount, localAccountSession } = await import("../../desktop/src/local-account");
    await ensureLocalAccount(root);
    const file = path.join(dirs.userData, "local-account.json");
    Object.assign(keychain, { rotated: true, prefix: "v2:" });
    await expect(localAccountSession(root)).resolves.not.toBeNull();
    const stored = JSON.parse(readFileSync(file, "utf8"));
    expect(Buffer.from(stored.password, "base64").toString()).toBe(`v2:${users[0].password}`);
  });

  it("gives the owner the password they chose and keeps signing in with it (MIN-857)", async () => {
    const { ensureLocalAccount, localAccountSession, setLocalAccountPassword } = await import("../../desktop/src/local-account");
    await expect(setLocalAccountPassword(root, "Chosen-pass-1")).resolves.toBe(false);
    await ensureLocalAccount(root);
    await expect(setLocalAccountPassword(path.join(root, "elsewhere"), "Chosen-pass-1")).resolves.toBe(false);
    await expect(setLocalAccountPassword(root, "Chosen-pass-1")).resolves.toBe(true);
    expect(users[0].password).toBe("Chosen-pass-1");
    expect(calls.at(-1)).toBe("PUT /auth/v1/admin/users/u1 service");
    const stored = JSON.parse(readFileSync(path.join(dirs.userData, "local-account.json"), "utf8"));
    expect(Buffer.from(stored.password, "base64").toString()).toBe("enc:Chosen-pass-1");
    await expect(localAccountSession(root)).resolves.toEqual({ access_token: "access", refresh_token: "refresh" });
  });

  describe("two-factor authentication turned on earlier (MIN-1164)", () => {
    const withMarker = (marker: string | null) => {
      const file = path.join(root, ".env.local");
      const env = readFileSync(file, "utf8").replace(/^MINDDY_LOCAL_OWNER_ADMIN=.*\n/m, "");
      writeFileSync(file, marker === null ? env : `${env}MINDDY_LOCAL_OWNER_ADMIN=${marker}\n`);
    };
    const enroll = () => Object.assign(users[0], {
      app_metadata: { provider: "email", mfa_enabled: true },
      factors: ["factor-1"],
    });

    it("turns it off before handing the session over, on the instance that waives it", async () => {
      withMarker("1");
      const { ensureLocalAccount, localAccountSession } = await import("../../desktop/src/local-account");
      await ensureLocalAccount(root);
      enroll();
      await expect(localAccountSession(root)).resolves.toEqual({ access_token: "access", refresh_token: "refresh" });
      expect(users[0].app_metadata).toEqual({ provider: "email", mfa_enabled: false });
      expect(users[0].factors).toEqual([]);
      expect(calls).toContain("DELETE /rest/v1/mfa_recovery_codes?user_id=eq.u1 service");
      expect(calls.at(-1)).toBe("POST /auth/v1/token?grant_type=password anon");
    });

    it("leaves it on where the instance does not waive it", async () => {
      withMarker("0");
      const { ensureLocalAccount, localAccountSession } = await import("../../desktop/src/local-account");
      await ensureLocalAccount(root);
      enroll();
      await expect(localAccountSession(root)).resolves.toEqual({ access_token: "access-with-2fa", refresh_token: "refresh" });
      expect(users[0].app_metadata).toEqual({ provider: "email", mfa_enabled: true });
      expect(users[0].factors).toEqual(["factor-1"]);
      expect(calls.some((call) => call.startsWith("PUT ") || call.startsWith("DELETE "))).toBe(false);
    });
  });

  it("refuses to create or sign in the account without a keychain", async () => {
    const { ensureLocalAccount, localAccountSession } = await import("../../desktop/src/local-account");
    await ensureLocalAccount(root);
    keychain.available = false;
    await expect(ensureLocalAccount(root)).rejects.toThrow("The system keychain is unavailable.");
    await expect(localAccountSession(root)).resolves.toBeNull();
  });
});
