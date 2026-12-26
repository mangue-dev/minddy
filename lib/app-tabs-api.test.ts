import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  APP_TAB_RETRY_DELAYS_MS, APP_TAB_WRITE_TIMEOUT_MS, createAppTab, moveAppTab, patchAppTab, retryAppTabWrite,
} from "./app-tabs-api";
import { createHomeTab } from "./app-tabs";

const session = vi.hoisted(() => ({ prepare: vi.fn(async () => "owner") }));
vi.mock("./client-read", () => ({ fetchClientRead: vi.fn(), prepareClientSession: session.prepare }));

const tab = createHomeTab("owner", "10000000-0000-0000-0000-000000000001");
const request = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const badGateway = () => new Response("<html>Bad Gateway</html>", { status: 502 });
const create = (signal = new AbortController().signal) =>
  retryAppTabWrite(() => createAppTab(false, tab.id, signal), signal);

beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal("fetch", request); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); request.mockReset(); session.prepare.mockClear(); });

describe("application tab writes", () => {
  it("repeats a write through a server restart and a lost network", async () => {
    request.mockResolvedValueOnce(badGateway()).mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(Response.json({ tab }));
    const result = create();
    await vi.runAllTimersAsync();
    await expect(result).resolves.toEqual(tab);
    expect(new Set(request.mock.calls.map(([, init]) => init.body)).size).toBe(1);
  });

  it("gives up after the last pause and keeps the status", async () => {
    request.mockImplementation(async () => badGateway());
    const result = expect(create()).rejects.toMatchObject({ code: "database", status: 502 });
    await vi.runAllTimersAsync();
    await result;
    expect(request).toHaveBeenCalledTimes(APP_TAB_RETRY_DELAYS_MS.length + 1);
  });

  it("does not repeat a refusal", async () => {
    request.mockResolvedValue(Response.json({ code: "last_tab" }, { status: 409 }));
    await expect(create()).rejects.toMatchObject({ code: "last_tab" });
    expect(request).toHaveBeenCalledOnce();
  });

  it("renews an expired session once", async () => {
    request.mockImplementation(async () => Response.json({ code: "sessionInvalid" }, { status: 401 }));
    await expect(create()).rejects.toMatchObject({ status: 401 });
    expect(session.prepare).toHaveBeenCalledOnce();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("abandons a connection that never answers", async () => {
    request.mockImplementationOnce(() => new Promise(() => {})).mockResolvedValueOnce(Response.json({ tab }));
    const result = create();
    await vi.advanceTimersByTimeAsync(APP_TAB_WRITE_TIMEOUT_MS + APP_TAB_RETRY_DELAYS_MS[0]);
    await expect(result).resolves.toEqual(tab);
  });

  it("stops waiting when the account session ends", async () => {
    request.mockImplementation(async () => badGateway());
    const abort = new AbortController();
    const result = expect(create(abort.signal)).rejects.toThrow("retired");
    await vi.advanceTimersByTimeAsync(0);
    abort.abort(new Error("retired"));
    await result;
    expect(request).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("recognizes its own update when the first answer was lost", async () => {
    const stored = { ...tab, href: "/all", revision: 2 };
    const conflict = () => Response.json({ code: "conflict", tab: stored }, { status: 409 });
    request.mockImplementation(async () => conflict());
    await expect(patchAppTab(tab, { href: "/all" }, undefined, true)).resolves.toEqual(stored);
    await expect(patchAppTab(tab, { href: "/inbox" }, undefined, true)).rejects.toMatchObject({ code: "conflict" });
    await expect(patchAppTab(tab, { href: "/all" })).rejects.toMatchObject({ code: "conflict" });
  });

  it("asks for the same place again when the answer to a move was lost", async () => {
    request.mockResolvedValueOnce(Response.json({ code: "conflict", tab: { ...tab, revision: 2 } }, { status: 409 }))
      .mockResolvedValueOnce(Response.json({ tabs: [tab] }));
    await expect(moveAppTab(tab, null, undefined, true)).resolves.toEqual([tab]);
    expect(JSON.parse(String(request.mock.calls[1][1].body))).toEqual({ revision: 2, beforeId: null });
  });
});
