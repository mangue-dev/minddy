import { describe, expect, it } from "vitest";

import { commitShaMatches, parseCommitRef } from "./commit-ref";

const FULL = "8963588a1b2c3d4e5f60718293a4b5c6d7e8f901";

describe("parseCommitRef", () => {
  it("reads a full or short SHA, lowercased", () => {
    expect(parseCommitRef(FULL)).toEqual({ sha: FULL, provider: null, repoFullName: null });
    expect(parseCommitRef("  8963588 ")).toEqual({ sha: "8963588", provider: null, repoFullName: null });
    expect(parseCommitRef("ABCDEF0")?.sha).toBe("abcdef0");
  });

  it("refuses text that is not a commit", () => {
    for (const ref of ["", "abc12", "#42", "not-a-sha", "8963588z", 42, null, undefined]) {
      expect(parseCommitRef(ref)).toBeNull();
    }
  });

  it("reads a GitHub commit page and a commit inside a pull request", () => {
    expect(parseCommitRef(`https://github.com/acme/site/commit/${FULL}`)).toEqual({
      sha: FULL, provider: "github", repoFullName: "acme/site",
    });
    expect(parseCommitRef(`https://github.com/acme/site/pull/12/commits/${FULL}?diff=split`)).toEqual({
      sha: FULL, provider: "github", repoFullName: "acme/site",
    });
  });

  it("reads a GitLab commit page in a nested group", () => {
    expect(parseCommitRef(`https://gitlab.com/acme/web/site/-/commit/${FULL}`)).toEqual({
      sha: FULL, provider: "gitlab", repoFullName: "acme/web/site",
    });
  });

  it("refuses other pages and other hosts", () => {
    expect(parseCommitRef("https://github.com/acme/site/pull/12")).toBeNull();
    expect(parseCommitRef(`https://example.com/acme/site/commit/${FULL}`)).toBeNull();
    expect(parseCommitRef("https://gitlab.com/acme/site/-/merge_requests/3")).toBeNull();
  });
});

describe("commitShaMatches", () => {
  it("matches a short reference against the full SHA", () => {
    expect(commitShaMatches(FULL, "8963588")).toBe(true);
    expect(commitShaMatches(FULL, "8963589")).toBe(false);
  });
});
