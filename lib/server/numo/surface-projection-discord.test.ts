import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * What a finished Numo turn sends to the Discord channel it was asked in
 * (MIN-948), and what it withholds once the asker lost the project.
 */

vi.mock("server-only", () => ({}));
const getProjectAccess = vi.fn();
vi.mock("@/lib/server/project-access", () => ({
  getProjectAccess: (...a: unknown[]) => getProjectAccess(...a),
}));
vi.mock("@/lib/server/notifications", () => ({
  insertNotifications: vi.fn(),
  projectMemberIds: vi.fn(),
}));
vi.mock("@/lib/server/assistant/comment-live", () => ({ commentDisplay: vi.fn() }));
vi.mock("@/lib/server/agent/pr-scope", () => ({ resolvePrScope: vi.fn() }));
vi.mock("./surface-conversations", () => ({
  decodeNumoSurfaceEvent: async (row: unknown) => row,
}));
const postDiscordNumoReply = vi.fn();
const postDiscordNumoFailure = vi.fn();
vi.mock("@/lib/server/discord/numo-reply", () => ({
  postDiscordNumoReply: (...a: unknown[]) => postDiscordNumoReply(...a),
  postDiscordNumoFailure: (...a: unknown[]) => postDiscordNumoFailure(...a),
  discordTypingEmitter: () => undefined,
}));

const { projectNumoSurfaceTurn } = await import("./surface-projection");
type Turn = Parameters<typeof projectNumoSurfaceTurn>[1];

const destination = {
  kind: "discord" as const,
  channelId: "333333333333333333",
  messageId: "555555555555555555",
  locale: "en",
};
const stored = {
  id: "event-1",
  actor_id: "user-1",
  turn_id: "turn-1",
  response_id: null,
  projection_status: "pending",
  destination,
  thread: { surface: "discord_message", project_id: "project-a" },
};

/** Every query of the projection resolves to the one stored event. */
function serviceWith(updates: unknown[]): SupabaseClient {
  const builder: Record<string, unknown> = {};
  const chain = () => builder;
  for (const method of ["select", "eq", "in", "is", "order", "limit"]) builder[method] = chain;
  builder.update = (values: unknown) => {
    updates.push(values);
    return builder;
  };
  builder.maybeSingle = async () => ({ data: stored, error: null });
  builder.then = (resolve: (value: { data: null; error: null }) => unknown) =>
    resolve({ data: null, error: null });
  return { from: () => builder } as unknown as SupabaseClient;
}
const turn = (status: string, outcome: string | null) =>
  ({ id: "turn-1", user_id: "user-1", status, outcome }) as unknown as Turn;

let updates: Array<Record<string, unknown>>;
beforeEach(() => {
  vi.clearAllMocks();
  updates = [];
  getProjectAccess.mockResolvedValue({ isMember: true });
});

describe("Discord projection of a Numo turn", () => {
  it("posts the final answer to the channel as the asking account reads it", async () => {
    await projectNumoSurfaceTurn(serviceWith(updates), turn("completed", "Closed MIN-42."));
    expect(postDiscordNumoReply).toHaveBeenCalledWith({
      actorId: "user-1",
      destination,
      markdown: "Closed MIN-42.",
    });
    expect(updates.at(-1)).toMatchObject({ projection_status: "projected" });
  });

  it("posts nothing of the answer once the asker lost access to the project", async () => {
    getProjectAccess.mockResolvedValue(null);
    await projectNumoSurfaceTurn(serviceWith(updates), turn("completed", "Closed MIN-42."));
    expect(postDiscordNumoReply).not.toHaveBeenCalled();
    expect(postDiscordNumoFailure).toHaveBeenCalledWith(destination);
    expect(updates.at(-1)).toMatchObject({ projection_status: "failed" });
  });

  it("tells the channel when the turn failed", async () => {
    await projectNumoSurfaceTurn(serviceWith(updates), turn("failed", null));
    expect(postDiscordNumoReply).not.toHaveBeenCalled();
    expect(postDiscordNumoFailure).toHaveBeenCalledWith(destination);
  });

  it("marks the projection failed when Discord refuses the answer", async () => {
    postDiscordNumoReply.mockRejectedValue(new Error("discord reply failed"));
    await projectNumoSurfaceTurn(serviceWith(updates), turn("completed", "Done."));
    expect(updates.at(-1)).toMatchObject({ projection_status: "failed" });
  });
});
