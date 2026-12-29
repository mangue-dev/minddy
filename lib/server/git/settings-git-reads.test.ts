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
}));
const never = () => new Promise<never>(() => {});

vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUser: async () => ({ ok: true, user: { id: "user-1" } }),
}));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));
vi.mock("@/lib/server/project-access", () => ({
  getProjectAccess: async () => ({ isOwner: h.isOwner }),
}));
vi.mock("@/lib/server/git/repo-links", () => ({
  getProjectLink: async () => ({ id: "link-1", provider: "github", issue_sync_enabled: true }),
  listCandidateRepos: vi.fn(),
  unlinkProject: vi.fn(),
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
  getIssueSyncLink: async () => ({ installationId: 42 }),
}));
vi.mock("@/lib/server/git/github-app", async (original) => ({
  ...(await original<typeof import("@/lib/server/git/github-app")>()),
  getIssuesPermission: h.issuesPermission,
  installationReceivesPush: h.receivesPush,
}));
vi.mock("@/lib/server/git/account-refresh", () => ({ refreshForgeAccountNames: h.refreshNames }));

import { GET as getGitLink } from "@/app/api/projects/[id]/git-link/route";
import { GET as getConnections, POST as postConnections } from "@/app/api/account/git-connections/route";
import { GET as getIdentities } from "@/app/api/account/git-identities/route";

const gitLink = (query = "") => getGitLink(
  new NextRequest(`https://minddy.test/api/projects/p1/git-link${query}`),
  { params: Promise.resolve({ id: "p1" }) },
);

beforeEach(() => {
  h.isOwner = true;
  for (const forge of [h.issuesPermission, h.receivesPush, h.refreshNames]) forge.mockReset().mockImplementation(never);
});

describe("project Git settings", () => {
  it("returns the link while GitHub stays silent", async () => {
    const body = await (await gitLink()).json();
    expect(body).toMatchObject({ link: { id: "link-1" }, isOwner: true });
    expect(h.issuesPermission).not.toHaveBeenCalled();
    expect(h.receivesPush).not.toHaveBeenCalled();
  });

  it("reports the missing permissions in their own read", async () => {
    h.issuesPermission.mockResolvedValue("read");
    h.receivesPush.mockResolvedValue(false);
    const url = "https://github.com/settings/installations/42/permissions/update";
    expect(await (await gitLink("?warnings=1")).json()).toEqual({ writeMissingUrl: url, pushMissingUrl: url });

    h.issuesPermission.mockResolvedValue("write");
    h.receivesPush.mockResolvedValue(true);
    expect(await (await gitLink("?warnings=1")).json()).toEqual({ writeMissingUrl: null, pushMissingUrl: null });
  });

  it("asks GitHub nothing for a member", async () => {
    h.isOwner = false;
    expect(await (await gitLink("?warnings=1")).json()).toEqual({ writeMissingUrl: null, pushMissingUrl: null });
    expect(h.issuesPermission).not.toHaveBeenCalled();
    expect(h.receivesPush).not.toHaveBeenCalled();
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
