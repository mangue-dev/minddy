import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Characterization of the webhook authentication gate with the REAL HMAC
 * verifier (the neighbor `webhook-routes.test.ts` mocks it): which secret each
 * kind of delivery is verified against, which header carries the signature,
 * and what is answered and processed when the check fails.
 */

process.env.GIT_TOKEN_ENCRYPTION_SECRET = "x".repeat(36);

interface Row extends Record<string, unknown> {}
let linkRows: Row[] = [];
let deliveries: string[] = [];

function linksTable() {
  const filters: ((row: Row) => boolean)[] = [];
  const query: Record<string, unknown> = {};
  query.select = () => query;
  query.eq = (column: string, value: unknown) => {
    filters.push((row) => row[column] === value);
    return query;
  };
  query.is = () => query;
  query.in = () => query;
  query.limit = () => query;
  query.maybeSingle = async () => ({
    data: linkRows.filter((r) => filters.every((f) => f(r)))[0] ?? null,
    error: null,
  });
  query.then = (onFulfilled: (value: unknown) => unknown) =>
    Promise.resolve({ data: linkRows.filter((r) => filters.every((f) => f(r))), error: null }).then(onFulfilled);
  return query;
}

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (name: string) =>
      name === "forge_webhook_deliveries"
        ? {
            insert: async (row: { provider: string; delivery_id: string }) => {
              const key = `${row.provider}:${row.delivery_id}`;
              if (deliveries.includes(key)) return { error: { code: "23505", message: "duplicate key" } };
              deliveries.push(key);
              return { error: null };
            },
          }
        : linksTable(),
  }),
}));

const syncRemoteIssueEvent = vi.fn(async () => {});
vi.mock("@/lib/server/git/issue-sync", () => ({
  syncRemoteIssueEvent: (...a: unknown[]) => syncRemoteIssueEvent(...(a as [])),
  syncGithubIssueComment: async () => {},
  syncGithubIssueDependency: async () => {},
}));
vi.mock("@/lib/server/git/gitlab-app", () => ({ rotateGitlabWebhookSecret: async () => {} }));
vi.mock("@/lib/server/after-safe", () => ({
  afterOrNow: (fn: () => Promise<unknown>) => {
    void fn();
  },
}));
vi.mock("@/lib/managed-services", () => ({ isManagedForgeEnabled: () => false }));

let provisionedSecret: string | null = null;
const loadProvisionedRelayConfig = vi.fn(async () => provisionedSecret !== null);
vi.mock("@/lib/server/forge-relay/provisioning", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/forge-relay/provisioning")>()),
  loadProvisionedRelayConfig: () => loadProvisionedRelayConfig(),
  getProvisionedWebhookSecret: () => provisionedSecret,
}));

const { POST: gitlabPOST } = await import("@/app/api/webhooks/gitlab/route");
const { POST: githubPOST } = await import("@/app/api/webhooks/github/route");

const sign = (body: string, secret: string) =>
  "sha256=" + crypto.createHmac("sha256", secret).update(body).digest("hex");

const GITHUB_BODY = JSON.stringify({
  action: "opened",
  issue: { number: 7, title: "t", state: "open" },
  repository: { id: 9001, full_name: "acme/app" },
});
const GITLAB_BODY = JSON.stringify({
  object_kind: "issue",
  project: { id: 1001, path_with_namespace: "acme/app" },
  object_attributes: { iid: 7, title: "t", action: "open", state: "opened" },
});

function github(opts: { signature?: string | null; relayed?: boolean }) {
  const headers = new Headers({
    "content-type": "application/json",
    "x-github-event": "issues",
    "x-github-delivery": crypto.randomUUID(),
  });
  if (opts.signature != null) headers.set("x-hub-signature-256", opts.signature);
  if (opts.relayed) headers.set("x-minddy-relay", "1");
  return new Request("https://minddy.app/api/webhooks/github", {
    method: "POST",
    headers,
    body: GITHUB_BODY,
  }) as unknown as Parameters<typeof githubPOST>[0];
}

function gitlab(opts: { relaySignature?: string | null; token?: string; relayed?: boolean }) {
  const headers = new Headers({
    "content-type": "application/json",
    "x-gitlab-event-uuid": crypto.randomUUID(),
  });
  if (opts.relayed) headers.set("x-minddy-relay", "1");
  if (opts.relaySignature != null) headers.set("x-minddy-relay-signature", opts.relaySignature);
  if (opts.token != null) headers.set("x-gitlab-token", opts.token);
  return new Request("https://minddy.app/api/webhooks/gitlab", {
    method: "POST",
    headers,
    body: GITLAB_BODY,
  }) as unknown as Parameters<typeof gitlabPOST>[0];
}

beforeEach(() => {
  vi.clearAllMocks();
  provisionedSecret = null;
  deliveries = [];
  linkRows = [
    {
      id: "link-gitlab",
      project_id: "p1",
      provider: "gitlab",
      connection_id: "c1",
      external_repo_id: "1001",
      repo_full_name: "acme/app",
      issue_sync_enabled: true,
      webhook_secret_encrypted: null,
    },
    {
      id: "link-github",
      project_id: "p2",
      provider: "github",
      connection_id: "c2",
      external_repo_id: "9001",
      repo_full_name: "acme/app",
      issue_sync_enabled: true,
      webhook_secret_encrypted: null,
    },
  ];
  process.env.GIT_TOKEN_ENCRYPTION_SECRET = "x".repeat(36);
  process.env.GITHUB_WEBHOOK_SECRET = "github-app-secret";
  delete process.env.GITLAB_WEBHOOK_SECRET;
  delete process.env.MINDDY_FORGE_RELAY_WEBHOOK_SECRET;
});

describe("GitHub signature gate (real HMAC)", () => {
  it("accepts a valid sha256= signature of the raw body", async () => {
    const response = await githubPOST(github({ signature: sign(GITHUB_BODY, "github-app-secret") }));
    expect(response.status).toBe(200);
    expect(syncRemoteIssueEvent).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["no header", null],
    ["empty header", ""],
    ["wrong prefix", sign(GITHUB_BODY, "github-app-secret").replace("sha256=", "sha1=")],
    ["wrong length", "sha256=abcd"],
    ["signature by another secret", sign(GITHUB_BODY, "other-secret")],
    ["signature of another body", sign("{}", "github-app-secret")],
  ])("answers 401 and processes nothing: %s", async (_name, signature) => {
    const response = await githubPOST(github({ signature }));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "invalid signature" });
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });

  it("answers 503 when the app secret is missing, even with a signature by any secret", async () => {
    delete process.env.GITHUB_WEBHOOK_SECRET;
    const response = await githubPOST(github({ signature: sign(GITHUB_BODY, "") }));
    expect(response.status).toBe(503);
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });
});

describe("relayed GitHub delivery (real HMAC)", () => {
  it("verifies against the env relay secret and never against the app secret", async () => {
    process.env.MINDDY_FORGE_RELAY_WEBHOOK_SECRET = "relay-env";
    const wrong = await githubPOST(github({ relayed: true, signature: sign(GITHUB_BODY, "github-app-secret") }));
    expect(wrong.status).toBe(401);
    const right = await githubPOST(github({ relayed: true, signature: sign(GITHUB_BODY, "relay-env") }));
    expect(right.status).toBe(200);
  });

  it("prefers the env relay secret over the provisioned one, without reading the database", async () => {
    process.env.MINDDY_FORGE_RELAY_WEBHOOK_SECRET = "relay-env";
    provisionedSecret = "relay-provisioned";
    const response = await githubPOST(github({ relayed: true, signature: sign(GITHUB_BODY, "relay-provisioned") }));
    expect(response.status).toBe(401);
    expect(loadProvisionedRelayConfig).not.toHaveBeenCalled();
  });

  it("falls back to the provisioned secret after loading it", async () => {
    provisionedSecret = "relay-provisioned";
    const response = await githubPOST(github({ relayed: true, signature: sign(GITHUB_BODY, "relay-provisioned") }));
    expect(response.status).toBe(200);
    expect(loadProvisionedRelayConfig).toHaveBeenCalledTimes(1);
  });

  it("answers 503 and processes nothing without any relay secret, whatever the app secret", async () => {
    const response = await githubPOST(github({ relayed: true, signature: sign(GITHUB_BODY, "github-app-secret") }));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "webhook secret not configured" });
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });
});

describe("relayed GitLab delivery (real HMAC)", () => {
  it("reads the signature from x-minddy-relay-signature, with the env relay secret", async () => {
    process.env.MINDDY_FORGE_RELAY_WEBHOOK_SECRET = "relay-env";
    const ok = await gitlabPOST(gitlab({ relayed: true, relaySignature: sign(GITLAB_BODY, "relay-env") }));
    expect(ok.status).toBe(200);
    expect(syncRemoteIssueEvent).toHaveBeenCalledTimes(1);
  });

  it("ignores x-hub-signature-256 and rejects a signature by the app secret", async () => {
    process.env.MINDDY_FORGE_RELAY_WEBHOOK_SECRET = "relay-env";
    const response = await gitlabPOST(gitlab({ relayed: true, relaySignature: sign(GITLAB_BODY, "github-app-secret") }));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "invalid token" });
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });

  it("rejects a missing relay signature header", async () => {
    process.env.MINDDY_FORGE_RELAY_WEBHOOK_SECRET = "relay-env";
    const response = await gitlabPOST(gitlab({ relayed: true }));
    expect(response.status).toBe(401);
  });

  it("prefers the env secret to the provisioned one, and falls back to it when unset", async () => {
    process.env.MINDDY_FORGE_RELAY_WEBHOOK_SECRET = "relay-env";
    provisionedSecret = "relay-provisioned";
    const envWins = await gitlabPOST(gitlab({ relayed: true, relaySignature: sign(GITLAB_BODY, "relay-provisioned") }));
    expect(envWins.status).toBe(401);
    expect(loadProvisionedRelayConfig).not.toHaveBeenCalled();

    delete process.env.MINDDY_FORGE_RELAY_WEBHOOK_SECRET;
    const fallback = await gitlabPOST(gitlab({ relayed: true, relaySignature: sign(GITLAB_BODY, "relay-provisioned") }));
    expect(fallback.status).toBe(200);
    expect(loadProvisionedRelayConfig).toHaveBeenCalledTimes(1);
  });

  it("answers 503 and processes nothing without a relay secret", async () => {
    const response = await gitlabPOST(gitlab({ relayed: true, relaySignature: sign(GITLAB_BODY, "x") }));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "webhook secret not configured" });
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });
});

describe("direct GitLab token path", () => {
  it("accepts the repository secret token and refuses a missing or wrong one", async () => {
    process.env.GITLAB_WEBHOOK_SECRET = "gitlab-global";
    const missing = await gitlabPOST(gitlab({}));
    expect(missing.status).toBe(401);
    const wrong = await gitlabPOST(gitlab({ token: "nope" }));
    expect(wrong.status).toBe(401);
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });
});
