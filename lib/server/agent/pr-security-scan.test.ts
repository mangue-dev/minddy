import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PullRequestFile } from "@/lib/pull-request-contract";
import type { DecisionModelSpec } from "@/lib/server/decisions/types";
import type { PullRequestRow } from "./pull-requests";

vi.mock("server-only", () => ({}));

type Row = Record<string, unknown>;

const OWNER = "owner";
const AUTHOR = "author";

const world = vi.hoisted(() => ({
  scans: [] as Record<string, unknown>[],
  projects: [] as Record<string, unknown>[],
  issueProject: null as string | null,
  files: [] as Record<string, unknown>[],
  truncated: false,
  pull: {} as Record<string, unknown>,
  /** The probability of a question, by batch paths and question key. */
  score: (_paths: string[], _key: string): number | null => 0,
  asked: [] as { paths: string[]; keys: string[]; userId: string }[],
  hidden: {} as Record<string, string[]>,
  routes: {} as Record<string, { engine: string; provider: string | null }>,
  budget: true,
  authorMember: null as string | null,
  allowed: true,
  batchFiles: "2",
  members: [] as boolean[],
  explained: [] as string[],
  excerpts: [] as { diff: string; partial: boolean }[],
  model: "decider",
  explanation: { explanation: "The query takes the name as is.", uncertain: false } as { explanation: string | null; uncertain: boolean },
  broadcasts: 0,
  autoFixed: 0,
}));

/** `projects` and `pull_request_security_scans`, with the filters these modules use. */
function from(name: string) {
  const filters: ((row: Row) => boolean)[] = [];
  let write: { kind: "insert" | "update"; values: Row } | null = null;
  const rows = () => (name === "projects" ? world.projects : world.scans);
  const run = () => {
    if (write?.kind === "insert") {
      if (rows().some((row) => row.pull_request_id === write!.values.pull_request_id)) return { data: null, error: { code: "23505" } };
      rows().push({ revision: 1, content: null, encrypted_content: null, encryption_version: 0, ...write.values });
      return { data: null, error: null };
    }
    const matching = rows().filter((row) => filters.every((filter) => filter(row)));
    if (write) for (const row of matching) Object.assign(row, write.values);
    return { data: matching.map((row) => ({ ...row })), error: null };
  };
  const query = {
    select: () => query,
    eq: (column: string, value: unknown) => { filters.push((row) => row[column] === value); return query; },
    is: (column: string, value: unknown) => { filters.push((row) => (row[column] ?? null) === value); return query; },
    in: (column: string, values: unknown[]) => { filters.push((row) => values.includes(row[column])); return query; },
    insert: (values: Row) => { write = { kind: "insert", values }; return query; },
    update: (values: Row) => { write = { kind: "update", values }; return query; },
    maybeSingle: async () => { const { data, error } = run(); return { data: data?.[0] ?? null, error }; },
    then: (resolve: (value: unknown) => unknown) => Promise.resolve(run()).then(resolve),
  };
  return query;
}

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({ from, auth: { admin: { getUserById: async () => ({ data: { user: { user_metadata: { locale: "fr" } } } }) } } }),
}));
vi.mock("@/lib/server/issue-store", () => ({
  issueStore: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { project_id: world.issueProject } }) }) }) }),
}));
vi.mock("@/lib/server/app-config", () => ({ getAppConfigValues: async () => ({ pr_security_batch_files: world.batchFiles }) }));
vi.mock("@/lib/server/model-config", () => ({ resolveConfiguredModel: async () => ({ model: world.model }) }));
vi.mock("@/lib/server/ai-consent", () => ({
  runAsBackgroundAiWork: (work: () => Promise<void>) => work(), aiDeclinedInBackground: async () => false,
}));
vi.mock("@/lib/server/code-sessions/auto-fix", () => ({ checkCodeAutoFix: async () => { world.autoFixed++; } }));
vi.mock("@/lib/server/decisions/engine", () => ({
  resolveDecisionRoute: async (userId: string) => world.routes[userId] ?? { engine: "model", provider: "minddy" },
}));
vi.mock("@/lib/server/hidden-projects", () => ({
  hiddenProjectIdSet: async (_client: unknown, userId: string) => new Set(world.hidden[userId] ?? []),
}));
vi.mock("@/lib/server/project-access", () => ({
  accessibleProjectIds: async (userId: string, ids: string[]) => new Set(userId === OWNER ? ids : []),
}));
vi.mock("@/lib/server/usage", () => ({ hasUsageBudget: async () => world.budget }));
vi.mock("./forge-mention-guard", () => ({
  claimSecurityScanRun: async ({ byMember }: { byMember: boolean }) => { world.members.push(byMember); return world.allowed; },
  forgeAuthorMember: async () => world.authorMember ? { actorId: world.authorMember } : null,
}));
vi.mock("./pull-request-content", () => ({ shouldEncryptPullRequestContent: async () => false }));
vi.mock("./pr-live", () => ({ broadcastPrChanged: () => { world.broadcasts++; } }));
vi.mock("./repo-access", () => ({
  resolveLinkedRepository: async () => ({ provider: "github", token: "t", repoFullName: "acme/app" }),
}));
vi.mock("./forge", () => ({
  forgeFor: () => ({
    getPullRequest: async () => world.pull,
    listPullRequestFiles: async () => ({ files: world.files, truncated: world.truncated }),
  }),
}));
vi.mock("./pull-requests", () => ({
  findPullRequest: async () => PULL,
  projectsForRepo: async () => world.projects.map((project) => ({ id: project.id })),
  rowProvider: () => "github",
}));
vi.mock("./pr-security-explain", () => ({
  explainSecurityFinding: async ({ path, diff, partial }: { path: string; diff: string; partial: boolean }) => {
    world.explained.push(path);
    world.excerpts.push({ diff, partial });
    return world.explanation;
  },
}));
vi.mock("@/lib/server/decisions/decision-model", () => ({
  callDecisionModel: async (spec: DecisionModelSpec, context: { billTo: { userId: string } }) => {
    const files = spec.state.files as { path: string }[];
    const paths = files.map((file) => file.path);
    world.asked.push({ paths, keys: spec.questions.map((question) => question.key), userId: context.billTo.userId });
    const answers: Row = {};
    for (const { key } of spec.questions) {
      const probability = world.score(paths, key);
      if (probability === null) return { ok: false, reason: "timeout" };
      answers[key] = { value: probability > 0.5, probability, confidence: null };
    }
    return { ok: true, answers };
  },
}));

const { patchDigest, scanPullRequestSecurity } = await import("./pr-security-scan");
const { changeSecurityScan, readSecurityScan, setSecurityFindingDismissed } = await import("./pr-security-store");
const { markSecurityAsked, readSecurityToFix } = await import("./pr-security-auto-fix");

const PULL = {
  id: "pr-1", number: 12, provider: "github", repo_full_name: "acme/app", issue_id: null, state: "open", head_sha: "sha-1",
} as unknown as PullRequestRow;

const file = (filename: string, over: Partial<PullRequestFile> = {}) =>
  ({ filename, status: "modified", additions: 1, deletions: 0, patch: `@@ -1 +1 @@\n+${filename}`, ...over });

/** Flags `kind` in every batch that holds `path`. */
const flags = (path: string, kind = "injection") => (paths: string[], key: string) =>
  key === kind && paths.some((entry) => entry.startsWith(path)) ? 0.9 : 0.05;

beforeEach(() => {
  Object.assign(world, {
    scans: [], issueProject: null, truncated: false, asked: [], hidden: {}, routes: {}, budget: true, authorMember: null,
    allowed: true, batchFiles: "2", members: [], explained: [], excerpts: [], model: "decider", broadcasts: 0, autoFixed: 0, score: () => 0.05,
    explanation: { explanation: "The query takes the name as is.", uncertain: false },
    projects: [{ id: "p1", owner_id: OWNER, ai_language: null, pr_security_scan_enabled: true }],
    files: [file("a.ts"), file("b.ts"), file("c.ts")],
    pull: { state: "open", draft: false, merged: false, headSha: "sha-1", authorAccountId: "42" },
  });
});

describe("what a scan reads", () => {
  it("reads every code file once per commit, in batches, and ends with auto-fix's look", async () => {
    await scanPullRequestSecurity(PULL);
    expect(world.asked.map((call) => call.paths)).toEqual([["a.ts", "b.ts"], ["c.ts"]]);
    expect(await readSecurityScan("pr-1")).toMatchObject({ state: "done", scannedFiles: 3, missedFiles: 0, content: { findings: [] } });
    expect(world.autoFixed).toBe(1);

    await scanPullRequestSecurity(PULL);
    expect(world.asked).toHaveLength(2);

  });

  it.each([
    ["a draft", () => { world.pull.draft = true; }],
    ["a pull request closed since", () => { world.pull.state = "closed"; }],
    ["a project that turned it off", () => { world.projects[0].pr_security_scan_enabled = false; }],
  ])("asks nothing for %s", async (_, change) => {
    change();
    await scanPullRequestSecurity(PULL);
    expect(world.asked).toEqual([]);
    expect(world.scans).toEqual([]);
  });

  it("says when there is no code, and counts files it could not read", async () => {
    world.files = [file("README.md"), file("logo.png")];
    await scanPullRequestSecurity(PULL);
    expect(await readSecurityScan("pr-1")).toMatchObject({ state: "skipped", skipReason: "no_code" });

    world.pull = { ...world.pull, headSha: "sha-2", changedFiles: 10 };
    world.files = [file("a.ts"), file("big.ts", { patch: undefined, additions: 9_000, patch_withheld: true })];
    world.truncated = true;
    await scanPullRequestSecurity(PULL);
    expect(await readSecurityScan("pr-1")).toMatchObject({ state: "done", scannedFiles: 1, missedFiles: 1 + 8 });
  });

  it("scans a repository linked to several projects once", async () => {
    world.projects.push({ id: "p2", owner_id: "someone", ai_language: null, pr_security_scan_enabled: true });
    await scanPullRequestSecurity(PULL);
    expect(world.asked).toHaveLength(2);
  });

  it("stops at the daily limit", async () => {
    world.allowed = false;
    await scanPullRequestSecurity(PULL);
    expect(world.asked).toEqual([]);
    expect(await readSecurityScan("pr-1")).toMatchObject({ state: "skipped", skipReason: "limited" });
  });
});

describe("whose AI it uses", () => {
  it("uses the author's when they are a member, else the owner's", async () => {
    world.authorMember = AUTHOR;
    await scanPullRequestSecurity(PULL);
    expect(new Set(world.asked.map((call) => call.userId))).toEqual(new Set([AUTHOR]));

    world.asked = [];
    world.authorMember = null;
    world.pull.headSha = "sha-2";
    world.files = [file("d.ts")];
    await scanPullRequestSecurity(PULL);
    expect(new Set(world.asked.map((call) => call.userId))).toEqual(new Set([OWNER]));
    // Someone outside the project gets a smaller share of the repository's day.
    expect(world.members).toEqual([true, false]);
  });

  it("passes to the owner when the author hid the project, and runs nothing when both did", async () => {
    world.authorMember = AUTHOR;
    world.hidden = { [AUTHOR]: ["p1"] };
    await scanPullRequestSecurity(PULL);
    expect(new Set(world.asked.map((call) => call.userId))).toEqual(new Set([OWNER]));

    world.asked = [];
    world.hidden = { [AUTHOR]: ["p1"], [OWNER]: ["p1"] };
    world.pull.headSha = "sha-2";
    await scanPullRequestSecurity(PULL);
    expect(world.asked).toEqual([]);
    expect(await readSecurityScan("pr-1")).toMatchObject({ state: "skipped", skipReason: "hidden" });
  });

  it.each([
    ["decides with a language model", () => { world.routes[OWNER] = { engine: "llm", provider: "minddy" }; }],
    ["has no budget left", () => { world.budget = false; }],
  ])("runs nothing for an account that %s", async (_, change) => {
    change();
    await scanPullRequestSecurity(PULL);
    expect(world.asked).toEqual([]);
    expect(await readSecurityScan("pr-1")).toMatchObject({ state: "skipped", skipReason: "no_ai" });
  });
});

describe("what it flags", () => {
  it("asks again file by file for the flagged kinds alone, and explains the file it finds", async () => {
    world.score = flags("b.ts");
    await scanPullRequestSecurity(PULL);
    expect(world.asked.slice(2).map((call) => [call.paths, call.keys])).toEqual([[["a.ts"], ["injection"]], [["b.ts"], ["injection"]]]);
    expect((await readSecurityScan("pr-1"))?.content.findings).toEqual([{
      path: "b.ts", hash: expect.any(String), kinds: ["injection"], explanation: "The query takes the name as is.", uncertain: false,
    }]);
    expect(world.explained).toEqual(["b.ts"]);
  });

  it("keeps the flag when the explanation does not see the problem", async () => {
    world.score = flags("c.ts");
    world.explanation = { explanation: null, uncertain: true };
    await scanPullRequestSecurity(PULL);
    expect((await readSecurityScan("pr-1"))?.content.findings).toMatchObject([{ path: "c.ts", uncertain: true, explanation: null }]);
  });

  it("flags a file too long for one batch from any of its parts", async () => {
    const hunk = (from: number, line: string) => `@@ -${from},400 +${from},400 @@\n${Array.from({ length: 400 }, () => `+${line.repeat(12)}`).join("\n")}`;
    world.files = [file("long.ts", { patch: `${hunk(1, "aaaaaaaaaa")}\n${hunk(900, "bbbbbbbbbb")}\n${hunk(1800, "cccccccccc")}`, additions: 1200 })];
    world.score = (paths, key) => key === "injection" && paths.some((path) => path.includes("part 2")) ? 0.9 : 0.05;
    await scanPullRequestSecurity(PULL);
    expect(world.asked.length).toBeGreaterThan(1);
    expect((await readSecurityScan("pr-1"))?.content.findings.map((finding) => finding.path)).toEqual(["long.ts"]);
    // The explanation reads the part that was flagged, not the top of the file.
    expect(world.excerpts).toEqual([{ diff: expect.stringContaining("bbbbbbbbbb"), partial: true }]);
    expect(world.excerpts[0].diff).not.toContain("aaaaaaaaaa");
  });

  it("bounds what a pull request that flags everything costs, and counts the files past the list", async () => {
    world.batchFiles = "40";
    world.files = Array.from({ length: 400 }, (_, index) => file(`src/f${index}.ts`));
    world.score = (_paths, key) => key === "injection" ? 0.9 : 0.05;
    await scanPullRequestSecurity(PULL);
    expect(world.asked.filter((call) => call.keys.length === 1).length).toBeLessThanOrEqual(200);
    const scan = await readSecurityScan("pr-1");
    expect(scan?.content.findings).toHaveLength(60);
    expect(scan!.scannedFiles + scan!.missedFiles).toBe(400);
    expect(scan!.missedFiles).toBeGreaterThan(100);
  });

  it("tries a silent batch twice, then counts its files as not scanned", async () => {
    world.score = (paths) => paths.includes("c.ts") ? null : 0.05;
    await scanPullRequestSecurity(PULL);
    expect(world.asked.filter((call) => call.paths.includes("c.ts"))).toHaveLength(2);
    expect(await readSecurityScan("pr-1")).toMatchObject({ state: "done", scannedFiles: 2, missedFiles: 1 });
  });

  it("fails when no batch answers, and the same commit can be scanned again", async () => {
    world.score = () => null;
    await scanPullRequestSecurity(PULL);
    expect(await readSecurityScan("pr-1")).toMatchObject({ state: "failed" });
    world.score = () => 0.05;
    await scanPullRequestSecurity(PULL);
    expect(await readSecurityScan("pr-1")).toMatchObject({ state: "done" });
  });
});

describe("what stays from one commit to the next", () => {
  const rescan = async (sha: string) => {
    world.pull.headSha = sha;
    world.asked = [];
    world.explained = [];
    await scanPullRequestSecurity(PULL);
  };
  const read = () => [...new Set(world.asked.flatMap((call) => call.paths))];
  const paths = async () => (await readSecurityScan("pr-1"))?.content.findings.map((finding) => finding.path);

  it("reads only the files whose change is new, and keeps the verdict of the others", async () => {
    world.score = flags("b.ts");
    await scanPullRequestSecurity(PULL);

    world.files = [file("a.ts"), file("b.ts"), file("c.ts", { patch: "@@ -1 +1 @@\n+c.ts changed" }), file("d.ts")];
    await rescan("sha-2");
    expect(read()).toEqual(["c.ts", "d.ts"]);
    expect(world.explained).toEqual([]);
    expect(await readSecurityScan("pr-1")).toMatchObject({
      state: "done", scannedFiles: 4, missedFiles: 0, content: { findings: [{ path: "b.ts", explanation: "The query takes the name as is." }] },
    });

    world.files[1].patch = "@@ -1 +1 @@\n+b.ts fixed";
    world.score = () => 0.05;
    await rescan("sha-3");
    expect(read()).toEqual(["b.ts"]);
    expect(await paths()).toEqual([]);
  });

  it("does not count a commit that brings nothing to read against the day's limit", async () => {
    world.score = flags("c.ts");
    await scanPullRequestSecurity(PULL);
    world.allowed = false;
    await rescan("sha-2");
    expect(world.asked).toEqual([]);
    expect(await paths()).toEqual(["c.ts"]);
  });

  it("reads everything again once another model decides", async () => {
    await scanPullRequestSecurity(PULL);
    world.model = "another";
    await rescan("sha-2");
    expect(read()).toEqual(["a.ts", "b.ts", "c.ts"]);
  });

  it("keeps what it settled through a scan that failed", async () => {
    await scanPullRequestSecurity(PULL);
    world.files.push(file("d.ts"));
    world.score = () => null;
    await rescan("sha-2");
    expect(await readSecurityScan("pr-1")).toMatchObject({ state: "failed" });
    world.score = () => 0.05;
    await rescan("sha-2");
    expect(read()).toEqual(["d.ts"]);
    expect(await readSecurityScan("pr-1")).toMatchObject({ state: "done", scannedFiles: 4 });
  });

  it("reads again what got no answer of its own, and a finding left without words", async () => {
    world.score = (batch, key) => batch.includes("c.ts") ? null : flags("a.ts")(batch, key);
    world.explanation = { explanation: null, uncertain: false };
    await scanPullRequestSecurity(PULL);
    expect(await paths()).toEqual(["a.ts"]);
    world.score = flags("a.ts");
    await rescan("sha-2");
    expect(read()).toEqual(["a.ts", "c.ts"]);
  });

  it("gets to the end of a pull request too large for one scan", async () => {
    world.batchFiles = "1";
    world.files = Array.from({ length: 25 }, (_, index) => file(`src/f${index}.ts`));
    await scanPullRequestSecurity(PULL);
    expect(await readSecurityScan("pr-1")).toMatchObject({ scannedFiles: 20, missedFiles: 5 });
    await rescan("sha-2");
    expect(read()).toHaveLength(5);
    expect(await readSecurityScan("pr-1")).toMatchObject({ scannedFiles: 25, missedFiles: 0 });
  });

  it("keeps a dismissal until the file changes, wherever its lines moved", async () => {
    world.score = flags("c.ts");
    await scanPullRequestSecurity(PULL);
    expect(await setSecurityFindingDismissed("pr-1", "c.ts", true)).toBe(true);
    expect(await setSecurityFindingDismissed("pr-1", "none.ts", true)).toBe(false);

    world.files[2].patch = "@@ -80 +90 @@\n+c.ts";
    await rescan("sha-2");
    expect((await readSecurityScan("pr-1"))?.content.dismissed).toHaveLength(1);

    world.files[2].patch = "@@ -80 +90 @@\n+c.ts changed";
    await rescan("sha-3");
    expect((await readSecurityScan("pr-1"))?.content.dismissed).toEqual([]);
  });

  it("brings a dismissed finding back", async () => {
    world.score = flags("c.ts");
    await scanPullRequestSecurity(PULL);
    await setSecurityFindingDismissed("pr-1", "c.ts", true);
    expect((await readSecurityToFix(PULL, OWNER, "sha-1", null)).findings).toEqual([]);
    await setSecurityFindingDismissed("pr-1", "c.ts", false);
    expect((await readSecurityToFix(PULL, OWNER, "sha-1", null)).findings).toHaveLength(1);
  });

  it("sends a finding to auto-fix once, unless its message was lost", async () => {
    world.score = flags("c.ts");
    await scanPullRequestSecurity(PULL);
    const { findings } = await readSecurityToFix(PULL, OWNER, "sha-1", null);
    expect(findings.map((finding) => finding.path)).toEqual(["c.ts"]);
    await markSecurityAsked("pr-1", "sha-1", findings, true);
    expect(await readSecurityToFix(PULL, OWNER, "sha-1", null)).toMatchObject({ running: false, findings: [], askedAlone: true });
    expect((await readSecurityToFix(PULL, OWNER, "sha-1", "sha-1")).findings).toHaveLength(1);

    // An agent that found a false positive changed nothing in that file.
    await rescan("sha-2");
    expect((await readSecurityToFix(PULL, OWNER, "sha-2", null)).findings).toEqual([]);
    // Nor did one that was never told.
    expect((await readSecurityToFix(PULL, OWNER, "sha-2", "sha-1")).findings).toHaveLength(1);
  });

  it("sends auto-fix nothing from a project that turned the scan off, or that its owner cannot read", async () => {
    world.score = flags("c.ts");
    await scanPullRequestSecurity(PULL);
    expect((await readSecurityToFix(PULL, "stranger", "sha-1", null)).findings).toEqual([]);
    world.projects[0].pr_security_scan_enabled = false;
    expect((await readSecurityToFix(PULL, OWNER, "sha-1", null)).findings).toEqual([]);
  });

  it("writes nothing once a newer commit took the row over", async () => {
    world.score = flags("c.ts");
    const { startPullRequestSecurityScan } = await import("./pr-security-scan");
    const older = await startPullRequestSecurityScan(PULL);
    await rescan("sha-2");
    await changeSecurityScan("pr-1", () => ({ columns: { missed_files: 7 } }));
    await older?.();
    expect(await readSecurityScan("pr-1")).toMatchObject({ headSha: "sha-2", missedFiles: 7 });
  });

  it("recognizes a change by its lines, not their numbers", () => {
    expect(patchDigest("@@ -1,2 +1,2 @@ a()\n+x")).toBe(patchDigest("@@ -9,2 +12,2 @@ a()\n+x"));
    expect(patchDigest("@@ -1 +1 @@\n+x")).not.toBe(patchDigest("@@ -1 +1 @@\n+y"));
  });
});
