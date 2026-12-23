import "server-only";

import type { Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import type { MessageKey, Namespace } from "@/lib/i18n-keys";
import { loadShareFonts, type FontMetrics } from "./fonts";

/** What a card reads: the texts of its language and the width of the fonts. */
export interface ShareCopy {
  text: (key: MessageKey<"ShareImage">, values?: Record<string, string>) => string;
  /** A label the app already has, so an image and its page never disagree. */
  app: <N extends Namespace>(namespace: N, key: MessageKey<N>) => string;
  /** A day without its year, such as "December 16". */
  day: (month: number, day: number) => string;
  minutes: (count: number) => string;
  display: FontMetrics;
  mono: FontMetrics;
}

/**
 * The titles keep their tags (`<accent>…</accent>`), which mark the pills of the
 * headline, so the messages are read raw rather than through the formatter.
 */
export async function shareCopy(locale: Locale): Promise<ShareCopy> {
  const [messages, { display, mono }] = await Promise.all([loadMessages(locale), loadShareFonts()]);
  const read = (namespace: string, key: string): string => {
    const value = (messages as Record<string, Record<string, unknown>>)[namespace]?.[key];
    if (typeof value !== "string") throw new Error(`Sharing image text missing in ${locale}: ${namespace}.${key}`);
    return value;
  };
  return {
    text: (key, values = {}) =>
      Object.entries(values).reduce((text, [name, value]) => text.replace(`{${name}}`, value), read("ShareImage", key)),
    app: (namespace, key) => read(namespace, key as string),
    day: (month, day) =>
      new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(Date.UTC(2026, month - 1, day)),
    minutes: (count) =>
      new Intl.NumberFormat(locale, { style: "unit", unit: "minute", unitDisplay: "short" }).format(count).replace(/\s/g, " "),
    display,
    mono,
  };
}
