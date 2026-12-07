import { describe, expect, it, vi } from "vitest";
import { ForgeApiError, forgeFailureReason, logForgeFailure } from "./forge-error";

describe("forge failure reasons", () => {
  it("names throttling, forge statuses, timeouts and network faults with fixed codes", () => {
    expect(forgeFailureReason(new ForgeApiError("slow down", 429))).toBe("rate_limited");
    expect(forgeFailureReason(new ForgeApiError("secondary limit", 403, "60"))).toBe("rate_limited");
    expect(forgeFailureReason(new ForgeApiError("no access", 403))).toBe("forge_403");
    expect(forgeFailureReason(new ForgeApiError("gone", 404))).toBe("forge_404");
    expect(forgeFailureReason(new DOMException("late", "TimeoutError"))).toBe("timeout");
    expect(forgeFailureReason(new TypeError("fetch failed"))).toBe("network");
    expect(forgeFailureReason(new Error("org/private-repo: boom"))).toBe("internal");
  });

  it("logs throttling as a warning and never the error message", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      logForgeFailure("[sweep] failed", new ForgeApiError("org/private-repo", 429));
      logForgeFailure("[sweep] failed", new ForgeApiError("org/private-repo", 502));
      expect(warn).toHaveBeenCalledWith("[sweep] failed", { reason: "rate_limited" });
      expect(error).toHaveBeenCalledWith("[sweep] failed", { reason: "forge_502" });
      expect(JSON.stringify([...warn.mock.calls, ...error.mock.calls])).not.toContain("private-repo");
    } finally {
      warn.mockRestore();
      error.mockRestore();
    }
  });
});
