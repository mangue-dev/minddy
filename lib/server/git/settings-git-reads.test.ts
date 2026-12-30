import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The Git settings tabs answer from the database alone (MIN-1414): a forge
 * that never replies must not hold them back. Here it never does, unless a
 * test releases it.
 */

const h = vi.hoisted(() => ({
  isOwner: true,
  issuesPermission: vi.fn(),
  receivesPush: vi.fn(),
  refreshNames: vi.fn(),
  unlink: vi.fn(async () => true),
  setSync: vi.fn(async (_params: unknown) => {}),
  importIssues: vi.fn(async (_link: unknown) => {}),
  reserve: vi.fn(async (_operation: unknown): Promise<unknown> => ({ state: "reserved", retryAfter: 0 })),
  release: vi.fn(async (_lease: unknown) => true),
  syncLink: vi.fn(async (_projectId: string, _linkId: string): Promise<unknown> => ({ installationId: 42 })),
}));
const LINK = "11111111-1111-4111-8111-111111111111";
const OTHER_LINK = "22222222-2222-4222-8222-222222222222";
const never = () => new Promise<never>(() => {});

vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUser: async () => ({ ok: true, user: { id: "user-1" } }),
}));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));
vi.mock("@/lib/server/project-access", () => ({
  getProjectAccess: async () => ({ isOwner: h.isOwner }),
}));
vi.mock("@/lib/server/git/repo-links", () => ({
  getProjectLinks: async () => [
    { id: LINK, provider: "github", external_repo_id: "1", issue_sync_enabled: true },
    { id: OTHER_LINK, provider: "gitlab", external_repo_id: "2", issue_sync_enabled: false },
  ],
  listCandidateRepos: vi.fn(),
  unlinkRepository: h.unlink,
}));
vi.mock("@/lib/server/git/connections", () => ({
  findReusableConnection: async () => null,
  getUserConnection: vi.fn(),
  listUserConnections: async () => [{ id: "connection-1" }],
}));
vi.mock("@/lib/server/git/user-identities", () => ({
  listUserIdentities: async () => [{ id: "identity-1" }],
}));
vi.mock("@/lib/server/git/issue-sync", () => ({
  getIssueSyncLink: h.syncLink, setIssueSyncEnabled: h.setSync, backfillRemoteIssues: h.importIssues,
}));
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()), after: (task: () => unknown) => task(),
}));
vi.mock("@/lib/server/provider-operation-guard", () => ({ reserveProviderOperation: h.reserve, releaseProviderOperation: h.release }));
vi.mock("@/lib/server/git/github-app", async (original) => ({
  ...(await original<typeof import("@/lib/server/git/github-app")>()),
  getIssuesPermission: h.issuesPermission,
  installationReceivesPush: h.receivesPush,
}));
vi.mock("@/lib/server/git/account-refresh", () => ({ refreshForgeAccountNames: h.refreshNames }));

import { DELETE as deleteGitLink, GET as getGitLink, POST as postGitLink } from "@/app/api/projects/[id]/git-link/route";
import { GET as getConnections, POST as postConnections } from "@/app/api/account/git-connections/route";
import { GET as getIdentities } from "@/app/api/account/git-identities/route";

const gitLink = (query = "") => getGitLink(
  new NextRequest(`https://minddy.test/api/projects/p1/git-link${query}`),
  { params: Promise.resolve({ id: "p1" }) },
);

beforeEach(() => {
  h.isOwner = true;
  h.unlink.mockClear();
  h.syncLink.mockClear();
  for (const forge of [h.issuesPermission, h.receivesPush, h.refreshNames]) forge.mockReset().mockImplementation(never);
});

describe("project Git settings", () => {
  it("returns the links while GitHub stays silent", async () => {
    const body = await (await gitLink()).json();
    expect(body).toMatchObject({ links: [{ id: LINK }, { id: OTHER_LINK }], isOwner: true });
    expect(h.issuesPermission).not.toHaveBeenCalled();
    expect(h.receivesPush).not.toHaveBeenCalled();
  });

  it("reports the missing permissions in their own read", async () => {
    h.issuesPermission.mockResolvedValue("read");
    h.receivesPush.mockResolvedValue(false);
    const url = "https://github.com/settings/installations/42/permissions/update";
    expect(await (await gitLink("?warnings=1")).json()).toEqual({ warnings: {
      [LINK]: { writeMissingUrl: url, pushMissingUrl: url },
      [OTHER_LINK]: { writeMissingUrl: null, pushMissingUrl: null },
    } });

    h.issuesPermission.mockResolvedValue("write");
    h.receivesPush.mockResolvedValue(true);
    expect((await (await gitLink("?warnings=1")).json()).warnings[LINK]).toEqual({ writeMissingUrl: null, pushMissingUrl: null });
  });

  it("asks GitHub nothing for a member", async () => {
    h.isOwner = false;
    expect(await (await gitLink("?warnings=1")).json()).toEqual({ warnings: {} });
    expect(h.issuesPermission).not.toHaveBeenCalled();
    expect(h.receivesPush).not.toHaveBeenCalled();
  });
});

describe("one repository of several (MIN-1337)", () => {
  const params = { params: Promise.resolve({ id: "p1" }) };
  const unlink = (query: string) => deleteGitLink(
    new NextRequest(`https://minddy.test/api/projects/p1/git-link${query}`, { method: "DELETE" }), params);
  const sync = (body: Record<string, unknown>) => postGitLink(
    new NextRequest("https://minddy.test/api/projects/p1/git-link", {
      method: "POST", body: JSON.stringify({ action: "issue_sync", enabled: true, ...body }),
    }), params);

  it("unlinks the one named, within the project, and nothing when none is", async () => {
    expect((await unlink("")).status).toBe(400);
    expect((await unlink("?link=not-an-id")).status).toBe(400);
    expect(h.unlink).not.toHaveBeenCalled();
    expect((await unlink(`?link=${OTHER_LINK}`)).status).toBe(200);
    expect(h.unlink).toHaveBeenCalledExactlyOnceWith("p1", OTHER_LINK);
  });

  it("leaves both to the owner", async () => {
    h.isOwner = false;
    expect((await unlink(`?link=${LINK}`)).status).toBe(403);
    expect((await sync({ link_id: LINK })).status).toBe(403);
    expect(h.unlink).not.toHaveBeenCalled();
  });

  it("turns the issue sync on for a repository of this project only", async () => {
    expect((await sync({})).status).toBe(400);
    h.syncLink.mockResolvedValueOnce(null);
    expect((await sync({ link_id: OTHER_LINK })).status).toBe(404);
    expect(h.syncLink).toHaveBeenLastCalledWith("p1", OTHER_LINK);
  });

  it("never turns the issue sync on without the import it announces", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    h.syncLink.mockResolvedValue({ linkId: LINK, provider: "github", externalRepoId: "1", installationId: 42 });
    h.issuesPermission.mockResolvedValue("write");
    h.reserve.mockResolvedValueOnce({ state: "quota_exceeded", retryAfter: 90 });
    const refused = await sync({ link_id: LINK });
    expect([refused.status, refused.headers.get("Retry-After")]).toEqual([429, "90"]);
    h.reserve.mockResolvedValueOnce({ state: "unavailable", retryAfter: 0 });
    expect((await sync({ link_id: LINK })).status).toBe(503);
    expect(h.setSync).not.toHaveBeenCalled();

    // Already running: the switch turns on, and no second import starts.
    h.reserve.mockResolvedValueOnce({ state: "deduplicated", retryAfter: 90 });
    expect((await sync({ link_id: LINK })).status).toBe(200);
    expect(h.setSync).toHaveBeenCalledOnce();
    expect(h.importIssues).not.toHaveBeenCalled();

    expect((await sync({ link_id: LINK })).status).toBe(200);
    expect(h.importIssues).toHaveBeenCalledOnce();

    // A switch that could not be saved leaves the next try free to import.
    expect(h.release).not.toHaveBeenCalled();
    h.setSync.mockRejectedValueOnce(new Error("down"));
    expect((await sync({ link_id: LINK })).status).toBe(500);
    expect(h.release).toHaveBeenCalledOnce();
    expect(h.importIssues).toHaveBeenCalledOnce();
  });
});

describe("account Git settings", () => {
  it("lists the accounts while the forges stay silent", async () => {
    const url = "https://minddy.test/api/account/git";
    expect((await (await getConnections(new NextRequest(url))).json()).connections).toHaveLength(1);
    expect((await (await getIdentities(new NextRequest(url))).json()).identities).toHaveLength(1);
  });

  it("refreshes the names on request and says whether one changed", async () => {
    h.refreshNames.mockResolvedValue(true);
    const response = await postConnections(new NextRequest("https://minddy.test/api/account/git-connections", {
      method: "POST", body: JSON.stringify({ action: "refresh_names" }),
    }));
    expect(await response.json()).toEqual({ changed: true });
    expect(h.refreshNames).toHaveBeenCalledWith("user-1");
  });
});
