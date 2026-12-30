import "server-only";

import { createHash } from "node:crypto";

import { mapWithConcurrency } from "@/lib/map-with-concurrency";
import { selectCodeFiles } from "@/lib/pr-code-files";
import type { PrSecurityKind } from "@/lib/pr-security";
import { resolveApplicationLocale } from "@/lib/locale-language";
import { newRunId } from "@/lib/server/ai-usage";
import { DECISION_MODEL_CONFIG_KEY } from "@/lib/ai-model-config";
import { runAsBackgroundAiWork } from "@/lib/server/ai-consent";
import { getAppConfigValues } from "@/lib/server/app-config";
import { checkCodeAutoFix } from "@/lib/server/code-sessions/auto-fix";
import { callDecisionModel } from "@/lib/server/decisions/decision-model";
import type { DecisionRoute } from "@/lib/server/decisions/engine";
import type { DecisionAnswers, DecisionModelSpec } from "@/lib/server/decisions/types";
import { resolveConfiguredModel } from "@/lib/server/model-config";
import { getServiceClient } from "@/lib/supabase-service";
import { claimSecurityScanRun } from "./forge-mention-guard";
import { forgeFor } from "./forge";
import { broadcastPrChanged } from "./pr-live";
import type { SecurityContent, StoredFinding } from "./pr-security-content";
import { explainSecurityFinding } from "./pr-security-explain";
import { chooseSecurityPayer, securityProjects, type SecurityPayer, type SecurityProject } from "./pr-security-payer";
import {
  DEFAULT_PR_SECURITY_LIMITS, buildPrSecuritySpec, flaggedBatch, locateFlags, planSecurityBatches, securityScores,
  type FlaggedBatch, type PrSecurityLimits, type SecurityBatch,
} from "./pr-security-spec";
import { claimSecurityScan, finishSecurityScan, readSecurityScan, type SecurityScanResult } from "./pr-security-store";
import { findPullRequest, rowProvider, type PullRequestRow } from "./pull-requests";
import { resolveLinkedRepository, type LinkedRepository } from "./repo-access";

/**
 * The security scan of a pull request (MIN-1329): reads the diffs of its open
 * head commit, asks the decision model about them in batches, locates and
 * explains what it flags, and keeps the result in minddy. Nothing is written
 * on the forge.
 *
 * The decision model is the one the paying account uses for every other
 * decision. There is no language-model fallback: it would read the whole pull
 * request again at many times the price, so an account without a decision
 * model does not pay for a scan.
 */

/** Nobody waits in front of the screen: a large batch may take a while. */
const BATCH_TIMEOUT_MS = 20_000;
const BATCH_CONCURRENCY = 4;
const FILE_CONCURRENCY = 6;
/** Files explained per scan; the others are listed with their kinds alone. */
const MAX_EXPLANATIONS = 12;
const EXPLANATION_CONCURRENCY = 3;
/** Findings kept: beyond, the pull request needs a review rather than a list. */
const MAX_FINDINGS = 60;
/**
 * Files asked about one by one per scan. A pull request written to flag every
 * batch would otherwise cost one call per file; beyond, a batch's own answer
 * names the file.
 */
const MAX_FILE_CALLS = 200;

function numberIn(value: string | null | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number.parseFloat(value ?? "");
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

/**
 * The knobs of the scan, plain `app_config` keys outside the admin registry
 * like those of the decision layer: they calibrate, nobody tunes them daily.
 */
export async function loadPrSecurityLimits(): Promise<PrSecurityLimits> {
  const config = await getAppConfigValues([
    "pr_security_threshold", "pr_security_batch_files", "pr_security_batch_tokens", "pr_security_max_batches",
  ]).catch(() => ({}) as Record<string, string | null>);
  const defaults = DEFAULT_PR_SECURITY_LIMITS;
  return {
    threshold: numberIn(config.pr_security_threshold, defaults.threshold, 0.05, 1),
    batchFiles: Math.floor(numberIn(config.pr_security_batch_files, defaults.batchFiles, 1, 200)),
    batchTokens: Math.floor(numberIn(config.pr_security_batch_tokens, defaults.batchTokens, 1_000, 200_000)),
    maxBatches: Math.floor(numberIn(config.pr_security_max_batches, defaults.maxBatches, 1, 200)),
  };
}

/** A change's digest: line numbers move with the rest of the file, the change does not. */
export function patchDigest(patch: string): string {
  return createHash("sha256").update(patch.replace(/^@@ [^@]*@@/gmu, "@@")).digest("hex").slice(0, 32);
}

/** A forge credential of the repository, from the first of these projects whose link still works. */
async function linkedTarget(pr: PullRequestRow, projects: readonly SecurityProject[]): Promise<LinkedRepository | null> {
  for (const project of projects) {
    const target = await resolveLinkedRepository(project.id,
      { provider: rowProvider(pr), repoFullName: pr.repo_full_name }).catch(() => null);
    if (target) return target;
  }
  return null;
}

/** What a verdict depends on besides the file: the model, the threshold and the questions asked. */
async function verdictBasis(route: DecisionRoute, threshold: number): Promise<string> {
  const model = route.model ?? (await resolveConfiguredModel(DECISION_MODEL_CONFIG_KEY)).model;
  const { questions } = buildPrSecuritySpec([]);
  return createHash("sha256").update(JSON.stringify([model, threshold, questions])).digest("hex").slice(0, 32);
}

/** One file's change, path included: the same lines elsewhere are another file to read. */
function changeDigest(path: string, hash: string): string {
  return createHash("sha256").update(`${path}\0${hash}`).digest("hex").slice(0, 32);
}

/** What the last scan settled about these files: their paths, and the findings among them. */
function alreadyJudged(content: SecurityContent | undefined, basis: string, hashes: ReadonlyMap<string, string>): {
  paths: Set<string>;
  findings: StoredFinding[];
} {
  const known = new Set(content?.basis === basis ? content.read : []);
  const paths = new Set([...hashes].filter(([path, hash]) => known.has(changeDigest(path, hash))).map(([path]) => path));
  return { paths, findings: (content?.findings ?? []).filter((finding) => paths.has(finding.path)) };
}

type Payer = Extract<SecurityPayer, { ok: true }>;

/** The model calls of one scan: one ledger run, numbered in the order they start. */
class ScanCalls {
  readonly runId = newRunId();
  private seq = 0;
  private fileCalls = MAX_FILE_CALLS;
  constructor(readonly payer: Payer) {}

  nextSeq(): number {
    return this.seq++;
  }

  /** Reserves `count` calls about single files. False when the scan has used them up. */
  takeFileCalls(count: number): boolean {
    if (count > this.fileCalls) return false;
    this.fileCalls -= count;
    return true;
  }

  /** One decision, tried twice. Null when neither answered. */
  async ask(spec: DecisionModelSpec): Promise<DecisionAnswers | null> {
    for (let attempt = 0; attempt < 2; attempt++) {
      const call = await callDecisionModel(spec, {
        runId: this.runId, seq: this.nextSeq(), billTo: { userId: this.payer.userId },
        projectId: this.payer.project.id, feature: "pr_security", route: this.payer.route,
      }, { timeoutMs: BATCH_TIMEOUT_MS });
      if (call.ok) return call.answers;
      if (call.reason === "no_key") return null;
    }
    return null;
  }
}

interface Located {
  kinds: Map<string, PrSecurityKind[]>;
  /** Files the batch leaves in doubt, for lack of an answer of their own: the next commit reads them again. */
  unsure: string[];
}

/** Which files of a flagged batch each kind concerns, asked again file by file. */
async function locate(calls: ScanCalls, flagged: FlaggedBatch, threshold: number): Promise<Located> {
  const names = flagged.batch.map((piece) => piece.filename);
  const alone = new Set(names).size === 1;
  if (alone || !calls.takeFileCalls(flagged.batch.length)) {
    return { kinds: new Map([[flagged.filename, flagged.kinds]]), unsure: alone ? [] : names };
  }
  const scores = await mapWithConcurrency(flagged.batch, FILE_CONCURRENCY, async (piece) => {
    const answers = await calls.ask(buildPrSecuritySpec([piece], flagged.kinds));
    return { filename: piece.filename, scores: answers ? securityScores(answers) : null };
  });
  return {
    kinds: locateFlags(flagged, scores, threshold),
    unsure: scores.filter((entry) => entry.scores === null).map((entry) => entry.filename),
  };
}

/** A flagged file, with the part of its diff that raised it. */
interface FlaggedFile {
  path: string;
  kinds: PrSecurityKind[];
  excerpt: { diff: string; partial: boolean; kinds: PrSecurityKind[]; score: number };
}

/** Adds what one batch says of a file. The batch the model was the surest of is the one explained. */
function addFlag(found: Map<string, FlaggedFile>, path: string, kinds: PrSecurityKind[], flagged: FlaggedBatch): void {
  const pieces = flagged.batch.filter((piece) => piece.filename === path);
  const excerpt = {
    diff: pieces.map((piece) => piece.diff).join("\n"), partial: pieces.length < (pieces[0]?.parts ?? 1),
    kinds, score: flagged.score,
  };
  const known = found.get(path);
  found.set(path, {
    path,
    kinds: [...new Set([...(known?.kinds ?? []), ...kinds])],
    excerpt: known && known.excerpt.score >= excerpt.score ? known.excerpt : excerpt,
  });
}

async function accountLanguage(userId: string): Promise<string> {
  const { data } = await getServiceClient().auth.admin.getUserById(userId);
  const preferred: unknown = data?.user?.user_metadata?.locale;
  return resolveApplicationLocale(typeof preferred === "string" ? preferred : null);
}

async function explain(calls: ScanCalls, entries: readonly FlaggedFile[],
  hashes: ReadonlyMap<string, string>): Promise<StoredFinding[]> {
  const { payer } = calls;
  const language = entries.length === 0 ? "en"
    : payer.project.language ?? await accountLanguage(payer.userId).catch(() => "en");
  return mapWithConcurrency(entries, EXPLANATION_CONCURRENCY, async ({ path, kinds, excerpt }, index) => {
    const words = index < MAX_EXPLANATIONS
      ? await explainSecurityFinding({
        path, diff: excerpt.diff, partial: excerpt.partial, kinds: excerpt.kinds, language,
        userId: payer.userId, projectId: payer.project.id, runId: calls.runId, seq: calls.nextSeq(),
      }).catch(() => null)
      : null;
    return {
      path, hash: hashes.get(path) ?? "", kinds,
      explanation: words?.explanation ?? null, uncertain: words?.uncertain ?? false,
    };
  });
}

/**
 * The whole reading of one commit, from its file list to its findings. A file
 * whose change was judged at an earlier commit keeps that verdict.
 */
async function readChange(pr: PullRequestRow, target: LinkedRepository, projects: readonly SecurityProject[],
  change: { authorAccountId: string | null; changedFiles?: number }): Promise<SecurityScanResult> {
  const call = { token: target.token, repoFullName: target.repoFullName, number: pr.number };
  const listed = await forgeFor(target).listPullRequestFiles(call);
  const { readable, unreadable } = selectCodeFiles(listed.files);
  // Past the forge's own limit nobody says which files are missing: they count, code or not.
  const unlisted = listed.truncated ? Math.max(1, (change.changedFiles ?? 0) - listed.files.length) : 0;
  if (readable.length === 0 && unreadable.length === 0 && unlisted === 0) {
    return { state: "skipped", skipReason: "no_code" };
  }
  if (readable.length === 0) return { state: "done", missedFiles: unreadable.length + unlisted };

  const payer = await chooseSecurityPayer({
    provider: target.provider, projects, authorAccountId: change.authorAccountId,
  });
  if (!payer.ok) return { state: "skipped", skipReason: payer.reason };
  const limits = await loadPrSecurityLimits();
  const hashes = new Map(readable.map((file) => [file.filename, patchDigest(file.patch)]));
  const basis = await verdictBasis(payer.route, limits.threshold);
  const judged = alreadyJudged((await readSecurityScan(pr.id))?.content, basis, hashes);
  const toRead = readable.filter((file) => !judged.paths.has(file.filename));
  // A commit that brings nothing new to read costs nothing, so it does not count.
  if (toRead.length > 0 && !(await claimSecurityScanRun({
    provider: target.provider, repoFullName: target.repoFullName, number: pr.number, byMember: payer.authorIsMember,
  }))) {
    return { state: "skipped", skipReason: "limited" };
  }

  const { batches, missed } = planSecurityBatches(toRead, limits);
  const calls = new ScanCalls(payer);
  const answered = await mapWithConcurrency(batches, BATCH_CONCURRENCY, async (batch: SecurityBatch) => ({
    batch, answers: await calls.ask(buildPrSecuritySpec(batch)),
  }));
  const owner = { projectId: payer.project.id, payerId: payer.userId };
  if (answered.length > 0 && answered.every(({ answers }) => answers === null)) return { state: "failed", ...owner };

  const missedFiles = new Set([...missed, ...answered.flatMap(({ batch, answers }) =>
    answers ? [] : batch.map((piece) => piece.filename))]);
  const found = new Map<string, FlaggedFile>();
  const unsure = new Set<string>();
  for (const { batch, answers } of answered) {
    const flagged = answers ? flaggedBatch(batch, answers, limits.threshold) : null;
    if (!flagged) continue;
    const located = await locate(calls, flagged, limits.threshold);
    for (const [path, kinds] of located.kinds) addFlag(found, path, kinds, flagged);
    for (const path of located.unsure) unsure.add(path);
  }
  // Past the list's limit a file is neither shown nor clear: it counts as not scanned.
  // What this commit brings comes first.
  const fresh = [...found.values()].slice(0, MAX_FINDINGS);
  const kept = judged.findings.slice(0, MAX_FINDINGS - fresh.length);
  const shown = new Set([...fresh, ...kept].map((finding) => finding.path));
  for (const path of [...found.keys(), ...judged.findings.map((finding) => finding.path)]) {
    if (!shown.has(path)) missedFiles.add(path);
  }
  const findings = [...await explain(calls, fresh, hashes), ...kept];
  // A finding without words is read again: its explanation failed, or came after the limit.
  for (const finding of findings) if (finding.explanation === null && !finding.uncertain) unsure.add(finding.path);
  return {
    state: "done", ...owner,
    scannedFiles: readable.length - missedFiles.size,
    missedFiles: missedFiles.size + unreadable.length + unlisted,
    findings,
    basis,
    read: [...hashes].filter(([path]) => !missedFiles.has(path) && !unsure.has(path))
      .map(([path, hash]) => changeDigest(path, hash)),
    hashes,
  };
}

/** Takes the pull request's row for a scan of its current commit. Null when there is nothing to scan. */
async function claimScan(pr: PullRequestRow): Promise<(() => Promise<void>) | null> {
  if (pr.state !== "open") return null;
  const projects = await securityProjects(pr);
  if (projects.length === 0) return null;
  const target = await linkedTarget(pr, projects);
  if (!target) return null;
  // The forge's own word, just before: the event may be late, or the pull
  // request closed or turned back to a draft since.
  const fresh = await forgeFor(target).getPullRequest({
    token: target.token, repoFullName: target.repoFullName, number: pr.number,
  });
  if (fresh.state !== "open" || fresh.draft || fresh.merged || !fresh.headSha) return null;

  const runId = await claimSecurityScan(pr.id, fresh.headSha);
  if (!runId) return null;
  broadcastPrChanged(pr.id, ["security"]);
  return () => runScan(pr, runId, target, projects, {
    authorAccountId: fresh.authorAccountId ?? null, changedFiles: fresh.changedFiles,
  });
}

async function runScan(pr: PullRequestRow, runId: string, target: LinkedRepository, projects: readonly SecurityProject[],
  change: { authorAccountId: string | null; changedFiles?: number }): Promise<void> {
  let result: SecurityScanResult;
  try {
    result = await readChange(pr, target, projects, change);
  } catch (error) {
    console.error("[pr-security] scan_failed", error instanceof Error ? error.name : "unknown");
    result = { state: "failed" };
  }
  if (!(await finishSecurityScan(pr.id, runId, result))) return;
  broadcastPrChanged(pr.id, ["security"]);
  // Auto-fix waits for the scan before it calls a pull request healthy.
  const current = await findPullRequest(pr.id);
  if (current) await checkCodeAutoFix([current]);
}

/**
 * Starts the scan of a pull request's current commit when it has none, and
 * returns the work left to run off the response. Null when there is nothing
 * to scan or another scan has it.
 */
export async function startPullRequestSecurityScan(pr: PullRequestRow): Promise<(() => Promise<void>) | null> {
  const run = await claimScan(pr);
  return run && (() => runAsBackgroundAiWork(run));
}

/**
 * Scans the current commit of an open pull request, once. Best effort: it
 * never throws, and does nothing when no linked project runs the scan.
 */
export async function scanPullRequestSecurity(pr: PullRequestRow): Promise<void> {
  try {
    await (await startPullRequestSecurityScan(pr))?.();
  } catch (error) {
    console.error("[pr-security] scan_unavailable", error instanceof Error ? error.name : "unknown");
  }
}
