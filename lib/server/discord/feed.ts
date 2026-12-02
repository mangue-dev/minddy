import "server-only";

import { after } from "next/server";
import { createTranslator } from "next-intl";
import type { SupabaseClient } from "@supabase/supabase-js";
import { issueHref } from "@/lib/app-urls";
import { isStatus } from "@/lib/issue-validation";
import type { DiscordFeedEvent } from "@/lib/discord";
import { canonicalAppOrigin } from "@/lib/server/app-origin";
import type { EventRow } from "@/lib/server/issue-events";
import { issueStore } from "@/lib/server/issue-store";
import { pushMessages, toPushLocale } from "@/lib/server/push/payload";
import { isDiscordConfigured, postDiscordMessage } from "./api";
import { readPostableDiscordLinks, recordDiscordPost } from "./link-store";
import { buildDiscordIssueMessage } from "./message";

/**
 * Posts issue activity to the Discord channel a project is linked to
 * (MIN-948). Plugged into `insertEvents`, next to the outbound webhooks, and
 * run after the response: a slow Discord never delays a save.
 *
 * Best-effort. A channel Discord refuses is marked disconnected and receives
 * nothing more until its owner picks a channel again.
 */

interface Hit {
  issueId: string;
  event: DiscordFeedEvent;
  from: string | null;
  to: string | null;
}

function mapRow(row: EventRow): Hit | null {
  if (!row.issue_id) return null;
  if (row.type === "created") {
    return { issueId: row.issue_id, event: "issue.created", from: null, to: null };
  }
  if (row.type === "updated" && row.field === "status") {
    return {
      issueId: row.issue_id,
      event: "issue.status_changed",
      from: row.from_value ?? null,
      to: row.to_value ?? null,
    };
  }
  return null;
}

async function postDiscordFeed(
  service: SupabaseClient,
  hits: Hit[],
): Promise<void> {
  const issueIds = [...new Set(hits.map((hit) => hit.issueId))];
  const { data: issues } = await issueStore(service)
    .select("id, project_id, number, title")
    .is("deleted_at", null)
    .in("id", issueIds);
  if (!issues?.length) return;
  const issueById = new Map(issues.map((issue) => [issue.id as string, issue]));

  const projectIds = [...new Set(issues.map((issue) => issue.project_id as string))];
  const links = await readPostableDiscordLinks(service, projectIds);
  if (links.length === 0) return;
  const linkByProject = new Map(links.map((link) => [link.projectId, link]));

  const { data: projects } = await service
    .from("projects")
    .select("id, key")
    .in("id", projectIds);
  const keyByProject = new Map(
    (projects ?? []).map((project) => [project.id as string, project.key as string | null]),
  );

  const origin = canonicalAppOrigin();
  const outcomes = new Map<string, "ok" | "failed" | "disconnected">();
  // One channel receives its messages in order; channels do not wait for
  // each other.
  await Promise.all(
    links.map(async (link) => {
      const locale = toPushLocale(link.locale);
      const messages = pushMessages(locale);
      const t = createTranslator({ locale, messages, namespace: "Discord" });
      const status = createTranslator({ locale, messages, namespace: "Status" });
      const label = (value: string | null) =>
        value && isStatus(value) ? status(value) : (value ?? "");
      for (const hit of hits) {
        const issue = issueById.get(hit.issueId);
        if (!issue || linkByProject.get(issue.project_id as string) !== link) continue;
        if (!link.events.includes(hit.event)) continue;
        if (outcomes.get(link.projectId) === "disconnected") break;
        const key = keyByProject.get(link.projectId) ?? null;
        const identifier = key ? `${key}-${issue.number}` : `#${issue.number}`;
        const url = `${origin}${issueHref(
          { id: link.projectId, key },
          { id: issue.id as string, number: issue.number as number, key },
        )}`;
        const outcome = await postDiscordMessage(
          link.channelId,
          buildDiscordIssueMessage({
            event: hit.event,
            identifier,
            title: String(issue.title ?? ""),
            url,
            labels: {
              summary:
                hit.event === "issue.created"
                  ? t("feedCreated")
                  : `${label(hit.from)} → ${label(hit.to)}`,
              open: t("feedOpen"),
            },
          }),
        );
        outcomes.set(link.projectId, outcome);
      }
    }),
  );
  await Promise.all(
    [...outcomes].map(([projectId, outcome]) =>
      recordDiscordPost(service, projectId, outcome),
    ),
  );
}

/**
 * Synchronous no-op when the instance has no Discord application or when no
 * row maps to a posted event; everything else runs after the response.
 */
export function dispatchDiscordForEvents(
  service: SupabaseClient,
  rows: EventRow[],
): void {
  const hits = rows.map(mapRow).filter((hit): hit is Hit => !!hit);
  if (hits.length === 0 || !isDiscordConfigured()) return;

  const run = async () => {
    try {
      await postDiscordFeed(service, hits);
    } catch {
      // Errors can carry issue content; log the fact, not the payload.
      console.error("[discord] feed dispatch failed");
    }
  };
  try {
    after(run);
  } catch {
    // Outside a request (script, cron), start the best-effort dispatch once.
    void run();
  }
}
