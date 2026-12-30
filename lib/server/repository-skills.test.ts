import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * A project can link several repositories (MIN-1337): one that fails must
 * neither take the skills of the others away nor lend them its branch.
 */

type State = Record<string, string> | "unavailable" | "no_token" | "unreadable";
const h = vi.hoisted(() => ({ repositories: [] as Array<[name: string, state: unknown]>, refs: [] as string[] }));

vi.mock("@/lib/server/agent/repo-access", () => ({
  listProjectRepositories: async () => h.repositories.map(([repoFullName, state]) => ({
    resolve: async () => {
      if (state === "no_token") throw new Error("no token");
      return state === "unavailable" ? null : { repoFullName, state, defaultBranch: "main", token: "t" };
    },
  })),
}));
vi.mock("@/lib/server/agent/forge", () => ({
  forgeFor: ({ state }: { state: State }) => ({
    findFilesNamed: async () => Object.keys(state),
    getFileAtRef: async ({ repoFullName, path, ref }: { repoFullName: string; path: string; ref: string }) => {
      h.refs.push(`${repoFullName}@${ref}`);
      if (state === "unreadable") throw new Error("forge down");
      return (state as Record<string, string>)[path] ?? null;
    },
  }),
}));

const { listProjectRepositorySkills, loadProjectRepositorySkills } = await import("./repository-skills");

const PATH = ".agents/skills/release/SKILL.md";
const release = (body: string) => ({ [PATH]: `---\nname: release\ndescription: Release\n---\n${body}` });
const load = async (ref?: string) => (await loadProjectRepositorySkills("project", [PATH], ref))?.[0].content ?? null;

beforeEach(() => {
  h.refs = [];
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("skills of several repositories", () => {
  it("reads a skill past a repository that fails, and reports the failure when none has it", async () => {
    h.repositories = [["acme/web", "unreadable"], ["acme/api", release("From the API.")]];
    expect(await load()).toBe("From the API.");
    h.repositories = [["acme/web", "unreadable"], ["acme/api", {}]];
    await expect(load()).rejects.toThrow("forge down");
    h.repositories = [["acme/web", {}], ["acme/api", {}]];
    expect(await load()).toBeNull();
  });

  it("reads the requested branch in the first linked repository only, even while it is unavailable", async () => {
    h.repositories = [["acme/web", {}], ["acme/api", release("Ship.")]];
    await load("feature");
    expect(h.refs).toEqual(["acme/web@feature", "acme/api@main"]);
    h.refs = [];
    h.repositories = [["acme/web", "unavailable"], ["acme/api", release("Ship.")]];
    expect(await load("feature")).toBe("Ship.");
    expect(h.refs).toEqual(["acme/api@main"]);
  });

  it("says that no repository could be reached rather than showing no skill", async () => {
    h.repositories = [["acme/web", "no_token"], ["acme/api", release("Ship.")]];
    expect(await listProjectRepositorySkills("project")).toHaveLength(1);
    h.repositories = [["acme/web", "no_token"], ["acme/api", "unavailable"]];
    await expect(listProjectRepositorySkills("project")).rejects.toThrow("no token");
  });
});
