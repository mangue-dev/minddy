import { appTabsQueryKey } from "./use-app-tabs-query";
import { authSessionsQueryKey } from "./use-auth-sessions-query";
import { deletionPreviewQueryOptions } from "./deletion-preview";
import { projectSecretsKey, secretEventsKey } from "./project-secrets-api";
import { inviteLinkWarmupOptions } from "./use-invite-link-query";
import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { isPersistableKey, wasRestoredBeforeMount } from "./query-provider";
import { issueCodeWorkQueryKey, issuePullRequestQueryKey } from "./use-pull-request-queries";
import { issuePrQueryKey } from "@/components/issue-pr-context";
import { pullRequestQueryOptions } from "./pull-request-query";
import { mentionPreviewKey } from "./use-mention-preview";
import { runnerUpdateKey } from "./code-agent/use-runner-update";
import { codeSessionQueryKey } from "./code-sessions-api";
import { inviteLinkKey, issueCodeSessionsQueryKey, runningCodeAgentsQueryKey } from "./query-keys";

// The persistence filter decides what goes to disk (MIN-89). A false positive
// either saturates localStorage with the palette index or restores a stale
// pull request state after reload.
describe("isPersistableKey", () => {
  it("keeps mention hover cards in memory, read again on hover (MIN-879)", () => {
    expect(isPersistableKey(mentionPreviewKey("project", "p1", null))).toBe(false);
    expect(isPersistableKey(["mention-preview", "mcp-tools", "m1"])).toBe(false);
  });
  it("keeps unbounded application tabs out of the shared disk snapshot", () => {
    expect(isPersistableKey(appTabsQueryKey("owner"))).toBe(false);
  });
  it("keeps invite tokens and deletion counts in memory, warmed on every settings visit (MIN-1414)", () => {
    expect(isPersistableKey(projectSecretsKey("p1"))).toBe(false);
    expect(isPersistableKey(secretEventsKey("p1", "s1"))).toBe(false);
    expect(isPersistableKey(inviteLinkKey("p1"))).toBe(false);
    expect(isPersistableKey(inviteLinkWarmupOptions("p1").queryKey)).toBe(false);
    expect(isPersistableKey(deletionPreviewQueryOptions.queryKey)).toBe(false);
  });
  it("persists content caches", () => {
    expect(isPersistableKey(["projects"])).toBe(true);
    expect(isPersistableKey(["issues", "p1"])).toBe(true);
    expect(isPersistableKey(["me", "board"])).toBe(true);
    expect(isPersistableKey(["me", "summary"])).toBe(true);
    expect(isPersistableKey(["comments", "i1"])).toBe(true);
  });

  it("excludes the palette index because it can saturate the quota alone", () => {
    expect(isPersistableKey(["me", "search-index"])).toBe(false);
  });

  // Import the real keys instead of copying them: a guessed exclusion filters
  // nothing while appearing to work (MIN-303).
  it("excludes the issue pull request caches under their real keys", () => {
    expect(isPersistableKey(issuePrQueryKey("p1"))).toBe(false);
    expect(isPersistableKey(issuePrQueryKey(null))).toBe(false);
    expect(isPersistableKey(issuePullRequestQueryKey("i1"))).toBe(false);
  });

  it("excludes the commits and branches of an issue, which are repository content", () => {
    expect(isPersistableKey(issueCodeWorkQueryKey("i1"))).toBe(false);
  });

  it("keeps a code agent conversation, sealed at rest and read in increments, in memory", () => {
    expect(isPersistableKey(codeSessionQueryKey("s1"))).toBe(false);
    expect(isPersistableKey(issueCodeSessionsQueryKey("i1"))).toBe(false);
    expect(isPersistableKey(runningCodeAgentsQueryKey(["p1"]))).toBe(false);
  });

  it("keeps the commands sent to a computer, a runner's update among them, in memory", () => {
    expect(isPersistableKey(runnerUpdateKey("mini"))).toBe(false);
  });
  it("excludes pull requests and their comments", () => {
    expect(isPersistableKey(pullRequestQueryOptions("pr").queryKey)).toBe(false);
    expect(isPersistableKey(["pr-commit-diff", "pr", "sha"])).toBe(false);
    expect(isPersistableKey(["pull-requests", "all"])).toBe(false);
    expect(isPersistableKey(["pr-comments", "r1"])).toBe(false);
    expect(isPersistableKey(["pr-review-comments", "r1"])).toBe(false);
  });

  it("excludes billing so entitlements and quotas restart from the server", () => {
    expect(isPersistableKey(["billing", "status"])).toBe(false);
    expect(isPersistableKey(["billing", "usage"])).toBe(false);
  });

  it("excludes the account's live sessions so a revoked device never reappears from disk", () => {
    expect(isPersistableKey(authSessionsQueryKey)).toBe(false);
  });

  it("excludes the deployment SHA so the update banner stays dismissed after reload", () => {
    expect(isPersistableKey(["version"])).toBe(false);
  });

  // A page body can reach 1 MB while the quota is roughly 5 MB. The list has
  // no bodies and must remain persistent because it paints the tree on reload.
  it("excludes page bodies but preserves page lists", () => {
    expect(isPersistableKey(["page", "pg1"])).toBe(false);
    expect(isPersistableKey(["pages", "p1"])).toBe(true);
  });

  it("does not confuse a prefix with a neighboring key", () => {
    // ["me","board"] shares its first segment with ["me","search-index"]:
    // the filter should compare the entire prefix, not just key[0].
    expect(isPersistableKey(["me", "cycle"])).toBe(true);
    expect(isPersistableKey(["me", "scratchpad"])).toBe(true);
    // A name that starts the same without being the same segment remains persistent.
    expect(isPersistableKey(["agent-reads"])).toBe(true);
  });
});

describe("wasRestoredBeforeMount", () => {
  it("selects only persistable data written before the provider mounted", () => {
    const client = new QueryClient();
    client.setQueryData(["projects"], [{ id: "p1" }], { updatedAt: 1_000 });
    client.setQueryData(["issues", "p1"], [], { updatedAt: 2_000 });
    client.setQueryData(["billing", "status"], { planId: "free" }, { updatedAt: 1_000 });

    const queries = client.getQueryCache().getAll();
    expect(
      queries.filter((query) => wasRestoredBeforeMount(query, 1_500)).map((query) => query.queryKey),
    ).toEqual([["projects"]]);

    client.clear();
  });

  it("ignores empty queries", () => {
    const client = new QueryClient();
    const observer = client.getQueryCache().build(client, {
      queryKey: ["projects"],
      queryFn: async () => [],
    });

    expect(wasRestoredBeforeMount(observer, Date.now())).toBe(false);
    client.clear();
  });
});
