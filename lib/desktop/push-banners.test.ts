import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createPushBanners, type DeliveredBanner } from "../../desktop/src/push-banners";

const CLOUD = "https://www.minddy.app";
const PUSH = { title: "Alex", body: "Commented on MIN-42", url: "/projects/p?issue=MIN-42" };

interface SystemBanner { id: string; title: string; body: string }

/**
 * Notification Center as Electron exposes it: every history call returns new
 * objects, and a click reaches one open object with the banner's id.
 */
function setup() {
  let origin = CLOUD;
  const center: SystemBanner[] = [];
  const open: { id: string; click: () => void }[] = [];
  const revealTarget = vi.fn<(target: string | null) => void>();
  const delivered = vi.fn(async (): Promise<DeliveredBanner[]> => center.map((banner) => {
    let listener: (() => void) | null = null;
    const entry = { id: banner.id, click: () => listener?.() };
    open.push(entry);
    return {
      ...banner,
      on: (_event, next) => { listener = next; },
      close: () => { if (open.includes(entry)) open.splice(open.indexOf(entry), 1); },
    };
  }));
  return {
    center, open, revealTarget, delivered,
    received: createPushBanners({ delivered, origin: () => origin, revealTarget }),
    selectServer: (next: string) => { origin = next; },
    click(id: string) {
      const index = open.findIndex((entry) => entry.id === id);
      if (index >= 0) open.splice(index, 1)[0].click();
    },
  };
}

describe("createPushBanners", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("opens the push's route when the banner shown by macOS is clicked", async () => {
    const shell = setup();
    shell.center.push({ id: "issue-42", ...PUSH });
    await shell.received(PUSH);
    shell.click("issue-42");
    expect(shell.revealTarget.mock.calls).toEqual([[PUSH.url]]);
  });

  it("waits for a banner that is listed after the push", async () => {
    const shell = setup();
    const done = shell.received(PUSH);
    await vi.advanceTimersByTimeAsync(100);
    shell.center.push({ id: "issue-42", ...PUSH });
    await vi.runAllTimersAsync();
    await done;
    shell.click("issue-42");
    expect(shell.revealTarget).toHaveBeenCalledWith(PUSH.url);
  });

  it("keeps no object of the app's other banners, which would take their clicks", async () => {
    const shell = setup();
    shell.center.push({ id: "code:session:1", title: "Session", body: "Finished" }, { id: "issue-42", ...PUSH });
    await shell.received(PUSH);
    expect(shell.open.map(({ id }) => id)).toEqual(["issue-42"]);
  });

  it("follows a banner replaced under the same id", async () => {
    const shell = setup();
    shell.center.push({ id: "issue-42", ...PUSH });
    await shell.received(PUSH);
    const next = { title: "Sam", body: "Assigned MIN-42", url: "/projects/p?issue=MIN-42#latest" };
    shell.center[0] = { id: "issue-42", title: next.title, body: next.body };
    await shell.received(next);
    expect(shell.open).toHaveLength(1);
    shell.click("issue-42");
    expect(shell.revealTarget.mock.calls).toEqual([[next.url]]);
  });

  it("releases the banners that left Notification Center", async () => {
    const shell = setup();
    shell.center.push({ id: "issue-42", ...PUSH });
    await shell.received(PUSH);
    shell.center.splice(0, 1, { id: "issue-43", title: "Sam", body: "Assigned MIN-43" });
    await shell.received({ title: "Sam", body: "Assigned MIN-43", url: null });
    expect(shell.open.map(({ id }) => id)).toEqual(["issue-43"]);
  });

  it("only shows the window for a push of the previous server", async () => {
    const shell = setup();
    shell.center.push({ id: "issue-42", ...PUSH });
    await shell.received(PUSH);
    shell.selectServer("https://minddy.example.com");
    shell.click("issue-42");
    expect(shell.revealTarget.mock.calls).toEqual([[null]]);
  });

  it("does not reject when the history cannot be read", async () => {
    const shell = setup();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    shell.delivered.mockRejectedValueOnce(new Error("unavailable"));
    await expect(shell.received(PUSH)).resolves.toBeUndefined();
    log.mockRestore();
  });
});
