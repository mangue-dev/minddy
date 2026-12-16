import { beforeEach, describe, expect, it, vi } from "vitest";

const capture = vi.hoisted(() => vi.fn());
vi.mock("./posthog", () => ({ captureServerEvent: capture }));

const { captureCommentCreated, capturePageCreated } = await import("./product-analytics");

beforeEach(() => capture.mockClear());

describe("comment and page server events (MIN-1189)", () => {
  it("counts a comment by where it comes from, with metadata only", () => {
    captureCommentCreated({
      actorId: "user-1", mcpKeyId: "key-1", target: "issue", projectId: "project-1",
      isReply: true, mentionCount: 2, attachmentCount: 1,
    });
    expect(capture).toHaveBeenCalledWith({
      distinctId: "user-1",
      event: "comment_created_server",
      properties: {
        source: "mcp", target: "issue", is_reply: true, mention_count: 2, attachment_count: 1,
        project_id: "project-1",
      },
      groups: { project: "project-1" },
    });
  });

  it("tells Numo's pages from the app's", () => {
    capturePageCreated({ actorId: "user-1", viaAssistant: true, projectId: "p", isDatabase: false, isSubpage: true });
    capturePageCreated({ actorId: "user-1", projectId: "p", isDatabase: true, isSubpage: false });
    expect(capture.mock.calls.map(([event]) => event.properties.source)).toEqual(["numo", "web"]);
    expect(capture.mock.calls[1][0].properties).toMatchObject({ is_database: true, is_subpage: false });
  });
});
