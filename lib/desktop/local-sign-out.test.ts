// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchLocalSignOutAvatar, readLocalSignOut, rememberLocalSignOut } from "./local-sign-out";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  window.sessionStorage.clear();
});

describe("the avatar kept for the local signed-out screen (MIN-1163)", () => {
  it("goes without the avatar when it cannot be read", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 401 })));
    await expect(fetchLocalSignOutAvatar()).resolves.toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
    await expect(fetchLocalSignOutAvatar()).resolves.toBeNull();
  });

  it("stops waiting for a server that does not answer", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn((_url: string, init?: RequestInit) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
    })));
    const avatar = fetchLocalSignOutAvatar();
    await vi.advanceTimersByTimeAsync(2_000);
    await expect(avatar).resolves.toBeNull();
  });

  it("keeps no avatar that is not a short string", () => {
    rememberLocalSignOut({ name: "Ada", avatar: "x".repeat(301) });
    expect(readLocalSignOut()).toEqual({ name: "Ada", avatar: null });
    window.sessionStorage.setItem("minddy.desktop.local-signed-out", JSON.stringify({ name: "Ada", avatar: 42 }));
    expect(readLocalSignOut()).toEqual({ name: "Ada", avatar: null });
  });
});
