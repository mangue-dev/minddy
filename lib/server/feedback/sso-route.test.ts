import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { signFeedbackSsoJwt } from "@/lib/feedback/sso-jwt";

/**
 * MIN-345 — SSO landing of a board, from the point of view of what makes it
 * dangerous: a simple navigation `GET` opens a session.
 *
 * What we hold here, and that no test of `verifyFeedbackSsoJwt` cannot hold
 * alone: the token is CONSUMED. Signature verification says “this token has
 * been issued by the board”; she will never say “he hasn’t already been used”. The
 * difference is the whole attack — the URL hangs in a `Referer`, a
 * history, a proxy log, and replays.
 */

const SECRET = "board-sso-secret";
const BOARD_TOKEN = "brd_public_token";

const board = {
  id: "board-1",
  enabled: true,
  show_feedback: true,
  sso_secret: SECRET as string | null,
};

/** The lines of `feedback_sso_replays`, keyed by `board_id.token_id`. */
const consumed = new Set<string>();
let insertFails = false;

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: () => ({
      insert: async (values: Record<string, unknown>) => {
        if (insertFails) return { error: { code: "XX000", message: "down" } };
        const key = `${values.board_id}.${values.token_id}`;
        if (consumed.has(key)) {
          return { error: { code: "23505", message: "duplicate key" } };
        }
        consumed.add(key);
        return { error: null };
      },
      delete: () => ({ lt: async () => ({ error: null }) }),
    }),
  }),
}));

vi.mock("@/lib/server/feedback/boards", () => ({
  getBoardWithSsoSecretByToken: async () => ({ board, project: { id: "proj-1" } }),
}));


const sessions: Array<{ boardId: string; userId: string }> = [];

vi.mock("@/lib/server/feedback/identity", () => ({
  FEEDBACK_SESSION_COOKIE: "mdy_feedback_session",
  upsertFeedbackUser: async () => ({ id: "fbu-1" }),
  createFeedbackSession: async (params: { boardId: string; userId: string }) => {
    sessions.push(params);
    return { token: `fbs_${sessions.length}`, expiresAt: new Date(Date.now() + 1000) };
  },
  feedbackSessionCookieOptions: () => ({ path: "/" }),
}));

const { GET } = await import("@/app/f/[token]/sso/route");

function call(jwt: string, fetchMetadata: Record<string, string> = {}): Promise<Response> {
  const url = `https://www.minddy.app/f/${BOARD_TOKEN}/sso?jwt=${encodeURIComponent(jwt)}`;
  return GET(new NextRequest(url, { headers: { host: "www.minddy.app", ...fetchMetadata } }), {
    params: Promise.resolve({ token: BOARD_TOKEN }),
  }) as unknown as Promise<Response>;
}

function landedOnBoard(response: Response): boolean {
  return !(response.headers.get("location") ?? "").includes("ssoError");
}

beforeEach(() => {
  consumed.clear();
  sessions.length = 0;
  insertFails = false;
  board.enabled = true;
  board.sso_secret = SECRET;
});

describe("GET /f/<token>/sso", () => {
  it("opens a session for a valid token", async () => {
    const response = await call(signFeedbackSsoJwt({ sub: "user-1" }, SECRET));
    expect(landedOnBoard(response)).toBe(true);
    expect(sessions).toHaveLength(1);
  });

  it("sends the visitor to the public host behind a self-hosted relay", async () => {
    // Behind Caddy, a route handler's URL names the listening address (MIN-654).
    const jwt = encodeURIComponent(signFeedbackSsoJwt({ sub: "user-1" }, SECRET));
    const response = await GET(new NextRequest(`https://0.0.0.0:3000/f/${BOARD_TOKEN}/sso?jwt=${jwt}`, {
      headers: { host: "feedback.example.com", "x-forwarded-proto": "https" },
    }), { params: Promise.resolve({ token: BOARD_TOKEN }) }) as unknown as Response;
    expect(response.headers.get("location")).toBe(`https://feedback.example.com/f/${BOARD_TOKEN}`);
  });

  it("refuses the SAME token a second time", async () => {
    const jwt = signFeedbackSsoJwt({ sub: "user-1" }, SECRET);
    expect(landedOnBoard(await call(jwt))).toBe(true);

    const replay = await call(jwt);
    expect(landedOnBoard(replay)).toBe(false);
    // And above all: no second session open.
    expect(sessions).toHaveLength(1);
  });

  /**
 * The token is signed with the REAL secret of the board: this is the real case, where the
 * backend which signs is free of its `exp` — our signer has nothing to do with it.
 * Only the verifier can refuse it, and he must.
 */
  it("refuses a one-year token, however well signed", async () => {
    const now = Math.floor(Date.now() / 1000);
    const head = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString(
      "base64url"
    );
    const body = Buffer.from(
      JSON.stringify({ sub: "user-1", iat: now, exp: now + 31_536_000 })
    ).toString("base64url");
    const sig = createHmac("sha256", SECRET).update(`${head}.${body}`).digest("base64url");

    expect(landedOnBoard(await call(`${head}.${body}.${sig}`))).toBe(false);
    expect(sessions).toHaveLength(0);
  });

  it("refuses rather than lets through when the replay guard fails", async () => {
    insertFails = true;
    expect(landedOnBoard(await call(signFeedbackSsoJwt({ sub: "user-1" }, SECRET)))).toBe(
      false
    );
    expect(sessions).toHaveLength(0);
  });

  // MIN-1106: another site could load the landing as an image or a frame and
  // sign the visitor into the identity it chose.
  it("signs in only from a page the person opens", async () => {
    const navigation = { "sec-fetch-dest": "document", "sec-fetch-mode": "navigate", "sec-fetch-site": "cross-site" };
    expect(landedOnBoard(await call(signFeedbackSsoJwt({ sub: "user-1" }, SECRET), navigation))).toBe(true);
    expect(landedOnBoard(await call(signFeedbackSsoJwt({ sub: "user-2" }, SECRET),
      { "sec-fetch-dest": "image", "sec-fetch-mode": "no-cors" }))).toBe(false);
    expect(landedOnBoard(await call(signFeedbackSsoJwt({ sub: "user-3" }, SECRET),
      { "sec-fetch-dest": "iframe", "sec-fetch-mode": "navigate" }))).toBe(false);
    expect(sessions).toHaveLength(1);
  });
});
