import "server-only";

import { getTranslations } from "next-intl/server";

import { SITE_NAME } from "@/lib/site";
import { defaultLocale, supportedLocaleForTag, type Locale } from "@/i18n/config";
import type { ProductEmailCategory } from "@/lib/product-email-prefs";

import type { ProductEmailContent } from "./layout";
import { productEmailOrigin } from "./config";
import { mintUnsubscribeToken } from "./unsubscribe-token";

/** The account's interface language, or English. */
export function emailLocale(tag: unknown): Locale {
  return supportedLocaleForTag(typeof tag === "string" ? tag : null) ?? defaultLocale;
}

export interface UnsubscribeLinks {
  /** The page a person opens from the footer link: it asks for one click. */
  page: string;
  /** The RFC 8058 endpoint mail clients post to. */
  oneClick: string;
}

export function unsubscribeLinks(userId: string, category: ProductEmailCategory, origin = productEmailOrigin()): UnsubscribeLinks {
  const token = encodeURIComponent(mintUnsubscribeToken({ userId, category }));
  return {
    page: `${origin}/email/unsubscribe?token=${token}`,
    oneClick: `${origin}/api/email/unsubscribe?token=${token}`,
  };
}

/** The account settings tab that holds the email switches. */
export function emailSettingsUrl(origin = productEmailOrigin()): string {
  return `${origin}/settings?tab=inbox`;
}

/** The footer every product email ends with: why it came, and how to stop it. */
export async function productEmailFooter(
  locale: Locale,
  category: ProductEmailCategory,
  links: UnsubscribeLinks,
  origin = productEmailOrigin(),
): Promise<ProductEmailContent["footer"]> {
  const t = await getTranslations({ locale, namespace: "ProductEmail.footer" });
  return {
    reason: t(category, { site: SITE_NAME }),
    unsubscribeLabel: t("unsubscribe"),
    unsubscribeUrl: links.page,
    settingsLabel: t("settings"),
    settingsUrl: emailSettingsUrl(origin),
    siteName: SITE_NAME,
  };
}
