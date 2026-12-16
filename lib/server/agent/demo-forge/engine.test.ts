import { describe, expect, it } from "vitest";
import type { RepoProviderId } from "@/lib/repo-providers";
import { FORGE_METHOD_ACCESS } from "../forge";
import { DEMO_RERUN_SECONDS, createDemoForge, type DemoStore } from "./engine";
import { addDemoPull, seedDemoRepository } from "./fixtures";
import { DEMO_TEMPLATE_IDS, demoCredential, type DemoRepoState } from "./model";

const CONNECTION = "6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b";
const LOGIN = "demo-6f1c2a3b";
const REPO = `${LOGIN}/storefront`;
const START = Date.parse("2026-12-08T10:00:00Z");

/** An in-memory store over one seeded repository, and a clock the test moves. */
function harness(provider: RepoProviderId = "github") {
  let now = START;
  let state: DemoRepoState = seedDemoRepository({ provider, repoFullName: REPO, now });
  const store: DemoStore = {
    async open({ connectionId, repoFullName }) {
      if (connectionId !== CONNECTION || repoFullName !== REPO) throw Object.assign(new Error("Not Found"), { status: 404 });
      return {
        accountLogin: LOGIN,
        read: async () => structuredClone(state),
        async update(mutate) {
          const draft = structuredClone(state);
          const result = mutate(draft);
          state = draft;
          return result;
        },
      };
    },
  };
  const forge = createDemoForge(provider, store, () => now);
  return {
    forge,
    state: () => state,
    advance: (ms: number) => { now += ms; },
    /** The call triple, signed by minddy (null) or by a person. */
    call: (number: number, actor: string | null = null) =>
      ({ token: demoCredential(CONNECTION, actor), repoFullName: REPO, number }),
    numberOf: (template: (typeof DEMO_TEMPLATE_IDS)[number]) =>
      state.pulls.find((pull) => pull.template === template)!.number,
  };
}

describe("demo forge contract", () => {
  it.each(["github", "gitlab"] as const)("implements every forge method on %s", (provider) => {
    const { forge } = harness(provider);
    for (const method of Object.keys(FORGE_METHOD_ACCESS)) {
      expect(typeof (forge as unknown as Record<string, unknown>)[method], method).toBe("function");
    }
  });

  it("seeds one pull request per template, each in the state it shows", async () => {
    const h = harness();
    const { pulls } = await h.forge.listPullRequests({ token: demoCredential(CONNECTION), repoFullName: REPO, state: "all" } as never);
    expect(pulls).toHaveLength(DEMO_TEMPLATE_IDS.length);
    const ref = (template: (typeof DEMO_TEMPLATE_IDS)[number]) => pulls.find((pull) => pull.number === h.numberOf(template))!;
    expect(ref("ready").mergeabilityReason).toBe("clean");
    expect(ref("draft")).toMatchObject({ draft: true, mergeabilityReason: "draft" });
    expect(ref("conflict")).toMatchObject({ mergeable: false, mergeabilityReason: "conflicts" });
    expect(ref("review_requested").mergeabilityReason).toBe("branch_out_of_date");
    expect(ref("threads").mergeabilityReason).toBe("changes_requested");
    expect(ref("merged")).toMatchObject({ merged: true, state: "closed" });
    expect(ref("failing_checks").mergeableState).toBe("blocked");
  });

  it("keeps a resolved and an open review thread on the threads template", async () => {
    const h = harness();
    const threads = await h.forge.listReviewThreads(h.call(h.numberOf("threads")) as never);
    expect(threads.some((thread) => thread.resolved)).toBe(true);
    expect(threads.some((thread) => !thread.resolved)).toBe(true);
  });

  it("serves a real patch for the large diff", async () => {
    const h = harness();
    const { files } = await h.forge.listPullRequestFiles(h.call(h.numberOf("large_diff")) as never);
    expect(files.length).toBeGreaterThan(5);
    for (const file of files) expect(file.patch).toMatch(/^@@ -\d+,\d+ \+\d+,\d+ @@/);
  });

  it("merges a clean pull request and refuses a draft or a conflict", async () => {
    const h = harness();
    await expect(h.forge.mergePullRequest({ ...h.call(h.numberOf("draft")), method: "squash" } as never))
      .rejects.toMatchObject({ status: 405 });
    await expect(h.forge.mergePullRequest({ ...h.call(h.numberOf("conflict")), method: "squash" } as never))
      .rejects.toMatchObject({ status: 405 });
    await h.forge.mergePullRequest({ ...h.call(h.numberOf("ready"), "maya-chen"), method: "squash" } as never);
    const merged = await h.forge.getPullRequest(h.call(h.numberOf("ready")) as never);
    expect(merged).toMatchObject({ merged: true, state: "closed" });
    expect(merged.mergeCommitShas).toHaveLength(1);
    // The default branch now points at the merge commit.
    expect(await h.forge.getBranchHeadSha({ ...h.call(0), branch: "main" } as never)).toBe(merged.mergeCommitShas![0]);
  });

  it("counts the branch behind its base until the branch is updated", async () => {
    const h = harness();
    const behindBy = (number: number) =>
      h.forge.getPullRequestBehindBy({ ...h.call(number), base: "main", headSha: "ignored" } as never);
    expect(await behindBy(h.numberOf("threads"))).toBe(0);
    expect(await behindBy(h.numberOf("conflict"))).toBeGreaterThan(0);
    const outdated = h.numberOf("review_requested");
    expect(await behindBy(outdated)).toBeGreaterThan(0);
    await h.forge.updatePullRequestBranch(h.call(outdated, "maya-chen") as never);
    expect(await behindBy(outdated)).toBe(0);
  });

  it("reruns a failing check, which settles after the rerun delay", async () => {
    const h = harness();
    const number = h.numberOf("failing_checks");
    const failing = h.state().pulls.find((pull) => pull.number === number)!.checks.find((check) => check.state === "failure")!;
    await h.forge.rerunPullRequestCheck({ ...h.call(number), ref: { id: failing.id } } as never);
    expect((await h.forge.listChecks(h.call(number) as never)).checks.find((check) => check.name === failing.name)?.state)
      .toBe("pending");
    await expect(h.forge.rerunPullRequestCheck({ ...h.call(number), ref: { id: failing.id } } as never))
      .rejects.toMatchObject({ status: 422 });
    h.advance(DEMO_RERUN_SECONDS * 1000 + 1);
    const settled = await h.forge.listChecks(h.call(number) as never);
    expect(settled.checks.find((check) => check.name === failing.name)?.state).toBe("success");
  });

  it("approves as the person acting and records them as the reviewer", async () => {
    const h = harness();
    const number = h.numberOf("review_requested");
    const result = await h.forge.submitReview({ ...h.call(number, LOGIN), verdict: "approve", body: "Ship it", locale: "en" } as never);
    expect(result).toEqual({ published: "review" });
    const reviews = h.state().pulls.find((pull) => pull.number === number)!.reviews;
    expect(reviews.at(-1)).toMatchObject({ author: LOGIN, state: "approved", body: "Ship it" });
  });

  it("turns a GitLab request for changes into a comment, as GitLab does", async () => {
    const h = harness("gitlab");
    const number = h.numberOf("ready");
    const result = await h.forge.submitReview({ ...h.call(number, LOGIN), verdict: "request_changes", body: "Rename it", locale: "en" } as never);
    expect(result).toEqual({ published: "comment" });
    expect(h.state().pulls.find((pull) => pull.number === number)!.comments.at(-1)?.body).toContain("Rename it");
  });

  it("comments on a line of the diff, opens a thread and resolves it", async () => {
    const h = harness();
    const number = h.numberOf("ready");
    const file = h.state().pulls.find((pull) => pull.number === number)!.files[0];
    await expect(h.forge.createPullRequestReviewComment({ ...h.call(number, LOGIN), body: "Why?", path: file.path, line: 9999, side: "RIGHT" } as never))
      .rejects.toMatchObject({ status: 422 });
    const { files } = await h.forge.listPullRequestFiles(h.call(number) as never);
    const added = Number(/\+(\d+)/.exec(files[0].patch!)![1]);
    const created = await h.forge.createPullRequestReviewComment({ ...h.call(number, LOGIN), body: "Why?", path: file.path, line: added, side: "RIGHT" } as never);
    await h.forge.replyToPullRequestReviewComment({ ...h.call(number), commentId: created.id, body: "Because." } as never);
    const thread = (await h.forge.listReviewThreads(h.call(number) as never)).find((item) => item.rootCommentId === created.id)!;
    expect(thread.resolved).toBe(false);
    await h.forge.setReviewThreadResolved({ ...h.call(number, LOGIN), threadId: thread.threadId, resolved: true } as never);
    const after = (await h.forge.listReviewThreads(h.call(number) as never)).find((item) => item.rootCommentId === created.id)!;
    expect(after).toMatchObject({ resolved: true, resolvedBy: LOGIN });
  });

  it("closes and reopens, and refuses gestures on a closed pull request", async () => {
    const h = harness();
    const number = h.numberOf("ready");
    await h.forge.closePullRequest(h.call(number, LOGIN) as never);
    await expect(h.forge.mergePullRequest({ ...h.call(number), method: "squash" } as never)).rejects.toMatchObject({ status: 422 });
    const reopened = await h.forge.reopenPullRequest(h.call(number, LOGIN) as never);
    expect(reopened.state).toBe("open");
    const kinds = (await h.forge.listTimeline(h.call(number) as never)).map((event) => event.kind);
    expect(kinds).toEqual(expect.arrayContaining(["closed", "reopened"]));
  });

  it("lets only the author edit a conversation comment", async () => {
    const h = harness();
    const number = h.numberOf("conflict");
    const theirs = h.state().pulls.find((pull) => pull.number === number)!.comments[0];
    await expect(h.forge.updatePullRequestComment({ ...h.call(number, LOGIN), commentId: theirs.id, body: "Edited" } as never))
      .rejects.toMatchObject({ status: 403 });
    const mine = await h.forge.createPullRequestComment({ ...h.call(number, LOGIN), body: "Rebased." } as never);
    const edited = await h.forge.updatePullRequestComment({ ...h.call(number, LOGIN), commentId: mine.id, body: "Rebased on main." } as never);
    expect(edited.body).toBe("Rebased on main.");
  });

  it("signs as minddy's bot when no person acts, and as the person otherwise", async () => {
    const h = harness();
    const number = h.numberOf("ready");
    const bot = await h.forge.createPullRequestComment({ ...h.call(number), body: "From minddy" } as never);
    const person = await h.forge.createPullRequestComment({ ...h.call(number, LOGIN), body: "From me" } as never);
    expect(bot.user?.login).toBe("minddy[bot]");
    expect(person.user?.login).toBe(LOGIN);
  });

  it("refuses a credential that is not a demo handle", async () => {
    const h = harness();
    await expect(h.forge.getPullRequest({ token: "ghs_real", repoFullName: REPO, number: 1 } as never))
      .rejects.toMatchObject({ status: 401 });
  });

  it("adds a pull request from a template with the next number", () => {
    const h = harness();
    const before = h.state().pulls.length;
    const pull = addDemoPull(h.state(), "failing_checks", START);
    expect(pull.number).toBe(before + 1);
    expect(h.state().pulls).toHaveLength(before + 1);
  });
});

it("refuses a template name that is not one of the templates", () => {
  const state = seedDemoRepository({ provider: "github", repoFullName: REPO, now: START });
  expect(() => addDemoPull(state, "constructor" as never, START)).toThrow(/Unknown demo pull request template/);
});
