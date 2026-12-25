import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const generateShortTitle = vi.fn();
vi.mock("@/lib/server/short-title", () => ({
  SHORT_TITLE_MODEL_KEY: "conversation_title_model",
  generateShortTitle: (...args: unknown[]) => generateShortTitle(...args),
}));
const hasUsageBudget = vi.fn();
vi.mock("@/lib/server/usage", () => ({ hasUsageBudget: (...args: unknown[]) => hasUsageBudget(...args) }));
const updateCodeSession = vi.fn();
vi.mock("./repository", () => ({ updateCodeSession: (...args: unknown[]) => updateCodeSession(...args) }));

import { titleCodeSession, writesOwnCodeTitle } from "./title";

const row = { id: "s1", user_id: "u1", project_id: "p1", heartbeat_at: null, pull_request_id: null, without_folder: false };
const title = () => titleCodeSession({ row, userId: "u1", message: "Fix the login redirect after OAuth", locale: "fr" });

describe("titleCodeSession (MIN-1197)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hasUsageBudget.mockResolvedValue(true);
    generateShortTitle.mockResolvedValue("Redirection après connexion");
  });

  it("writes Numo's short title on the session, billed to its author as a code title", async () => {
    await title();
    expect(generateShortTitle).toHaveBeenCalledWith(expect.objectContaining({
      text: "Fix the login redirect after OAuth", kind: "code", locale: "fr",
      usage: { feature: "code_title", userId: "u1", projectId: "p1" },
    }));
    expect(updateCodeSession).toHaveBeenCalledWith(row, { title: "Redirection après connexion" });
  });

  it("keeps the first line without budget left, or when the titler gives nothing", async () => {
    hasUsageBudget.mockResolvedValueOnce(false);
    await title();
    expect(generateShortTitle).not.toHaveBeenCalled();
    generateShortTitle.mockResolvedValueOnce(null);
    await title();
    expect(updateCodeSession).not.toHaveBeenCalled();
  });

  it("never throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    updateCodeSession.mockRejectedValueOnce(new Error("down"));
    await expect(title()).resolves.toBeUndefined();
  });

  it("leaves OpenCode's conversations to the title OpenCode publishes", () => {
    expect(writesOwnCodeTitle("opencode")).toBe(true);
    expect(writesOwnCodeTitle("claude")).toBe(false);
    expect(writesOwnCodeTitle("codex")).toBe(false);
  });
});
