import { describe, expect, it } from "vitest";
import { parseRepositoryReference } from "./repository-reference";

describe("parseRepositoryReference", () => {
  it.each([
    ["https://github.com/acme/app", "github", "acme/app"],
    ["https://github.com/acme/app.git", "github", "acme/app"],
    ["https://www.github.com/acme/app/tree/main/src?tab=readme#top", "github", "acme/app"],
    ["github.com/acme/app/", "github", "acme/app"],
    ["https://git@github.com/acme/app.git", "github", "acme/app"],
    ["git@github.com:acme/app.git", "github", "acme/app"],
    ["ssh://git@gitlab.com:22/group/sub/app.git", "gitlab", "group/sub/app"],
    ["https://gitlab.com/group/sub/app/-/merge_requests/3", "gitlab", "group/sub/app"],
    ["acme/app", null, "acme/app"],
    [" group/sub/app ", null, "group/sub/app"],
    ["acme/app.js", null, "acme/app.js"],
  ])("reads %s", (value, provider, fullName) => {
    expect(parseRepositoryReference(value)).toEqual({ provider, fullName });
  });

  it.each(["", "app", "https://github.com/acme", "https://bitbucket.org/acme/app", "bitbucket.org/acme/app",
    "git@example.com:acme/app.git", "/Users/me/app", "acme/app name"])("refuses %s", (value) => {
    expect(parseRepositoryReference(value)).toBeNull();
  });
});
