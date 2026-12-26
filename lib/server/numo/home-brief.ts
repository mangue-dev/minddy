import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createTranslator } from "next-intl";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import type englishCatalog from "@/messages/en.json";
import { displayName } from "@/lib/display-name";
import { mentionLinks, mentionMarkdown, mentionTargetKey } from "@/lib/mention-link";
import { resolveNumoBackgroundEnabled } from "@/lib/numo-background";
import { afterOrNow } from "@/lib/server/after-safe";
import { forcedToolCall } from "@/lib/server/feedback/forced-tool-call";
import { hiddenProjectIdSet } from "@/lib/server/hidden-projects";
import { issueStore } from "@/lib/server/issue-store";
import {
  markdownForReader,
  resolvedMentionsForReader,
  UNAVAILABLE_MENTION_LABEL,
} from "@/lib/server/mention-access";
import { resolveConfiguredModel } from "@/lib/server/model-config";
import { accessibleProjectIds } from "@/lib/server/project-access";
import { hasUsageBudget } from "@/lib/server/usage";
import { getUsageForecast } from "@/lib/server/usage-analytics";
import { getServiceClient } from "@/lib/supabase-service";
import { getLatestHomeBrief, writeHomeBrief } from "./home-brief-content";
import {
  buildHomeBriefSystemPrompt,
  buildHomeBriefUserMessage,
  HOME_BRIEF_TOOL,
  homeBriefDigest,
  homeBriefParameters,
  homeBriefReadableRoutineIds,
  homeBriefRecordClosed,
  homeBriefRecordRefs,
  homeBriefRecordStates,
  homeBriefUsage,
  homeBriefUsageKey,
  sanitizeHomeBrief,
  selectHomeBriefEntries,
  type HomeBriefEntry,
  type HomeBriefMemory,
  type HomeBriefRecord,
  type HomeBriefRecordType,
} from "./home-brief-prompt";
import {
  listOpenJournalEntries,
  listUnseenJournalEntries,
  type NumoJournalEntry,
} from "./journal-content";
import { listNumoMemories } from "./memory-content";
import { routineLatestRuns } from "./routine-latest-runs";

/**
 * Numo's word on the home page (MIN-930): rewritten in the background after a
 * Numo turn that wrote or closed a journal entry, or when the AI budget's
 * forecast changes (MIN-946), so the home page is current before the user
 * opens it. One short call (`home_brief_model`) reads the
 * journal's open entries, the closed ones the user has not seen, and their
 * memories, and returns the text and up to four suggestions. Each rewrite is
 * a new version (`home-brief-content.ts`); opening the home page reads the
 * latest one and costs nothing.
 *
 * An entry says what was true when Numo wrote it (MIN-1092): the call also
 * reads the current state of every issue and pull request the entries cite,
 * and an entry the user has seen whose records are all closed now is left
 * out. The digest stored with the word covers the state of the records the
 * word cites, so Home hides it and asks for a rewrite once one of them moves.
 *
 * Nothing is written, and nothing is paid for, when:
 * - background Numo (or its memory) is switched off;
 * - the journal holds nothing open or unseen and the budget is not on track
 *   to run out before it resets: the home page then shows no word at all;
 * - the entries the word would cover are the ones the latest version already
 *   covers, in the same state;
 * - the user has no budget left, or no AI provider answers (an instance
 *   without AI configured): the home page keeps the greeting alone.
 */

export type HomeBriefOutcome =
  | "switched_off"
  | "empty"
  | "unchanged"
  | "budget_exhausted"
  | "no_answer"
  | "written";

const DAY_MS = 86_400_000;

/**
 * Output ceiling of the call, reasoning included (MIN-1339). The light tier
 * may be a model that cannot turn its reasoning off: on this prompt, at low
 * effort, such models spend up to about 2,600 tokens reasoning before a 250 to
 * 500 token answer. At 1,024 nearly every call was cut off, paid for and lost.
 * Only generated tokens are billed, so the room left costs nothing.
 */
const HOME_BRIEF_MAX_TOKENS = 8_192;
/** Goes with the ceiling: about 8,192 tokens at 150 tokens per second. Nobody waits on this call. */
const HOME_BRIEF_TIMEOUT_MS = 60_000;

function localeOf(metadata: Record<string, unknown>): Locale {
  return locales.includes(metadata.locale as Locale) ? metadata.locale as Locale : defaultLocale;
}

function age(createdAt: string, now: Date): string {
  const days = Math.floor((now.getTime() - Date.parse(createdAt)) / DAY_MS);
  if (!Number.isFinite(days) || days <= 0) return "today";
  return days === 1 ? "1 day ago" : `${days} days ago`;
}

/** The open entries and the unseen closed ones, each once, newest first. */
function mergeEntries(open: NumoJournalEntry[], unseen: NumoJournalEntry[]): NumoJournalEntry[] {
  const byId = new Map<string, NumoJournalEntry>();
  for (const entry of [...open, ...unseen]) byId.set(entry.id, entry);
  return [...byId.values()].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

type RecordRef = { type: HomeBriefRecordType; id: string };
const recordKey = (ref: RecordRef) => `${ref.type}:${ref.id}`;

/**
 * The state of each record `refs` names, as this reader may see it, reading
 * only those `known` does not hold yet; read ones are added to `known`. A
 * routine's state is its latest run (MIN-1156), read for the routines the
 * reader may open.
 */
async function recordStates(userId: string, refs: readonly RecordRef[], service: SupabaseClient,
  known: Map<string, HomeBriefRecord>): Promise<HomeBriefRecord[]> {
  const missing = refs.filter((ref) => !known.has(recordKey(ref)));
  if (missing.length) {
    const resolved = await resolvedMentionsForReader(userId, missing, service);
    const routineIds = homeBriefReadableRoutineIds(missing, resolved);
    const runs = routineIds.length ? await routineLatestRuns(service, routineIds) : null;
    for (const record of homeBriefRecordStates(missing, resolved, runs)) known.set(recordKey(record), record);
  }
  return refs.map((ref) => known.get(recordKey(ref))!);
}

/**
 * Which of these issues, all readable by the user, have a plan: a memory may
 * ask Numo to leave the ones without one out. Best effort: a failed read
 * leaves the plan unknown.
 */
async function issuesWithPlan(service: SupabaseClient, userId: string,
  ids: readonly string[]): Promise<Set<string> | null> {
  if (ids.length === 0) return new Set();
  try {
    const { data, error } = await issueStore(service, userId).select("id, project_id, plan")
      .in("id", [...ids]).is("deleted_at", null);
    if (error) return null;
    return new Set((data ?? []).flatMap((row: Record<string, unknown>) =>
      typeof row.plan === "string" && row.plan.trim() ? [row.id as string] : []));
  } catch {
    return null;
  }
}

/** Two of the greetings the home page may show, so the model knows what is already said. */
async function greetingsFor(locale: Locale, name: string): Promise<string[]> {
  // Typed as the English catalog, so the greetings' placeholders are known.
  const messages = await loadMessages(locale) as unknown as typeof englishCatalog;
  const t = createTranslator({ locale, messages, namespace: "Home" });
  return name
    ? [t("greetMorning", { name }), t("greetEvening", { name })]
    : [t("greetMorningNoName"), t("greetEveningNoName")];
}

/** The name the home page greets the user with (`app/(app)/home/page.tsx`). */
function greetedName(metadata: Record<string, unknown>, email: string | null): string {
  const text = (key: string) => typeof metadata[key] === "string" ? metadata[key] as string : "";
  return displayName({
    full_name: text("display_name") || text("full_name") || text("name") || null,
    email,
  }, "");
}

export async function rewriteHomeBrief(userId: string,
  service: SupabaseClient = getServiceClient(), now = new Date()): Promise<HomeBriefOutcome> {
  const { data: account, error } = await service.auth.admin.getUserById(userId);
  if (error) throw new Error("Unable to read the account for Numo's home brief");
  const metadata = (account?.user?.user_metadata ?? {}) as Record<string, unknown>;
  if (!resolveNumoBackgroundEnabled(metadata)) return "switched_off";

  const [open, unseen] = await Promise.all([
    listOpenJournalEntries(service, userId),
    listUnseenJournalEntries(service, userId),
  ]);
  // The budget warning is best effort: a failed read leaves it out.
  const usage = homeBriefUsage(await getUsageForecast(userId).catch(() => null));
  const merged = mergeEntries(open, unseen);
  const projectIds = [...new Set(merged.flatMap((entry) => entry.project_id ? [entry.project_id] : []))];
  const visible = projectIds.length ? await accessibleProjectIds(userId, projectIds) : new Set<string>();
  // The home page never brings up a project the user hid (MIN-1016): its
  // entries and memories stay out of the word.
  const hidden = await hiddenProjectIdSet(service, userId);
  for (const id of hidden) visible.delete(id);
  const candidates = merged.filter((entry) => entry.project_id === null || visible.has(entry.project_id));
  // What the entries cite, as it is now (MIN-1092).
  const recordsNow = new Map<string, HomeBriefRecord>();
  const citedBy = new Map(candidates.map((entry) => [entry.id, homeBriefRecordRefs(entry.content)]));
  await recordStates(userId, [...new Map([...citedBy.values()].flat()
    .map((ref) => [recordKey(ref), ref])).values()], service, recordsNow);
  const planned = await issuesWithPlan(service, userId, [...recordsNow.values()]
    .filter((record) => record.type === "issue" && record.state !== null).map((record) => record.id));
  if (planned) {
    for (const record of recordsNow.values()) {
      if (record.type === "issue" && record.state !== null) record.hasPlan = planned.has(record.id);
    }
  }
  const entries = selectHomeBriefEntries(candidates
    .map((entry): HomeBriefEntry & { conversationId: string | null; createdAt: string } => {
      const records = (citedBy.get(entry.id) ?? []).map((ref) => recordsNow.get(recordKey(ref))!);
      return {
        id: entry.id,
        age: age(entry.created_at, now),
        state: entry.closed_at ? "settled" : "open",
        seen: entry.seen_at !== null,
        project: entry.project_id ? mentionMarkdown("project", entry.project_id) : null,
        text: entry.content,
        closedReason: entry.closed_reason,
        ...(records.length ? { records, writtenOn: entry.created_at.slice(0, 10) } : {}),
        conversationId: entry.source_conversation_id,
        createdAt: entry.created_at,
      };
    })
    // Known to the user, and everything it waited on is closed since: there
    // is nothing left to say about it, and no model call to trust with that.
    .filter((entry) => !(entry.seen && entry.records?.length &&
      entry.records.every(homeBriefRecordClosed))));
  if (entries.length === 0 && !usage) return "empty";

  const usageKey = homeBriefUsageKey(usage);
  const latest = await getLatestHomeBrief(service, userId);
  if (latest) {
    const cited = await recordStates(userId, homeBriefRecordRefs(latest.content), service, recordsNow);
    if (homeBriefDigest(entries, usageKey, cited) === latest.journal_digest) return "unchanged";
  }
  if (!(await hasUsageBudget(userId, "assistant", "home_brief_model"))) {
    console.warn("[numo-home-brief] skipped: budget_exhausted");
    return "budget_exhausted";
  }

  const stored = await listNumoMemories(service, userId).catch(() => []);
  const memoryProjects = [...new Set(stored.flatMap((memory) =>
    memory.project_id && !visible.has(memory.project_id) && !hidden.has(memory.project_id)
      ? [memory.project_id] : []))];
  if (memoryProjects.length) {
    for (const id of await accessibleProjectIds(userId, memoryProjects)) visible.add(id);
  }
  const memories: HomeBriefMemory[] = stored
    .filter((memory) => memory.project_id === null || visible.has(memory.project_id))
    .map((memory) => ({
      scope: memory.project_id ? `project ${mentionMarkdown("project", memory.project_id)}` : "all projects",
      text: memory.content,
    }));
  const name = greetedName(metadata, account?.user?.email ?? null);
  const locale = localeOf(metadata);
  const rawMessage = buildHomeBriefUserMessage({ name: name || null, entries, memories, usage });
  // Stored mentions carry no label: give them the one the user may see, so
  // the model knows what each record is and copies a complete link.
  // A record the user may not see (labelled "unavailable") is never one the
  // word may point to; without the relabeling, no link is trusted at all.
  const relabeled = await markdownForReader(userId, rawMessage, service).catch(() => null);
  const message = relabeled ?? rawMessage;
  const known = new Set(relabeled === null ? [] : mentionLinks(relabeled)
    .filter((link) => link.label !== UNAVAILABLE_MENTION_LABEL)
    .map((link) => mentionTargetKey(link.type, link.id, link.meta)));

  const { model } = await resolveConfiguredModel("home_brief_model").catch(() => ({ model: null }));
  if (!model) return "no_answer";
  const args = await forcedToolCall(
    model,
    buildHomeBriefSystemPrompt({ locale, greetings: await greetingsFor(locale, name) }),
    message,
    HOME_BRIEF_TOOL,
    homeBriefParameters(),
    {
      xTitle: "minddy Numo home brief",
      logPrefix: "[numo-home-brief]",
      modelKey: "home_brief_model",
      maxTokens: HOME_BRIEF_MAX_TOKENS,
      reasoning: "low",
      preferNonReasoning: true,
      timeoutMs: HOME_BRIEF_TIMEOUT_MS,
      record: { feature: "numo_home_brief", billTo: { userId } },
    },
  );
  const brief = args ? sanitizeHomeBrief(args, { name: name || null, knownMentions: known }) : null;
  if (!brief) return "no_answer";
  const digest = homeBriefDigest(entries, usageKey,
    await recordStates(userId, homeBriefRecordRefs(brief.content), service, recordsNow));

  // The conversation that wrote the newest covered entry, kept with the
  // version for reference; the home page links to none.
  const newest = [...entries].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .find((entry) => entry.conversationId);
  await writeHomeBrief(service, userId, {
    content: brief.content,
    suggestions: brief.suggestions,
    journalEntryIds: entries.map((entry) => entry.id),
    journalDigest: digest,
    conversationId: newest?.conversationId ?? null,
  });
  return "written";
}

/**
 * Rewrite the word after the response, best effort: called at the end of a
 * Numo turn that changed the journal. A failure leaves the previous version,
 * and the next change tries again.
 */
export function scheduleHomeBriefRewrite(userId: string): void {
  afterOrNow(async () => {
    try {
      const outcome = await rewriteHomeBrief(userId);
      if (outcome === "written") console.info("[numo-home-brief] written");
    } catch (error) {
      console.error("[numo-home-brief] rewrite_failed:", (error as Error).name);
    }
  });
}
