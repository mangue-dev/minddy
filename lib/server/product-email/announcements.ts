import "server-only";

import { z } from "zod";

import { getServiceClient } from "@/lib/supabase-service";
import type { Locale } from "@/i18n/config";

import { productEmailEnabled, productEmailOrigin } from "./config";
import { deliverOnce } from "./deliveries";
import { renderProductEmail, type RenderedProductEmail } from "./layout";
import { emailLocale, productEmailFooter, unsubscribeLinks } from "./recipient";
import { sendProductEmail } from "./send";

/**
 * Product announcements (MIN-1217): an administrator writes one, in English
 * and in any other supported language, and minddy sends it to every account
 * subscribed to announcements, in the account's language when the
 * announcement has it, in English otherwise.
 *
 * Its `id` is its dedupe key, so sending the same announcement again only
 * reaches the accounts it has not reached yet: a run stopped by its time
 * budget is resumed by sending it again.
 */

const text = (max: number) => z.string().trim().min(1).max(max);
const localized = (max: number) => z.object({
  en: text(max),
  fr: text(max).optional(),
  de: text(max).optional(),
  "pt-BR": text(max).optional(),
  it: text(max).optional(),
  es: text(max).optional(),
}).strict();

export const announcementSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{2,63}$/, "id: 3 to 64 lowercase letters, digits or hyphens"),
  subject: localized(150),
  /** Paragraphs separated by a blank line. Plain text: no HTML, no Markdown. */
  body: localized(5_000),
  link: z.object({
    url: z.string().url().refine((url) => url.startsWith("https://") || url.startsWith("http://"), "link.url must be http(s)"),
    label: localized(60),
  }).strict().optional(),
}).strict();

export type Announcement = z.infer<typeof announcementSchema>;

function pick(text: Partial<Record<Locale, string>> & { en: string }, locale: Locale): string {
  return text[locale] ?? text.en;
}

export async function renderAnnouncementEmail(params: {
  announcement: Announcement;
  userId: string;
  locale: Locale;
  origin?: string;
}): Promise<RenderedProductEmail & { oneClickUnsubscribeUrl: string }> {
  const { announcement, locale } = params;
  const origin = params.origin ?? productEmailOrigin();
  const links = unsubscribeLinks(params.userId, "announcements", origin);
  const paragraphs = pick(announcement.body, locale).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const subject = pick(announcement.subject, locale);
  const rendered = renderProductEmail({
    locale,
    origin,
    subject,
    preheader: paragraphs[0] ?? subject,
    title: subject,
    paragraphs,
    cta: announcement.link ? { label: pick(announcement.link.label, locale), href: announcement.link.url } : undefined,
    footer: await productEmailFooter(locale, "announcements", links, origin),
  });
  return { ...rendered, oneClickUnsubscribeUrl: links.oneClick };
}

interface RecipientRow {
  user_id: string;
  email: string;
  locale: string | null;
}

const PAGE = 200;

async function recipientPage(dedupeKey: string, after: string | null): Promise<RecipientRow[] | null> {
  const { data, error } = await getServiceClient().rpc("product_email_announcement_recipients", {
    p_dedupe_key: dedupeKey,
    p_after: after,
    p_limit: PAGE,
  });
  if (error) {
    console.error("[product-email] announcement_recipients_failed", { code: error.code });
    return null;
  }
  return (data ?? []) as RecipientRow[];
}

export function announcementDedupeKey(id: string): string {
  return `announcement:${id}`;
}

/** How many accounts the announcement would reach now; null when unreadable. */
export async function countAnnouncementRecipients(id: string): Promise<number | null> {
  const key = announcementDedupeKey(id);
  let total = 0;
  let after: string | null = null;
  for (;;) {
    const page = await recipientPage(key, after);
    if (!page) return null;
    total += page.length;
    if (page.length < PAGE) return total;
    after = page[page.length - 1].user_id;
  }
}

export interface AnnouncementRunResult {
  sent: number;
  failed: number;
  /** False when the time budget ran out first: send the announcement again to go on. */
  done: boolean;
}

export async function sendAnnouncement(announcement: Announcement, deadline: number): Promise<AnnouncementRunResult | null> {
  if (!productEmailEnabled()) return null;
  const service = getServiceClient();
  const key = announcementDedupeKey(announcement.id);
  const result: AnnouncementRunResult = { sent: 0, failed: 0, done: false };
  let after: string | null = null;
  for (;;) {
    const page = await recipientPage(key, after);
    if (!page) return result;
    for (const row of page) {
      if (Date.now() > deadline) return result;
      const outcome = await deliverOnce(
        service,
        { userId: row.user_id, category: "announcements", kind: "announcement", dedupeKey: key },
        async () => {
          const email = await renderAnnouncementEmail({ announcement, userId: row.user_id, locale: emailLocale(row.locale) });
          return sendProductEmail({ to: row.email, ...email });
        },
      );
      if (outcome === "sent") result.sent += 1;
      if (outcome === "failed") result.failed += 1;
    }
    if (page.length < PAGE) {
      result.done = true;
      return result;
    }
    after = page[page.length - 1].user_id;
  }
}
