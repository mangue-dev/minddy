// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import type { DesktopServerChoiceBridge } from "@/lib/desktop/bridge";
import type { LocalInstallProgress } from "@/lib/desktop/local-installer";
import type { DesktopServerChoiceState, LocalRuntimeStatus } from "@/lib/desktop/server-choice";
import { DesktopServerChoice } from "./server-choice";

const state = vi.hoisted(() => ({ bridge: null as Record<string, unknown> | null }));

vi.mock("@/lib/desktop/bridge", () => ({ getDesktopBridge: () => state.bridge }));

let container: HTMLDivElement;
let root: Root;
let progress: ((update: LocalInstallProgress) => void) | null;
let runtime: ((status: LocalRuntimeStatus | null) => void) | null;

const choiceState = (overrides: Partial<DesktopServerChoiceState> = {}): DesktopServerChoiceState => ({
  origin: "https://www.minddy.app",
  cloudOrigin: "https://www.minddy.app",
  isCustomServer: false,
  installRunning: false,
  localInstance: false,
  release: "0.51.0",
  runtime: null,
  accountName: null,
  ...overrides,
});

function serverChoice(overrides: Partial<DesktopServerChoiceBridge> = {}): DesktopServerChoiceBridge {
  return {
    state: vi.fn().mockResolvedValue(choiceState()),
    useCloud: vi.fn().mockResolvedValue(undefined),
    connect: vi.fn().mockResolvedValue({ error: { code: "serverInvalid" } }),
    useExistingInstallation: vi.fn().mockResolvedValue({}),
    useLocal: vi.fn().mockResolvedValue({}),
    uninstall: vi.fn().mockResolvedValue({}),
    prerequisites: vi.fn().mockResolvedValue([
      { id: "supabase", state: "outdated", version: "2.90.0" },
      { id: "docker", state: "stopped" },
    ]),
    install: vi.fn(() => new Promise<{ error?: never }>(() => {})),
    cancelInstall: vi.fn(),
    onInstallProgress: vi.fn((handler) => {
      progress = handler;
      return () => {};
    }),
    retryRuntime: vi.fn().mockResolvedValue({}),
    answerUpdate: vi.fn(),
    fixDocker: vi.fn().mockResolvedValue({}),
    onRuntimeStatus: vi.fn((handler) => {
      runtime = handler;
      return () => {};
    }),
    openToolDownload: vi.fn(),
    openLog: vi.fn(),
    close: vi.fn(),
    ...overrides,
  };
}

async function render(view?: "choice" | "remove") {
  await act(async () => {
    root.render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <DesktopServerChoice env="production" view={view} />
      </NextIntlClientProvider>,
    );
  });
}

const click = async (label: string) => {
  const target = [...container.querySelectorAll("button")].find((button) => button.textContent?.includes(label));
  if (!target) throw new Error(`No button “${label}”`);
  await act(async () => target.click());
};

/** The ways back on screen, by label. */
const backButtons = () => [...container.querySelectorAll("button")]
  .map((button) => button.textContent ?? "")
  .filter((label) => label === messages.DesktopWelcome.back || label === messages.DesktopWelcome.backToApp);

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  progress = null;
  runtime = null;
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("DesktopServerChoice", () => {
  it("opens on self-hosting, and its way back is the app itself", async () => {
    const bridge = serverChoice();
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    expect(container.textContent).toContain(messages.DesktopWelcome.selfHostHeading);
    await click(messages.DesktopWelcome.backToApp);
    expect(bridge.close).toHaveBeenCalledOnce();
  });

  it.each([
    ["existingTitle", "existingHeading"],
    ["installTitle", "installHeading"],
    ["removeTitle", "removeTitle"],
  ] as const)("leads back to the choices from %s, and focuses each screen's heading (MIN-1433)", async (choice, heading) => {
    const bridge = serverChoice({ state: vi.fn().mockResolvedValue(choiceState({ localInstance: true })) });
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    // Opening the page takes the focus nowhere.
    expect(document.activeElement).toBe(document.body);
    await click(messages.DesktopWelcome[choice]);
    expect(document.activeElement).toBe(container.querySelector("h1"));
    expect(document.activeElement?.textContent).toBe(messages.DesktopWelcome[heading]);
    expect(backButtons()).toEqual([messages.DesktopWelcome.back]);
    await click(messages.DesktopWelcome.back);
    expect(document.activeElement?.textContent).toBe(messages.DesktopWelcome.selfHostHeading);
    expect(backButtons()).toEqual([messages.DesktopWelcome.backToApp]);
    expect(bridge.close).not.toHaveBeenCalled();
  });

  it("returns to the app from the removal its menu opened (MIN-1433)", async () => {
    const bridge = serverChoice({ state: vi.fn().mockResolvedValue(choiceState({ localInstance: true })) });
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render("remove");
    expect(backButtons()).toEqual([messages.DesktopWelcome.backToApp]);
    await click(messages.DesktopWelcome.backToApp);
    expect(bridge.close).toHaveBeenCalledOnce();
  });

  it("offers no way back during an installation, then one to its requirements (MIN-1433)", async () => {
    let answer: (value: { error?: { code: "installBusy" } }) => void = () => {};
    const bridge = serverChoice({ install: vi.fn(() => new Promise<{ error?: { code: "installBusy" } }>((resolve) => { answer = resolve; })) });
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    await click(messages.DesktopWelcome.installTitle);
    await click(messages.DesktopWelcome.install);
    expect(backButtons()).toEqual([]);
    await act(async () => answer({ error: { code: "installBusy" } }));
    expect(backButtons()).toEqual([messages.DesktopWelcome.back]);
    await click(messages.DesktopWelcome.back);
    expect(container.querySelector("h1")?.textContent).toBe(messages.DesktopWelcome.installHeading);
  });

  it("draws nothing before the main process answers (MIN-1297)", async () => {
    let answer: (value: DesktopServerChoiceState) => void = () => {};
    const bridge = serverChoice({ state: vi.fn(() => new Promise<DesktopServerChoiceState | null>((resolve) => { answer = resolve; })) });
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    expect(container.textContent).toBe("");
    await act(async () => answer(choiceState({ runtime: { phase: "starting" }, accountName: "Ada" })));
    expect(container.textContent).toContain(messages.DesktopWelcome.runtimeStartingHeading);
    expect(container.textContent).not.toContain(messages.DesktopWelcome.selfHostHeading);
  });

  it("never shows the choice of a server between the start and the instance (MIN-1297)", async () => {
    const bridge = serverChoice({ state: vi.fn().mockResolvedValue(choiceState({ runtime: { phase: "starting" }, accountName: "Ada", localInstance: true })) });
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    // Whose minddy this is, never the internal address of its account.
    expect(container.textContent).toContain("Ada");
    expect(container.textContent).toContain(messages.DesktopWelcome.localFolderTitle);
    await act(async () => runtime?.({ phase: "opening" }));
    expect(container.textContent).toContain(messages.DesktopWelcome.runtimeOpeningHeading);
    expect(container.textContent).not.toContain(messages.DesktopWelcome.selfHostHeading);
    // Leaving for Cloud stops the instance: the page stays as it is meanwhile.
    await click(messages.DesktopWelcome.useCloud);
    expect(bridge.useCloud).toHaveBeenCalledOnce();
    await act(async () => runtime?.(null));
    expect(container.textContent).not.toContain(messages.DesktopWelcome.selfHostHeading);
  });

  it("says that the instance is stopping while the app closes, with nothing to press (MIN-1297)", async () => {
    state.bridge = { serverChoice: serverChoice({ state: vi.fn().mockResolvedValue(choiceState({ runtime: { phase: "stopping" } })) }), openExternal: vi.fn() };
    await render();
    expect(container.textContent).toContain(messages.DesktopWelcome.runtimeStoppingHeading);
    expect(container.querySelectorAll("main button")).toHaveLength(0);
  });

  it.each([
    ["minddy Cloud", { isCustomServer: false }],
    ["another server", { isCustomServer: true, origin: "https://tickets.example.test" }],
    ["the instance itself", { isCustomServer: true, origin: "http://localhost:6463" }],
  ])("offers the installed instance when %s is selected (MIN-1297)", async (_name, selected) => {
    const bridge = serverChoice({ state: vi.fn().mockResolvedValue(choiceState({ localInstance: true, ...selected })) });
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    await click(messages.DesktopWelcome.openLocalTitle);
    expect(bridge.useLocal).toHaveBeenCalledOnce();
  });

  it("removes the instance from its own screen, and says why it could not (MIN-1297)", async () => {
    const bridge = serverChoice({
      state: vi.fn().mockResolvedValue(choiceState({ localInstance: true })),
      uninstall: vi.fn().mockResolvedValue({ error: { code: "uninstallFailed" } }),
    });
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render("remove");
    expect(container.textContent).toContain(messages.DesktopWelcome.removeLead);
    await click(messages.DesktopWelcome.removeAction);
    expect(bridge.uninstall).toHaveBeenCalledOnce();
    expect(container.querySelector('[role="alert"]')?.textContent).toBe(messages.DesktopWelcome.uninstallFailed);
  });

  it("offers the way back to the instance the app installed, and to Cloud (MIN-1163)", async () => {
    const bridge = serverChoice({
      state: vi.fn().mockResolvedValue(choiceState({ localInstance: true, isCustomServer: true, origin: "https://tickets.example.test" })),
    });
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    await click(messages.DesktopWelcome.openLocalTitle);
    expect(bridge.useLocal).toHaveBeenCalledOnce();
    await click(messages.DesktopWelcome.cloudBody);
    expect(bridge.useCloud).toHaveBeenCalledOnce();
  });

  it("offers neither on minddy Cloud without a local instance", async () => {
    state.bridge = { serverChoice: serverChoice(), openExternal: vi.fn() };
    await render();
    expect(container.textContent).not.toContain(messages.DesktopWelcome.openLocalTitle);
    expect(container.textContent).not.toContain(messages.DesktopWelcome.cloudBody);
    expect(container.textContent).not.toContain(messages.DesktopWelcome.removeTitle);
  });

  it("groups every existing installation, local or remote, on one step", async () => {
    const bridge = serverChoice();
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    expect(container.querySelector("#server-address")).toBeNull();
    await click(messages.DesktopWelcome.existingTitle);
    expect(container.textContent).toContain(messages.DesktopWelcome.localFolderTitle);
    expect(container.querySelector("#server-address")).not.toBeNull();
    await click(messages.DesktopWelcome.localFolderTitle);
    expect(bridge.useExistingInstallation).toHaveBeenCalledOnce();
  });

  it("starts one local installation at a time and says a refusal in red", async () => {
    let answer: (value: { error?: { code: "localStartFailed" } }) => void = () => {};
    const bridge = serverChoice({
      useExistingInstallation: vi.fn(
        () => new Promise<{ error?: { code: "localStartFailed" } }>((resolve) => { answer = resolve; })
      ),
    });
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    await click(messages.DesktopWelcome.existingTitle);
    await click(messages.DesktopWelcome.localFolderTitle);
    await click(messages.DesktopWelcome.localFolderTitle);
    expect(bridge.useExistingInstallation).toHaveBeenCalledOnce();
    const notice = () => container.querySelector("#server-message")!;
    expect(notice().textContent).toBe(messages.DesktopWelcome.startingLocal);
    expect(notice().className).toContain("text-muted-foreground");

    await act(async () => answer({ error: { code: "localStartFailed" } }));
    expect(notice().textContent).toBe(messages.DesktopWelcome.localStartFailed);
    expect(notice().className).toContain("text-destructive");
  });

  it("connects to an unencrypted private address only after its warning", async () => {
    const bridge = serverChoice({ connect: vi.fn().mockResolvedValue({}) });
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    await click(messages.DesktopWelcome.existingTitle);
    const input = container.querySelector<HTMLInputElement>("#server-address")!;
    const type = async (value: string) => act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    const submit = async () => act(async () => {
      input.form!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });

    await type("http://192.168.1.50");
    await submit();
    expect(bridge.connect).not.toHaveBeenCalled();
    expect(container.querySelector("#server-help")?.textContent).toBe(messages.DesktopWelcome.serverInsecureWarning);
    await submit();
    expect(bridge.connect).toHaveBeenCalledWith("http://192.168.1.50");

    // Another address shows the warning again before connecting.
    await type("http://10.0.0.8");
    expect(container.querySelector("#server-help")?.textContent).toBe(messages.DesktopWelcome.serverHelp);
    await submit();
    expect(bridge.connect).toHaveBeenCalledOnce();

    await type("https://minddy.example.test");
    await submit();
    expect(bridge.connect).toHaveBeenLastCalledWith("https://minddy.example.test");
  });

  it("opens the server installation guide in the browser", async () => {
    const openExternal = vi.fn();
    state.bridge = { serverChoice: serverChoice(), openExternal };
    await render();
    await click(messages.DesktopWelcome.serverInstallTitle);
    expect(openExternal).toHaveBeenCalledWith("https://www.minddy.app/self-hosting/install?route=team");
  });

  it("connects to a server and shows the refusal in the page's language", async () => {
    const bridge = serverChoice();
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    await click(messages.DesktopWelcome.existingTitle);
    const input = container.querySelector<HTMLInputElement>("#server-address")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "ftp://nope");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => container.querySelector("form")!.requestSubmit());
    expect(bridge.connect).toHaveBeenCalledWith("ftp://nope");
    expect(container.textContent).toContain(messages.DesktopWelcome.serverInvalid);
  });

  it("says what the installer will install, then shows the stage under way", async () => {
    const bridge = serverChoice();
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    await click(messages.DesktopWelcome.installTitle);
    expect(container.textContent).toContain("Version 2.90.0 found, will be updated");
    expect(container.textContent).toContain(messages.DesktopWelcome.requirementWillStart);
    // Nothing to choose: the instance lives in the app's own data folder.
    expect(container.textContent).not.toContain("Choose");

    // No email: the app creates and signs in its own local account.
    expect(container.querySelector('input[type="email"]')).toBeNull();
    expect(container.textContent).toContain(messages.DesktopWelcome.accountNote);
    await click(messages.DesktopWelcome.install);
    expect(bridge.install).toHaveBeenCalledWith();
    await act(async () => {
      progress?.({ step: "docker-install", state: "done" });
      progress?.({ step: "docker-start", state: "failed", detail: { code: "dockerTimeout" } });
      progress?.({ step: "cli-download", state: "pending" });
    });
    expect([...container.querySelectorAll("[data-step]")].map((step) => step.getAttribute("data-step"))).toEqual(["docker-install", "docker-start"]);
    // The other stages keep their steps folded.
    expect(container.textContent).not.toContain(messages.DesktopWelcome.stepSupabase);
    expect(container.textContent).toContain(messages.DesktopWelcome.dockerTimeout);
    expect(container.textContent).toContain("Download minddy 0.51.0");
    await click(messages.DesktopWelcome.installManually);
    expect(bridge.openToolDownload).toHaveBeenCalledWith("docker");
  });

  it("shows sizes, waits for the person's answer, and does not call a refusal a failure (MIN-1297)", async () => {
    const bridge = serverChoice({ state: vi.fn().mockResolvedValue(choiceState({ installRunning: true })) });
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    await act(async () => {
      for (const step of ["docker-download", "docker-install"] as const) progress?.({ step, state: "pending" });
      progress?.({ step: "docker-download", state: "running", transfer: { unit: "bytes", received: 210_000_000, total: 600_000_000 } });
    });
    expect(container.textContent).toContain("210 MB of 600 MB");
    expect(container.querySelector('[role="progressbar"]')).not.toBeNull();
    await act(async () => progress?.({ step: "docker-download", state: "running", transfer: { unit: "bytes", received: 210_000_000 } }));
    // Without a total there is no share to show.
    expect(container.querySelector('[role="progressbar"]')).toBeNull();

    await act(async () => {
      progress?.({ step: "docker-download", state: "done" });
      progress?.({ step: "docker-install", state: "running", detail: { code: "systemPasswordPrompt" } });
    });
    expect(container.textContent).toContain(messages.DesktopWelcome.yourTurn);
    expect(container.textContent).toContain(messages.DesktopWelcome.promptHidden);

    await act(async () => progress?.({ step: "docker-install", state: "failed", detail: { code: "authorizationDeclined" } }));
    expect(container.textContent).toContain(messages.DesktopWelcome.authorizationDeclined);
    expect(container.textContent).toContain(messages.DesktopWelcome.installPaused);
    expect(container.textContent).not.toContain(messages.DesktopWelcome.installFailed);
    expect(container.querySelector(".text-destructive")).toBeNull();
  });

  it("proves that a silent step still runs (MIN-1297)", async () => {
    vi.useFakeTimers();
    try {
      const bridge = serverChoice({ state: vi.fn().mockResolvedValue(choiceState({ installRunning: true })) });
      state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
      await render();
      await act(async () => progress?.({ step: "database-configure", state: "running" }));
      await act(async () => vi.advanceTimersByTime(59_000));
      expect(container.textContent).toContain("0:59");
      expect(container.textContent).not.toContain(messages.DesktopWelcome.stillWorking);
      await act(async () => vi.advanceTimersByTime(6_000));
      expect(container.textContent).toContain("1:05");
      expect(container.textContent).toContain(messages.DesktopWelcome.stillWorking);
      // The clock stays out of what a screen reader announces.
      expect(container.querySelector('[role="status"].sr-only')?.textContent).not.toContain("1:05");
    } finally {
      vi.useRealTimers();
    }
  });

  it("warns about the system's windows before installing Docker, and only then (MIN-1297)", async () => {
    const prerequisites = vi.fn().mockResolvedValue([{ id: "supabase", state: "ready" }, { id: "docker", state: "missing" }]);
    state.bridge = { serverChoice: serverChoice({ prerequisites }), platform: "win32", openExternal: vi.fn() };
    await render();
    await click(messages.DesktopWelcome.installTitle);
    expect(container.textContent).toContain(messages.DesktopWelcome.promptsInstaller);
    expect(container.textContent).not.toContain(messages.DesktopWelcome.promptsPassword);
    prerequisites.mockResolvedValue([{ id: "supabase", state: "missing" }, { id: "docker", state: "ready" }]);
    await click(messages.DesktopWelcome.recheck);
    expect(container.textContent).not.toContain(messages.DesktopWelcome.promptsTitle);
  });

  it("shows a running installation again after a reload, with Cancel", async () => {
    const bridge = serverChoice({
      state: vi.fn().mockResolvedValue(choiceState({ installRunning: true })),
    });
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    expect(container.textContent).toContain(messages.DesktopWelcome.progressHeading);
    await click(messages.DesktopWelcome.cancel);
    expect(bridge.cancelInstall).toHaveBeenCalledOnce();
    await act(async () => progress?.({ step: "server-start", state: "failed", detail: { code: "localStackExposed" } }));
    expect(container.textContent).toContain(messages.DesktopWelcome.localStackExposed);
    expect(container.textContent).toContain(messages.DesktopWelcome.retry);
    await click(messages.DesktopWelcome.viewLog);
    expect(bridge.openLog).toHaveBeenCalledOnce();
  });

  it("never shows a line a command printed (MIN-1162)", async () => {
    const bridge = serverChoice({
      state: vi.fn().mockResolvedValue(choiceState({ installRunning: true })),
    });
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    await act(async () => progress?.({ step: "database-configure", state: "running", detail: { text: "→ the running local Supabase stack publishes ports" } }));
    expect(container.textContent).not.toContain("Supabase stack");
  });

  it("says why an installation was refused before any step", async () => {
    const bridge = serverChoice({ install: vi.fn().mockResolvedValue({ error: { code: "installBusy" } }) });
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    await click(messages.DesktopWelcome.installTitle);
    await click(messages.DesktopWelcome.install);
    expect(container.textContent).toContain(messages.DesktopWelcome.installBusy);
  });

  it("follows an update of the local instance step by step (MIN-1147)", async () => {
    const bridge = serverChoice({
      state: vi.fn().mockResolvedValue(choiceState({ runtime: { phase: "updating", step: "migrate", release: "0.51.0" } })),
    });
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    expect(container.textContent).toContain(messages.DesktopWelcome.runtimeUpdatingHeading);
    expect(container.textContent).toContain(messages.DesktopWelcome.updateStepBackup);
    expect(container.textContent).toContain(messages.DesktopWelcome.updateStepMigrate);
    // No way out while the data is being changed.
    expect(container.textContent).not.toContain(messages.DesktopWelcome.runtimeOtherOptions);
    await act(async () => runtime?.(null));
    expect(container.textContent).toContain(messages.DesktopWelcome.selfHostHeading);
  });

  it("asks before updating the local instance, and passes the answer on (MIN-1368)", async () => {
    const bridge = serverChoice({
      state: vi.fn().mockResolvedValue(choiceState({ runtime: { phase: "confirm-update", release: "0.51.0", installedRelease: "0.50.0" } })),
    });
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    expect(container.querySelector("h1")?.textContent).toContain("0.51.0");
    expect(container.textContent).toContain("0.50.0");
    await click(messages.DesktopWelcome.updateLater);
    await click(messages.DesktopWelcome.updateSkip);
    await act(async () => [...container.querySelectorAll("button")].at(-1)!.click());
    expect(vi.mocked(bridge.answerUpdate).mock.calls).toEqual([["later"], ["skip"], ["update"]]);
    await act(async () => runtime?.({ phase: "starting" }));
    expect(container.textContent).toContain(messages.DesktopWelcome.runtimeStartingHeading);
  });

  it("explains a failed start and runs the fix it offers", async () => {
    const bridge = serverChoice();
    state.bridge = { serverChoice: bridge, openExternal: vi.fn() };
    await render();
    await act(async () => runtime?.({ phase: "failed", detail: { code: "dockerStopped" }, fix: "start" }));
    expect(container.textContent).toContain(messages.DesktopWelcome.runtimeFailedHeading);
    expect(container.textContent).toContain(messages.DesktopWelcome.dockerStopped);
    await click(messages.DesktopWelcome.stepDockerStart);
    expect(bridge.fixDocker).toHaveBeenCalledWith("start");

    await act(async () => runtime?.({ phase: "failed", detail: { code: "healthTimeout" }, fix: "retry" }));
    await click(messages.DesktopWelcome.retry);
    expect(bridge.retryRuntime).toHaveBeenCalledOnce();

    await click(messages.DesktopWelcome.runtimeOtherOptions);
    expect(container.textContent).toContain(messages.DesktopWelcome.selfHostHeading);
  });
});
