import "server-only";

import { getTranslations } from "next-intl/server";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { claimNumoNote, releaseNumoNote } from "@/lib/server/numo/note-claims";
import { sendNumoNote } from "@/lib/server/numo-notes";
import { getUsageForecast } from "@/lib/server/usage-analytics";
import { getServiceClient } from "@/lib/supabase-service";

/**
 * One note in the inbox, once per usage period, when the AI budget is on
 * track to run out before it resets (MIN-1354). It says when, never how much
 * money: usage is a share of the budget everywhere in the app.
 */

/** Under this share of the budget, a forecast reads too much into a busy day. */
export const FORECAST_NOTE_FROM_PERCENT = 20;

/** How long this process waits before it forecasts the same account again. */
const LOOK_AGAIN_MS = 6 * 60 * 60_000;
const LOOKED_MAX = 5_000;
const looked = new Map<string, number>();

export async function noteUsageForecast(input: {
  userId: string;
  /** Percent of the budget used so far, already read by the caller. */
  usedPercent: number;
  /** When the usage period began: one note per period. */
  periodStart: string;
}, now = new Date()): Promise<"sent" | "skipped"> {
  const { userId, usedPercent } = input;
  if (usedPercent < FORECAST_NOTE_FROM_PERCENT) return "skipped";
  if ((looked.get(userId) ?? 0) > now.getTime()) return "skipped";
  if (looked.size >= LOOKED_MAX) looked.clear();
  looked.set(userId, now.getTime() + LOOK_AGAIN_MS);

  const forecast = await getUsageForecast(userId);
  if (forecast?.status !== "short" || !forecast.runsOutAt) return "skipped";

  const service = getServiceClient();
  const claim = { userId, kind: "budget" as const, since: new Date(input.periodStart) };
  if (!(await claimNumoNote(service, { ...claim, limit: 1 }))) return "skipped";

  const { data } = await service.auth.admin.getUserById(userId);
  const stored = data?.user?.user_metadata?.locale;
  const locale: Locale = locales.includes(stored as Locale) ? stored as Locale : defaultLocale;
  const t = await getTranslations({ locale, namespace: "Billing" });
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(forecast.runsOutAt));
  const result = await sendNumoNote({
    service, userId, projectId: null, link: null, dedupe: false,
    title: t("forecastNoteTitle"),
    body: t("forecastShort", { date, days: forecast.daysShort }),
  });
  if (!result.ok) await releaseNumoNote(service, claim);
  return result.ok && result.delivered ? "sent" : "skipped";
}

/** Tests only: forget what this process looked at. */
export function resetUsageForecastMemo(): void {
  looked.clear();
}
