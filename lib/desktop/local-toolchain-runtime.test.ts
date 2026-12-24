import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { LocalInstallProgress } from "./local-installer";

/**
 * `desktop/src/local-toolchain.ts` installing Docker Desktop on macOS, with
 * every command mocked (MIN-1297): a disk image that will not unmount is not
 * a failed installation, and a refused password is not one either.
 */
const mocks = vi.hoisted(() => ({ userData: "", runTool: vi.fn(), dockerInstalled: false }));
vi.mock("../../desktop/node_modules/electron", () => ({ app: { getPath: () => mocks.userData, getVersion: () => "0.60.2" } }));
vi.mock("@/lib/code-agent/engine/tools", () => ({ runTool: mocks.runTool, toolCommand: vi.fn(), toolEnvironment: vi.fn() }));
vi.mock("@/lib/code-agent/engine/host", () => ({ setCodeEngineHost: vi.fn() }));
vi.mock("node:fs", async (importOriginal) => {
  const fs = await importOriginal<typeof import("node:fs")>();
  // Docker Desktop's own place on this computer, whichever computer runs the test.
  const exists = (file: string) => (String(file) === "/Applications/Docker.app" ? mocks.dockerInstalled : fs.existsSync(file));
  return { ...fs, existsSync: exists, default: { ...fs, existsSync: exists } };
});

const ok = { ok: true, stdout: "", output: "", code: 0 };
const platform = Object.getOwnPropertyDescriptor(process, "platform")!;
const toolchain = () => path.join(mocks.userData, "toolchain");
let detaches: string[][];
let password: Record<string, unknown>;

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers({ toFake: ["setTimeout", "setInterval", "clearInterval", "clearTimeout"] });
  Object.defineProperty(process, "platform", { ...platform, value: "darwin" });
  mocks.userData = mkdtempSync(path.join(tmpdir(), "minddy-toolchain-"));
  mocks.dockerInstalled = false;
  detaches = [];
  password = ok;
  mocks.runTool.mockImplementation(async (argv: string[]) => {
    if (argv[0] === "hdiutil" && argv[1] === "attach") mkdirSync(path.join(argv[argv.indexOf("-mountpoint") + 1], "Docker.app"));
    if (argv[0] === "hdiutil" && argv[1] === "detach") {
      detaches.push(argv);
      return { ...ok, ok: false, code: 16, output: "hdiutil: couldn't unmount: Resource busy" };
    }
    if (argv[0] === "codesign") return { ...ok, output: "TeamIdentifier=9BNSXJN65R" };
    if (argv[0] === "osascript") {
      mocks.dockerInstalled = password === ok;
      return password;
    }
    if (argv[0] === "docker") return { ...ok, stdout: "28.1.1|28.1.1" };
    return ok;
  });
  vi.stubGlobal("fetch", vi.fn(async () => new Response("disk image", { headers: { "content-length": "10" } })));
});
afterEach(() => {
  vi.useRealTimers();
  Object.defineProperty(process, "platform", platform);
  rmSync(mocks.userData, { recursive: true, force: true });
});

async function install() {
  const { installToolchain } = await import("../../desktop/src/local-toolchain");
  const reports: LocalInstallProgress[] = [];
  let settled = false;
  const run = installToolchain(["docker"], new AbortController().signal, (progress) => reports.push(progress), {
    passwordPrompt: "minddy needs your password to install Docker.",
  });
  const done = run.finally(() => {
    settled = true;
  });
  done.catch(() => {});
  // The waits between two tries pass at once; the files are real.
  while (!settled) {
    await vi.advanceTimersByTimeAsync(1_000);
    await new Promise((resolve) => setImmediate(resolve));
  }
  return { done, reports };
}

describe("installing Docker Desktop on macOS", () => {
  it("succeeds although the disk image stays busy, after a retry and a forced detach", async () => {
    const { done, reports } = await install();
    await done;
    expect(detaches).toHaveLength(3);
    expect(detaches[2]).toContain("-force");
    expect(reports.filter((progress) => progress.state === "done").map((progress) => progress.step)).toEqual([
      "docker-download",
      "docker-verify",
      "docker-install",
      "docker-start",
    ]);
    const script = mocks.runTool.mock.calls.find(([argv]) => argv[0] === "osascript")![0][2] as string;
    expect(script).toContain('with prompt "minddy needs your password to install Docker."');
  });

  it("asks the person, and reports their refusal as one", async () => {
    password = { ok: false, stdout: "", output: "execution error: User canceled. (-128)", code: 1 };
    const { done, reports } = await install();
    await expect(done).rejects.toMatchObject({ detail: { code: "authorizationDeclined" } });
    expect(reports).toContainEqual({ step: "docker-install", state: "running", detail: { code: "systemPasswordPrompt" } });
  });

  it("clears what an earlier attempt left", async () => {
    const leftover = path.join(toolchain(), ".tmp-old");
    mkdirSync(leftover, { recursive: true });
    writeFileSync(path.join(leftover, "Docker.dmg"), "");
    const { done } = await install();
    await done;
    expect(existsSync(leftover)).toBe(false);
    expect(readdirSync(toolchain())).toEqual([]);
  });
});
