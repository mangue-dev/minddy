import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { assignCodeRepos, codeRepoPath, codeRepoProjects, codeRepoState, forgetCodeRepo, linkCodeRepo } from "./engine/repo-store";

/** The folders linked in the desktop app belong to the server they were linked from (MIN-1275). */

const PROJECT = "bbbbbbbb-0000-4000-8000-000000000001";
const OTHER_PROJECT = "bbbbbbbb-0000-4000-8000-000000000002";
const CLOUD = "https://minddy.example";
const OTHER = "https://other.example";

let root: string;
let data: string;
let repo: string;

beforeEach(() => {
  root = realpathSync(mkdtempSync(path.join(tmpdir(), "minddy-repos-")));
  data = path.join(root, "data");
  repo = path.join(root, "repo");
  mkdirSync(repo);
  execFileSync("git", ["init", "-q"], { cwd: repo });
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("the repositories linked on a computer", () => {
  it("shows another server none of the folders linked from this one", async () => {
    await linkCodeRepo(data, PROJECT, repo, CLOUD);
    expect(codeRepoPath(data, PROJECT, CLOUD)).toBe(repo);
    expect(codeRepoPath(data, PROJECT, OTHER)).toBeNull();
    expect(codeRepoState(data, PROJECT, OTHER)).toBeNull();
    expect(codeRepoProjects(data, OTHER)).toEqual([]);
    forgetCodeRepo(data, PROJECT, OTHER);
    expect(codeRepoProjects(data, CLOUD)).toEqual([PROJECT]);
    forgetCodeRepo(data, PROJECT, CLOUD);
    expect(codeRepoProjects(data, CLOUD)).toEqual([]);
  });

  it("gives the folders linked before to the server in use, once", async () => {
    await linkCodeRepo(data, PROJECT, repo);
    expect(codeRepoPath(data, PROJECT, CLOUD)).toBeNull();
    assignCodeRepos(data, CLOUD);
    await linkCodeRepo(data, OTHER_PROJECT, repo, OTHER);
    assignCodeRepos(data, OTHER);
    expect(codeRepoProjects(data, CLOUD)).toEqual([PROJECT]);
    expect(codeRepoProjects(data, OTHER)).toEqual([OTHER_PROJECT]);
  });

  it("asks no server on a runner, which serves one", async () => {
    await linkCodeRepo(data, PROJECT, repo);
    expect(codeRepoPath(data, PROJECT)).toBe(repo);
    expect(codeRepoProjects(data)).toEqual([PROJECT]);
  });
});
