import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { publicPageMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/config";
import { LegalDocumentPage } from "@/components/legal/legal-page";
import { CookiesContent } from "@/components/legal/cookies-content";

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata({ routeKey: "cookies", locale: (await getLocale()) as Locale });
}

export default async function CookiesPage() {
  const locale = (await getLocale()) as Locale;
  return <LegalDocumentPage current="cookies" locale={locale}><CookiesContent locale={locale} /></LegalDocumentPage>;
}
