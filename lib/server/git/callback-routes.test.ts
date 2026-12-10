import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * MIN-324 — the three forge callbacks, exercised branch by branch.
 *
 * Two independent things must hold:
 *
 * 1. **Checking `state` against the session.** A signed `state` proves it was
 *    minted; it does not prove who presents it. Without a matching session,
 *    nothing is written: no installation upsert, no exchange of the `code`
 *    (burning it would only deprive the victim of theirs).
 * 2. **Returned cookies (MIN-293).** These routes are the first to open the
 *    session cookies, with a token that may have expired: every exit,
 *    including error redirects, must go back through `applyCookies`. Each
 *    branch is checked rather than counting the file's `return` statements.
 */

process.env.GIT_STATE_SECRET = "test-git-state-secret-long-enough-32";

const getClaims = vi.fn();

/** The refreshed cookie that the sink collected: its presence proves applyCookies. */
const REFRESHED = { name: "sb-access-token", value: "fresh", options: {} };

vi.mock("@/lib/server/api-auth", () => ({
  createSupabaseWithCookieSink: () => ({
    supabase: { auth: { getClaims } },
    collect: () => {},
    applyCookies: (response: { cookies: { set: (n: string, v: string) => void } }) => {
      response.cookies.set(REFRESHED.name, REFRESHED.value);
      return response;
    },
  }),
}));

// The setup route checks `forge_relay_installations` before storing a Cloud
// connection (an installation claimed by an instance must not become a Cloud
// connection). These tests exercise the LOCAL branch: no relay claims exist.
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: () => {
      const chain = {
        select: () => chain,
        eq: () => chain,
        limit: () => chain,
        maybeSingle: async () => ({ data: null }),
      };
      return chain;
    },
  }),
}));

const getInstallationAccount = vi.fn();
const upsertGithubConnection = vi.fn();
vi.mock("@/lib/server/git/github-app", () => ({
  getInstallationAccount: (...a: unknown[]) => getInstallationAccount(...a),
}));

const upsertGitlabConnection = vi.fn();
vi.mock("@/lib/server/git/connections", () => ({
  upsertGithubConnection: (...a: unknown[]) => upsertGithubConnection(...a),
  upsertGitlabConnection: (...a: unknown[]) => upsertGitlabConnection(...a),
}));

const exchangeGithubUserCode = vi.fn();
const getGithubUserAccount = vi.fn();
const githubUserCanAccessInstallation = vi.fn();
const isLocalGithubUserAuthConfigured = vi.fn();
vi.mock("@/lib/server/git/github-user-auth", () => ({
  exchangeGithubUserCode: (...a: unknown[]) => exchangeGithubUserCode(...a),
  getGithubUserAccount: (...a: unknown[]) => getGithubUserAccount(...a),
  githubUserCanAccessInstallation: (...a: unknown[]) => githubUserCanAccessInstallation(...a),
  isLocalGithubUserAuthConfigured: () => isLocalGithubUserAuthConfigured(),
  getGithubUserAuthorizeUrl: (opts: { redirectUri: string; state: string }) =>
    `https://github.com/login/oauth/authorize?redirect_uri=${encodeURIComponent(opts.redirectUri)}&state=${encodeURIComponent(opts.state)}`,
}));

const upsertUserIdentity = vi.fn();
const getGithubUserToken = vi.fn();
vi.mock("@/lib/server/git/user-identities", () => ({
  upsertUserIdentity: (...a: unknown[]) => upsertUserIdentity(...a),
  getGithubUserToken: (...a: unknown[]) => getGithubUserToken(...a),
}));

const exchangeGitlabCode = vi.fn();
const getGitlabUser = vi.fn();
vi.mock("@/lib/server/git/gitlab-app", () => ({
  exchangeGitlabCode: (...a: unknown[]) => exchangeGitlabCode(...a),
  getGitlabUser: (...a: unknown[]) => getGitlabUser(...a),
}));

const { signGitLinkState, verifyGitLinkState, ACCOUNT_CONNECT_PROJECT } =
  await import("./link-state");
const { GET: setupGET } = await import("@/app/api/git/github/setup/route");
const { GET: userCallbackGET } = await import(
  "@/app/api/git/github/user-callback/route"
);
const { GET: gitlabGET } = await import("@/app/api/git/gitlab/callback/route");

const { NextRequest } = await import("next/server");

const OWNER = "11111111-1111-4111-8111-111111111111";
const ATTACKER = "22222222-2222-4222-8222-222222222222";

function request(path: string, query: Record<string, string>) {
  const url = new URL(`https://minddy.app${path}`);
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  return new NextRequest(url);
}

function signedIn(userId: string | null) {
  getClaims.mockResolvedValue(
    userId ? { data: { claims: { sub: userId } } } : { data: null },
  );
}

/** The cookie invariant: true for every exit, whatever the branch. */
function expectCookiesApplied(response: { cookies: { get: (n: string) => unknown } }) {
  expect(response.cookies.get(REFRESHED.name)).toBeTruthy();
}

function location(response: Response) {
  return response.headers.get("location") ?? "";
}

beforeEach(() => {
  vi.clearAllMocks();
  getInstallationAccount.mockResolvedValue({
    login: "acme",
    type: "Organization",
    repositorySelection: "selected",
  });
  upsertGithubConnection.mockResolvedValue("conn-1");
  upsertGitlabConnection.mockResolvedValue("conn-gl");
  exchangeGithubUserCode.mockResolvedValue({ accessToken: "gho_x" });
  getGithubUserAccount.mockResolvedValue({ id: 7, login: "octo", avatarUrl: null });
  exchangeGitlabCode.mockResolvedValue({ accessToken: "gl_x" });
  getGitlabUser.mockResolvedValue({ id: 9, username: "octo" });
  getGithubUserToken.mockResolvedValue({ token: "ghu_linked", login: "octo", avatarUrl: null });
  githubUserCanAccessInstallation.mockResolvedValue(true);
  isLocalGithubUserAuthConfigured.mockReturnValue(true);
});

describe("GET /api/git/github/setup", () => {
  const state = () =>
    signGitLinkState({
      projectId: ACCOUNT_CONNECT_PROJECT,
      userId: OWNER,
      provider: "github",
      origin: "account",
    });

  it("missing session → git=error, and no installation stored", async () => {
    signedIn(null);
    const response = await setupGET(
      request("/api/git/github/setup", {
        state: state(),
        installation_id: "4242",
      }),
    );
    expect(location(response)).toContain("git=error");
    expect(upsertGithubConnection).not.toHaveBeenCalled();
    expectCookiesApplied(response);
  });

  it("session ≠ state.userId → git=error: this is installation theft", async () => {
    signedIn(ATTACKER);
    const response = await setupGET(
      request("/api/git/github/setup", {
        state: state(),
        installation_id: "4242",
      }),
    );
    expect(location(response)).toContain("git=error");
    expect(upsertGithubConnection).not.toHaveBeenCalled();
    expectCookiesApplied(response);
  });

  it("session = state.userId → happy path", async () => {
    signedIn(OWNER);
    const response = await setupGET(
      request("/api/git/github/setup", {
        state: state(),
        installation_id: "4242",
      }),
    );
    expect(location(response)).toContain("git=connected");
    expect(upsertGithubConnection).toHaveBeenCalledWith(
      expect.objectContaining({ userId: OWNER, installationId: 4242 }),
    );
    expectCookiesApplied(response);
  });

  it("missing state → git=error, cookies still returned", async () => {
    signedIn(OWNER);
    const response = await setupGET(request("/api/git/github/setup", {}));
    expect(location(response)).toContain("git=error");
    expectCookiesApplied(response);
  });

  it("missing installation_id → git=error, cookies still returned", async () => {
    signedIn(OWNER);
    const response = await setupGET(
      request("/api/git/github/setup", { state: state() }),
    );
    expect(location(response)).toContain("git=error");
    expectCookiesApplied(response);
  });

  it("downstream error → git=error without details, cookies returned", async () => {
    signedIn(OWNER);
    upsertGithubConnection.mockRejectedValue(
      new Error("GitHub installation is already linked to another account"),
    );
    const response = await setupGET(
      request("/api/git/github/setup", {
        state: state(),
        installation_id: "4242",
      }),
    );
    expect(location(response)).toContain("git=error");
    expect(location(response)).not.toContain("already linked");
    expectCookiesApplied(response);
  });
});

describe("GET /api/git/github/setup — proof of installation access (MIN-1106)", () => {
  const state = () =>
    signGitLinkState({
      projectId: ACCOUNT_CONNECT_PROJECT,
      userId: OWNER,
      provider: "github",
      origin: "account",
    });
  const setup = () => setupGET(
    request("/api/git/github/setup", { state: state(), installation_id: "4242" }),
  );

  it("binds only after the linked GitHub identity sees the installation", async () => {
    signedIn(OWNER);
    const response = await setup();
    expect(githubUserCanAccessInstallation).toHaveBeenCalledWith("ghu_linked", 4242);
    expect(location(response)).toContain("git=connected");
  });

  it("sends the user through GitHub authorization when the identity cannot see it", async () => {
    signedIn(OWNER);
    githubUserCanAccessInstallation.mockResolvedValue(false);
    const response = await setup();
    expect(upsertGithubConnection).not.toHaveBeenCalled();
    const next = new URL(location(response));
    expect(next.origin).toBe("https://github.com");
    const pending = verifyGitLinkState(next.searchParams.get("state"));
    expect(pending).toMatchObject({ userId: OWNER, installationId: 4242 });
    expectCookiesApplied(response);
  });

  it("sends the user through GitHub authorization without a linked identity", async () => {
    signedIn(OWNER);
    getGithubUserToken.mockResolvedValue(null);
    const response = await setup();
    expect(upsertGithubConnection).not.toHaveBeenCalled();
    expect(location(response)).toContain("https://github.com/login/oauth/authorize");
  });

  it("refuses when access cannot be verified at all", async () => {
    signedIn(OWNER);
    getGithubUserToken.mockResolvedValue(null);
    isLocalGithubUserAuthConfigured.mockReturnValue(false);
    const response = await setup();
    expect(location(response)).toContain("git=error");
    expect(upsertGithubConnection).not.toHaveBeenCalled();
  });
});

describe("GET /api/git/github/user-callback — pending installation (MIN-1106)", () => {
  const pending = (userId = OWNER) =>
    signGitLinkState({
      projectId: ACCOUNT_CONNECT_PROJECT,
      userId,
      provider: "github",
      origin: "account",
      installationId: 4242,
    });

  it("binds a seen installation without storing the user's token", async () => {
    signedIn(OWNER);
    const response = await userCallbackGET(
      request("/api/git/github/user-callback", { state: pending(), code: "c" }),
    );
    expect(githubUserCanAccessInstallation).toHaveBeenCalledWith("gho_x", 4242);
    expect(upsertGithubConnection).toHaveBeenCalledWith(
      expect.objectContaining({ userId: OWNER, installationId: 4242 }),
    );
    expect(upsertUserIdentity).not.toHaveBeenCalled();
    expect(location(response)).toContain("/settings?tab=git&git=connected");
    expectCookiesApplied(response);
  });

  it("refuses an installation the user's GitHub account cannot see", async () => {
    signedIn(OWNER);
    githubUserCanAccessInstallation.mockResolvedValue(false);
    const response = await userCallbackGET(
      request("/api/git/github/user-callback", { state: pending(), code: "c" }),
    );
    expect(location(response)).toContain("git=error");
    expect(upsertGithubConnection).not.toHaveBeenCalled();
  });

  it("never exchanges the code for another session", async () => {
    signedIn(ATTACKER);
    const response = await userCallbackGET(
      request("/api/git/github/user-callback", { state: pending(), code: "c" }),
    );
    expect(location(response)).toContain("git=error");
    expect(exchangeGithubUserCode).not.toHaveBeenCalled();
  });
});

describe("GET /api/git/github/user-callback", () => {
  const state = () =>
    signGitLinkState({
      projectId: ACCOUNT_CONNECT_PROJECT,
      userId: OWNER,
      provider: "github",
      origin: "settings",
    });

  it("missing session → git=error, and the code is not exchanged", async () => {
    signedIn(null);
    const response = await userCallbackGET(
      request("/api/git/github/user-callback", { state: state(), code: "c" }),
    );
    expect(location(response)).toContain("git=error");
    expect(exchangeGithubUserCode).not.toHaveBeenCalled();
    expect(upsertUserIdentity).not.toHaveBeenCalled();
    expectCookiesApplied(response);
  });

  it("session ≠ state.userId → the victim's token is never requested", async () => {
    signedIn(ATTACKER);
    const response = await userCallbackGET(
      request("/api/git/github/user-callback", { state: state(), code: "c" }),
    );
    expect(location(response)).toContain("git=error");
    expect(exchangeGithubUserCode).not.toHaveBeenCalled();
    expectCookiesApplied(response);
  });

  it("session = state.userId → happy path", async () => {
    signedIn(OWNER);
    const response = await userCallbackGET(
      request("/api/git/github/user-callback", { state: state(), code: "c" }),
    );
    expect(location(response)).toContain("git=connected");
    expect(upsertUserIdentity).toHaveBeenCalledWith(
      expect.objectContaining({ userId: OWNER }),
    );
    expectCookiesApplied(response);
  });

  it("missing state → git=error, cookies returned", async () => {
    signedIn(OWNER);
    const response = await userCallbackGET(
      request("/api/git/github/user-callback", { code: "c" }),
    );
    expect(location(response)).toContain("git=error");
    expectCookiesApplied(response);
  });

  it("missing code → git=error, cookies returned", async () => {
    signedIn(OWNER);
    const response = await userCallbackGET(
      request("/api/git/github/user-callback", { state: state() }),
    );
    expect(location(response)).toContain("git=error");
    expectCookiesApplied(response);
  });

  it("failed exchange → git=error, cookies returned", async () => {
    signedIn(OWNER);
    exchangeGithubUserCode.mockRejectedValue(new Error("bad code"));
    const response = await userCallbackGET(
      request("/api/git/github/user-callback", { state: state(), code: "c" }),
    );
    expect(location(response)).toContain("git=error");
    expectCookiesApplied(response);
  });
});

describe("GET /api/git/gitlab/callback", () => {
  const state = () =>
    signGitLinkState({
      projectId: ACCOUNT_CONNECT_PROJECT,
      userId: OWNER,
      provider: "gitlab",
      origin: "account",
    });

  it("missing session → git=error, and the code is not exchanged", async () => {
    signedIn(null);
    const response = await gitlabGET(
      request("/api/git/gitlab/callback", { state: state(), code: "c" }),
    );
    expect(location(response)).toContain("git=error");
    expect(exchangeGitlabCode).not.toHaveBeenCalled();
    expect(upsertGitlabConnection).not.toHaveBeenCalled();
    expectCookiesApplied(response);
  });

  it("session ≠ state.userId → git=error", async () => {
    signedIn(ATTACKER);
    const response = await gitlabGET(
      request("/api/git/gitlab/callback", { state: state(), code: "c" }),
    );
    expect(location(response)).toContain("git=error");
    expect(exchangeGitlabCode).not.toHaveBeenCalled();
    expectCookiesApplied(response);
  });

  it("session = state.userId → happy path", async () => {
    signedIn(OWNER);
    const response = await gitlabGET(
      request("/api/git/gitlab/callback", { state: state(), code: "c" }),
    );
    expect(location(response)).toContain("git=connected");
    expect(upsertGitlabConnection).toHaveBeenCalledWith(
      expect.objectContaining({ userId: OWNER }),
    );
    expectCookiesApplied(response);
  });

  it("missing state → git=error, cookies returned", async () => {
    signedIn(OWNER);
    const response = await gitlabGET(
      request("/api/git/gitlab/callback", { code: "c" }),
    );
    expect(location(response)).toContain("git=error");
    expectCookiesApplied(response);
  });

  it("missing code → git=error, cookies returned", async () => {
    signedIn(OWNER);
    const response = await gitlabGET(
      request("/api/git/gitlab/callback", { state: state() }),
    );
    expect(location(response)).toContain("git=error");
    expectCookiesApplied(response);
  });

  it("failed exchange → git=error, cookies returned", async () => {
    signedIn(OWNER);
    exchangeGitlabCode.mockRejectedValue(new Error("bad code"));
    const response = await gitlabGET(
      request("/api/git/gitlab/callback", { state: state(), code: "c" }),
    );
    expect(location(response)).toContain("git=error");
    expectCookiesApplied(response);
  });
});
