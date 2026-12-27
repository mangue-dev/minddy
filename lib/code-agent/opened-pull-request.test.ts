import { describe, expect, it } from "vitest";

import { namesPullRequest, openedPullRequests } from "./opened-pull-request";

const GITHUB = "https://github.com/acme/app/pull/12";
const created = { provider: "github", repoFullName: "acme/app", number: 12 };

describe("the pull requests a command opened (MIN-1363)", () => {
  it("reads the address the tool prints, on both forges", () => {
    expect(openedPullRequests("gh pr create --fill", `${GITHUB}\n`)).toEqual([created]);
    expect(openedPullRequests("glab mr create --fill --yes",
      "\n!7 Fix the login (fix-login)\n https://gitlab.com/acme/tools/app/-/merge_requests/7\n\n"))
      .toEqual([{ provider: "gitlab", repoFullName: "acme/tools/app", number: 7 }]);
  });

  it("finds it in a longer command, wrapped, colored or among what the others print", () => {
    const output = [
      "remote: Create a pull request for 'fix' on GitHub by visiting:",
      "remote:      https://github.com/acme/app/pull/new/fix",
      "remote:   https://github.com/acme/app/pull/3",
      "See https://github.com/acme/app/pull/4 for the design",
      `\u001B[32m${GITHUB}\u001B[0m`,
      `${GITHUB}#issuecomment-1`,
    ].join("\n");
    expect(openedPullRequests(
      `/bin/zsh -lc 'git push -u origin HEAD && gh pr create --title "Fix" --body-file b.md && gh pr comment 12 -b ok'`, output))
      .toEqual([created]);
    expect(openedPullRequests('url=$(gh pr create --fill); echo "Opened $url."', `Opened ${GITHUB}.`)).toEqual([created]);
    expect(openedPullRequests("gh pr --repo acme/app new --fill", GITHUB)).toEqual([created]);
  });

  it("reads one for each time the command asks", () => {
    const output = `${GITHUB}\nhttps://github.com/acme/app/pull/13`;
    expect(openedPullRequests("gh pr create -H a && gh pr create -H b", output).map(({ number }) => number)).toEqual([12, 13]);
    expect(openedPullRequests("gh pr create -H a && gh pr view 13 --json url -q .url", output)).toEqual([created]);
  });

  it("does not take the one that was already there", () => {
    const refused = `a pull request for branch "fix" into branch "main" already exists:\n${GITHUB}`;
    expect(openedPullRequests("gh pr create --fill", refused)).toEqual([]);
    expect(openedPullRequests("gh pr create --fill || gh pr view --json url -q .url", `${refused}\n${GITHUB}`)).toEqual([]);
  });

  it("does not trust an address the cut may have shortened", () => {
    expect(openedPullRequests("gh pr create --fill", `Pushing\n${GITHUB}`, true)).toEqual([]);
    expect(openedPullRequests("gh pr create --fill", `${GITHUB}\nMore`, true)).toEqual([created]);
  });

  it("takes nothing from a command that opens none, nor from another address", () => {
    for (const command of ["gh pr view 12", "gh pr list", "gh issue create", "git push", "gh pr create-something"]) {
      expect(openedPullRequests(command, GITHUB)).toEqual([]);
    }
    for (const output of ["", "https://github.com/acme/app/issues/12", `${GITHUB}/files`, "https://github.com.evil.test/acme/app/pull/12"]) {
      expect(namesPullRequest(output)).toBe(false);
      expect(openedPullRequests("gh pr create", output)).toEqual([]);
    }
  });
});
