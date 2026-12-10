import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

/**
 * MIN-1106: the board's team comments and page updates had no rate limit,
 * unlike their sibling routes. A burst is refused before any work starts.
 */

const getProjectFeedbackPost = vi.fn(async () => null);
const updatePage = vi.fn(async () => ({ ok: true, page: {} }));

vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
  getLocale: async () => "en",
}));
vi.mock("@/lib/server/feedback/team-guard", () => ({
  requireProjectMember: async () => ({ ok: true, userId: "77777777-7777-4777-8777-777777777777" }),
  requireFeedbackMember: vi.fn(),
  getProjectFeedbackPost,
}));
vi.mock("@/lib/server/add-comment", () => ({ addCommentToFeedbackPost: vi.fn() }));
vi.mock("@/lib/server/feedback/post-reads", () => ({ readFeedbackComments: vi.fn() }));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: vi.fn() }));
vi.mock("@/lib/server/assistant/comment-agent", () => ({
  mentionsNumo: () => false,
  replyTargetsNumoFeedback: () => false,
  runFeedbackCommentMention: vi.fn(),
}));
vi.mock("@/lib/server/ai-consent", () => ({ aiBlockedForAppRequest: () => false }));
vi.mock("@/lib/server/share-guests", () => ({ nameLastGuestWriters: vi.fn() }));
vi.mock("@/lib/server/page-actor", () => ({
  pageForActor: (_actor: unknown, page: unknown) => page,
  resolvePageActor: async () => ({
    ok: true,
    actor: { kind: "member", id: "88888888-8888-4888-8888-888888888888", rateKey: "88888888-8888-4888-8888-888888888888" },
  }),
}));
vi.mock("@/lib/server/pages", () => ({
  discardPage: vi.fn(), getPage: vi.fn(), trashPage: vi.fn(), updatePage,
}));

const comments = await import("@/app/api/projects/[id]/feedback/[postId]/comments/route");
const page = await import("@/app/api/projects/[id]/pages/[pageId]/route");

const post = (url: string, method = "POST") =>
  new NextRequest(url, { method, body: JSON.stringify({ body: "Hi" }) });

describe("write route rate limits", () => {
  it("refuses a burst of board team comments", async () => {
    const context = { params: Promise.resolve({ id: "p1", postId: "f1" }) };
    let last = 0;
    for (let i = 0; i < 61; i += 1) {
      last = (await comments.POST(post("http://app.test/c"), context)).status;
    }
    expect(last).toBe(429);
    expect(getProjectFeedbackPost).toHaveBeenCalledTimes(60);
  });

  it("refuses a burst of page updates", async () => {
    const context = { params: Promise.resolve({ id: "p1", pageId: "g1" }) };
    let last = 0;
    for (let i = 0; i < 121; i += 1) {
      last = (await page.PATCH(post("http://app.test/p", "PATCH"), context)).status;
    }
    expect(last).toBe(429);
    expect(updatePage).toHaveBeenCalledTimes(120);
  });
});
