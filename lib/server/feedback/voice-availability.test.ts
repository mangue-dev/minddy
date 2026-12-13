import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The public board's microphone follows the board OWNER's AI (MIN-851): the
 * owner pays for every take, so the visitor's own speech to text is never
 * what decides.
 */

const { hasAiMock, ownerRow } = vi.hoisted(() => ({
  hasAiMock: vi.fn<(userId: string, role?: string) => Promise<boolean>>(),
  ownerRow: { value: { owner_id: "owner-1" } as { owner_id?: string } | null },
}));

vi.mock("@/lib/server/ai-availability", () => ({ hasAi: hasAiMock }));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: () => {
      const query: Record<string, unknown> = {};
      query.select = () => query;
      query.eq = () => query;
      query.maybeSingle = async () => ({ data: ownerRow.value, error: null });
      return query;
    },
  }),
}));

import { boardOwnerCanDictate } from "./voice";

describe("boardOwnerCanDictate (MIN-851)", () => {
  beforeEach(() => {
    ownerRow.value = { owner_id: "owner-1" };
    hasAiMock.mockReset().mockResolvedValue(true);
  });

  it("offers dictation when the owner has speech to text and the LLM for the cleanup", async () => {
    await expect(boardOwnerCanDictate("project-1")).resolves.toBe(true);
    expect(hasAiMock).toHaveBeenCalledWith("owner-1", "transcription");
    expect(hasAiMock).toHaveBeenCalledWith("owner-1", "llm");
  });

  it("withholds it when the owner cannot transcribe", async () => {
    hasAiMock.mockImplementation(async (_userId, role) => role !== "transcription");
    await expect(boardOwnerCanDictate("project-1")).resolves.toBe(false);
  });

  it("withholds it when the project has no readable owner", async () => {
    ownerRow.value = null;
    await expect(boardOwnerCanDictate("project-1")).resolves.toBe(false);
    expect(hasAiMock).not.toHaveBeenCalled();
  });
});
