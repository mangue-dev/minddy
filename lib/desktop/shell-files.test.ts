import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const REPO = path.resolve(__dirname, "../..");

/**
 * Every file of the Electron shell, with the `lib/desktop/` modules that hold
 * its decisions. Vitest never collects `desktop/src/`, so a shell file is only
 * tested through those modules: declaring a new file here is the moment to
 * say which ones they are.
 */
const SHELL_FILES: Record<string, string> = {
  "main.ts":
    "creates the window and gives the handler modules what they use; channels and sender policies live in " +
    "@/lib/desktop/ipc-contract",
  "navigation-handlers.ts":
    "answers external links, agent app links, the held sign-in link and the server picker; admission lives in " +
    "@/lib/desktop/nav-guard and @/lib/desktop/auth-link-delivery, with regressions in @/lib/desktop/main-handlers-ipc.test",
  "local-handlers.ts":
    "answers the local instance's session and restart and local model discovery; the trust rule lives in " +
    "@/lib/desktop/local-account, with regressions in @/lib/desktop/main-handlers-ipc.test",
  "update-handlers.ts":
    "answers update checks, installs, postponements and status replays; regressions live in @/lib/desktop/main-handlers-ipc.test",
  "notification-handlers.ts":
    "answers banners, the badge, native push and the Linux background session; gating lives in " +
    "@/lib/desktop/notification-capabilities, with regressions in @/lib/desktop/main-handlers-ipc.test",
  "window-handlers.ts":
    "answers window chrome, material, buttons, focus and storage flush; decisions live in @/lib/desktop/window-frame " +
    "and @/lib/desktop/window-material, with regressions in @/lib/desktop/main-handlers-ipc.test",
  "code-handlers.ts":
    "answers the code agent channels; parsing lives in @/lib/desktop/ipc-contract, with regressions in " +
    "@/lib/desktop/main-handlers-ipc.test; its code-agent/ folder runs the CLIs: detection, sign-in commands and " +
    "IPC inputs are decided in lib/code-agent/cli-detection and lib/code-agent/desktop, sessions are tested in " +
    "lib/code-agent/session-manager.test and worktrees, against real git, in lib/code-agent/worktree.test",
  "preload.ts": "builds the bridge of @/lib/desktop/bridge from @/lib/desktop/ipc-renderer and @/lib/desktop/launch-state",
  "menu.ts": "composes the native menu from Electron APIs",
  "open-external.ts":
    "contains native browser-launch failures; URL admission lives in @/lib/desktop/nav-guard, with rejected-launch " +
    "regressions in @/lib/desktop/open-external.test",
  "microphone-access.ts":
    "settles macOS permission requests and Settings failures; admission lives in @/lib/desktop/media-guard, with " +
    "native callback regressions in @/lib/desktop/microphone-access.test",
  "updater.ts":
    "wires electron-updater; decisions live in @/lib/desktop/update-status, @/lib/desktop/update-prompt and " +
    "@/lib/desktop/update-platform",
  "update-choice-store.ts":
    "reads and writes the update a person put off; the rules live in @/lib/desktop/update-choice, with regressions in " +
    "@/lib/desktop/updater.test",
  "updater-module.ts": "loads electron-updater on first use; load timing regressions live in @/lib/desktop/updater.test",
  "hide-window.ts": "wires the steps of @/lib/desktop/hide-window",
  "edit-context-menu.ts": "pops up the native edit menu; which items show lives in @/lib/desktop/edit-context-menu",
  "channel-store.ts": "rewrites a retired preview channel file to stable; the decision lives in @/lib/desktop/channel",
  "push-banners.ts":
    "attaches a click to the banners macOS shows for pushes; the payload is read in @/lib/desktop/native-push, with " +
    "regressions in @/lib/desktop/push-banners.test",
  "push-installation-store.ts": "reads and writes the push identity; validation lives in @/lib/desktop/push-installation",
  "server-store.ts": "reads and writes the selected server; validation lives in @/lib/desktop/server-origin",
  "window-chrome-store.ts":
    "reads and writes the last observed window frame; parsing and the startup decision live in @/lib/desktop/window-frame",
  "window-material-store.ts":
    "reads and writes the window material preference; parsing and the platform decision live in " +
    "@/lib/desktop/window-material",
  "server-choice.ts":
    "serves the bundled self-hosting page and answers its channels; the trusted document lives in " +
    "@/lib/desktop/server-choice, with regressions in @/lib/desktop/server-choice-ipc.test",
  "local-account.ts":
    "creates and signs in the local instance's owner, keeping the password in safeStorage; parsing and the trust " +
    "rule live in @/lib/desktop/local-account",
  "local-toolchain.ts":
    "downloads, verifies and runs the installers of missing tools; plans, URLs, checksums and scripts live in " +
    "@/lib/desktop/local-toolchain",
  "local-installer.ts":
    "installs the local instance in the app's data folder; probes, steps and parsing live in " +
    "@/lib/desktop/local-installer, with regressions in @/lib/desktop/local-installer-runtime.test",
  "local-instance-store.ts":
    "reads and writes the instance's files, ports and sealed keys under userData/instances; the state format, " +
    "ports and key lists live in @/lib/desktop/local-instance",
  "local-backend.ts":
    "runs the instance's containers, kit scripts, backups and restores through Docker; container arguments, " +
    "plans and failure classes live in @/lib/desktop/local-instance and @/lib/desktop/local-docker",
  "local-encryption.ts":
    "writes the instance's encryption settings, keeps the root key copy in safeStorage and drives the maintenance " +
    "passes; parsing and the catch-up loop live in @/lib/desktop/local-encryption",
  "local-runtime.ts":
    "starts, updates, watches and stops the local instance, or the launcher of a folder the person owns; update " +
    "and restart rules live in @/lib/desktop/local-instance, the folder lifecycle in " +
    "@/lib/desktop/local-runtime-lifecycle and @/lib/desktop/local-runtime-platform",
  "local-stack-secrets.ts":
    "writes the managed instance's Supabase keys, creates its loopback Docker network and stops a stack still on the " +
    "old keys; key generation and env parsing live in @/scripts/local-supabase-secrets.mjs, shared with the bootstrap",
  "shell-font.ts": "reads and caches the bundled font; path selection and encoding live in @/lib/desktop/shell-font",
  "trace.ts": "writes one log line without making a decision",
};

describe("the desktop/src shell", () => {
  it("declares exactly the files it contains", () => {
    const files = readdirSync(path.join(REPO, "desktop/src")).filter((file) => file.endsWith(".ts")).sort();
    expect(files, "declare each desktop/src file and the lib/desktop modules that decide for it").toEqual(
      Object.keys(SHELL_FILES).sort(),
    );
  });

  it("names decision modules that exist", () => {
    const missing = Object.values(SHELL_FILES)
      .flatMap((role) => [...role.matchAll(/@\/lib\/desktop\/([\w.-]+)/g)].map((match) => match[1]))
      .filter((name) => !existsSync(path.join(REPO, "lib/desktop", `${name}.ts`)));
    expect(missing).toEqual([]);
  });
});
