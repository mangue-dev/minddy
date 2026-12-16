import { NextResponse, type NextRequest } from "next/server";
import { resolveNumoBackgroundEnabled } from "@/lib/numo-background";
import { getAuthedUser } from "@/lib/server/api-auth";
import { mentionLinks } from "@/lib/mention-link";
import {
  MAX_MENTION_REFS,
  mentionKey,
  readResultForReader,
  resolvedMentionsForReader,
  type MentionRef,
} from "@/lib/server/mention-access";
import { scheduleHomeBriefRewrite } from "@/lib/server/numo/home-brief";
import { getHomeBriefEntryIds, getLatestHomeBrief } from "@/lib/server/numo/home-brief-content";
import {
  homeBriefCoverage,
  homeBriefReadableRoutineIds,
  homeBriefRecordRefs,
  homeBriefRecordStates,
  homeBriefUsage,
  homeBriefUsageKey,
} from "@/lib/server/numo/home-brief-prompt";
import { routineLatestRuns } from "@/lib/server/numo/routine-latest-runs";
import { getUsageForecast } from "@/lib/server/usage-analytics";
import {
  isJournalUuid,
  listJournalEntryStates,
  markJournalEntriesSeen,
} from "@/lib/server/numo/journal-content";
import { getServiceClient } from "@/lib/supabase-service";
import { aiConsentRefusal } from "@/lib/server/ai-consent";

/**
 * GET /api/home/brief — Numo's word on the home page (MIN-930): the latest
 * version Numo wrote in the background, with its suggestions. Reading it
 * never calls a model itself.
 *
 * The word is shown only while it still tells the truth about the journal
 * entries it covers (read without their text):
 * - an entry it covers changed state or left (closed, deleted): it is
 *   outdated, Home shows none and a rewrite is scheduled;
 * - none of its entries is open or unseen any more: there is nothing to say;
 * - news it gave about a settled entry was seen a while ago: it is still
 *   shown, and a rewrite that leaves that news out is scheduled;
 * - the AI budget's forecast changed (MIN-946): the budget is now on track to
 *   run out before it resets, on another day, or no longer is. The word is
 *   outdated, and a rewrite that says so is scheduled, even when Numo has
 *   written no word yet;
 * - an issue or pull request the word cites changed state, or the reader may
 *   no longer open it (MIN-1092): a ticket done, a pull request merged since.
 *   The word is outdated, Home shows none and a rewrite is scheduled. The
 *   states come from the mentions resolved for the pills, at no extra read;
 * - a routine the word cites ran since, or its latest run cannot be read
 *   (MIN-1156): the word may report a failure a later run settled. It is
 *   outdated the same way. Only a word that cites a routine pays this read.
 *
 * `brief: null` also when background Numo is switched off or Numo has
 * written nothing yet (no AI configured, or no journal entry so far).
 *
 * `mentions` answers, for this reader, the mentions the word makes, as
 * `POST /api/mentions/resolve` would (MIN-1006): Home shows the word with its
 * pills already named, without a second round trip after this one.
 */

/** A version this recent may still be followed by the rewrite its turn scheduled. */
const REWRITE_GRACE_MS = 2 * 60_000;
/** Settled news seen this long ago no longer belongs in the word. */
const SETTLED_NEWS_TTL_MS = 10 * 60_000;

export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  if (!resolveNumoBackgroundEnabled(auth.user.user_metadata as Record<string, unknown>)) {
    return NextResponse.json({ brief: null });
  }
  const userId = auth.user.id;
  const service = getServiceClient();
  try {
    const [brief, forecast] = await Promise.all([
      getLatestHomeBrief(service, userId),
      getUsageForecast(userId).catch(() => null),
    ]);
    const usageKey = homeBriefUsageKey(homeBriefUsage(forecast));
    if (!brief) {
      if (usageKey) scheduleHomeBriefRewrite(userId);
      return NextResponse.json({ brief: null });
    }
    // A failed resolution fails the read: without the cited records' states,
    // nothing tells whether the word is still true.
    const [states, mentions] = await Promise.all([
      listJournalEntryStates(service, userId, brief.journal_entry_ids),
      resolvedMentionsForReader(userId, wordMentionRefs(brief.content), service),
    ]);
    // A routine the word cites is checked against its latest run (MIN-1156):
    // a run since the word was written makes it outdated.
    const refs = homeBriefRecordRefs(brief.content);
    const routineIds = homeBriefReadableRoutineIds(refs, mentions);
    const runs = routineIds.length ? await routineLatestRuns(service, routineIds) : null;
    const records = homeBriefRecordStates(refs, mentions, runs);
    const coverage = homeBriefCoverage(brief, states, Date.now(), SETTLED_NEWS_TTL_MS, usageKey, records);
    const settled = Date.now() - Date.parse(brief.generated_at) > REWRITE_GRACE_MS;
    if (coverage !== "current" && coverage !== "empty" && settled) scheduleHomeBriefRewrite(userId);
    if (coverage === "outdated" || coverage === "empty") return NextResponse.json({ brief: null });

    // A suggestion fills the composer: its mentions carry the name this
    // reader may see, so they become pills there (stored without names).
    const suggestions = await readResultForReader(userId, brief.suggestions, service)
      .catch(() => brief.suggestions);
    return NextResponse.json({
      brief: {
        id: brief.id,
        content: brief.content,
        suggestions,
        generated_at: brief.generated_at,
        mentions,
      },
    });
  } catch {
    return NextResponse.json({ error: "Could not load Numo's word" }, { status: 503 });
  }
}

/**
 * The targets the word mentions, once each, as the pills ask for them: only
 * a skill keeps its metadata, the project that holds it.
 */
function wordMentionRefs(content: string): MentionRef[] {
  const refs = new Map<string, MentionRef>();
  for (const { type, id, meta } of mentionLinks(content)) {
    const ref: MentionRef = type === "skill" && meta?.project ? { type, id, meta: { project: meta.project } } : { type, id };
    refs.set(mentionKey(ref), ref);
    if (refs.size >= MAX_MENTION_REFS) break;
  }
  return [...refs.values()];
}

/**
 * POST /api/home/brief `{ seen: <brief id> }` — the home page showed this
 * version: the journal entries it covers are marked seen.
 */
export async function POST(request: NextRequest) {
  // The mobile app asks before any AI work (MIN-907, guideline 5.1.2(i)).
  const consentRefusal = await aiConsentRefusal();
  if (consentRefusal) return consentRefusal;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const body = await request.json().catch(() => null) as { seen?: unknown } | null;
  const id = body?.seen;
  if (!isJournalUuid(id)) {
    return NextResponse.json({ error: "Expected { seen: <brief id> }" }, { status: 400 });
  }
  const service = getServiceClient();
  try {
    const entryIds = await getHomeBriefEntryIds(service, auth.user.id, id);
    if (!entryIds) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ seen: await markJournalEntriesSeen(service, auth.user.id, entryIds) });
  } catch {
    return NextResponse.json({ error: "Could not update Numo's journal" }, { status: 503 });
  }
}
