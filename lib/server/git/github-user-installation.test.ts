import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/server/capabilities", () => ({
  requireCapability: () => undefined,
}));
vi.mock("@/lib/server/forge-relay/client", () => ({
  isForgeRelayClientConfigured: () => false,
}));

const { getGithubUserInstallationRepository, githubUserCanAccessInstallation } = await import(
  "./github-user-auth"
);

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("getGithubUserInstallationRepository", () => {
  it("uses the user-scoped installation endpoint and returns a stable repository identity", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          repositories: [
            { id: 990, full_name: "acme/docs", permissions: { admin: false, pull: true } },
            { id: 991, full_name: "acme/app", permissions: { admin: true } },
          ],
        }),
        { status: 200 },
      ),
    );

    await expect(
      getGithubUserInstallationRepository("user-token", 4242),
    ).resolves.toEqual({ id: 991, fullName: "acme/app" });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.github.com/user/installations/4242/repositories?per_page=100&page=1",
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer user-token" }),
      }),
    );
  });

  it("refuses an inaccessible installation and an installation without repositories", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Not Found" }), { status: 404 }),
    );
    await expect(
      getGithubUserInstallationRepository("user-token", 9999),
    ).rejects.toThrow("Not Found");

    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ repositories: [] }), { status: 200 }),
    );
    await expect(
      getGithubUserInstallationRepository("user-token", 4242),
    ).resolves.toBeNull();
  });

  it("refuses a user who can only read the installation's repositories (MIN-1106)", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ repositories: [
        { id: 991, full_name: "acme/app", permissions: { admin: false, push: true, pull: true } },
        { id: 992, full_name: "acme/site" },
      ] }), { status: 200 }),
    );
    await expect(
      getGithubUserInstallationRepository("user-token", 4242),
    ).resolves.toBeNull();
  });

  it("finds an administered repository past the first page", async () => {
    const readOnly = Array.from({ length: 100 }, (_, i) =>
      ({ id: 1000 + i, full_name: `acme/r${i}`, permissions: { admin: false } }));
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ repositories: readOnly }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ repositories: [
        { id: 2001, full_name: "acme/owned", permissions: { admin: true } },
      ] }), { status: 200 }));
    await expect(getGithubUserInstallationRepository("user-token", 4242))
      .resolves.toEqual({ id: 2001, fullName: "acme/owned" });
  });
});

// MIN-1106: attaching an installation to a Cloud account asks for the same
// proof as a relay claim; a read collaborator cannot take the App's access.
describe("githubUserCanAccessInstallation", () => {
  it("refuses a user who only reads the installation's repositories", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ repositories: [
      { id: 991, full_name: "acme/app", permissions: { admin: false, pull: true } },
    ] }), { status: 200 }));
    await expect(githubUserCanAccessInstallation("user-token", 4242)).resolves.toBe(false);
  });

  it("accepts the installer, who administers the repositories", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ repositories: [
      { id: 991, full_name: "acme/app", permissions: { admin: true } },
    ] }), { status: 200 }));
    await expect(githubUserCanAccessInstallation("user-token", 4242)).resolves.toBe(true);
  });

  it("treats GitHub's refusal as no access", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 404 }));
    await expect(githubUserCanAccessInstallation("user-token", 4242)).resolves.toBe(false);
  });
});
