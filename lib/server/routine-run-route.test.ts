import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  hasAi: vi.fn(),
  start: vi.fn(),
}));
vi.mock("next/server", async (original) => ({
  ...await original<typeof import("next/server")>(),
  after: vi.fn(),
}));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));
vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUser: async () => ({ ok: true, user: { id: "owner" }, supabase: {} }),
}));
vi.mock("@/lib/server/ai-consent", () => ({ aiConsentRefusal: async () => null }));
vi.mock("@/lib/server/ai-availability", () => ({ hasAi: h.hasAi }));
vi.mock("@/lib/server/routines", () => ({
  getRoutineForUser: async () => ({ isOwner: true, routine: { id: "routine", owner_id: "owner" } }),
  stampRoutineLaunched: vi.fn(),
}));
vi.mock("@/lib/server/routine-occurrences", () => ({ startRoutineOccurrence: h.start }));
vi.mock("@/lib/server/numo/start-intent", () => ({ numoIntentErrorResponse: vi.fn() }));
vi.mock("@/lib/server/numo/turns", () => ({ executeNumoTurn: vi.fn() }));

import { POST } from "@/app/api/routines/[id]/run/route";

const run = () => POST({} as never, { params: Promise.resolve({ id: "routine" }) });

beforeEach(() => {
  h.hasAi.mockReset();
  h.start.mockReset().mockResolvedValue({ turn: { id: "turn" }, occurrence: { id: "occurrence" } });
});

describe("POST /api/routines/[id]/run (MIN-1151)", () => {
  it("refuses in words when the owner has no AI, before starting anything", async () => {
    h.hasAi.mockResolvedValue(false);
    const response = await run();
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "unavailableNoAi", code: "noAi" });
    expect(h.start).not.toHaveBeenCalled();
  });

  it("starts the occurrence when the owner has AI", async () => {
    h.hasAi.mockResolvedValue(true);
    const response = await run();
    expect(response.ok).toBe(true);
    expect(h.start).toHaveBeenCalledOnce();
  });
});
