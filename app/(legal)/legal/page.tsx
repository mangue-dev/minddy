import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { publicPageMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/config";
import { LegalDocumentPage } from "@/components/legal/legal-page";
import { LegalContent } from "@/components/legal/legal-content";

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata({ routeKey: "legal", locale: (await getLocale()) as Locale });
}

export default async function LegalPage() {
  const locale = (await getLocale()) as Locale;
  return <LegalDocumentPage current="legal" locale={locale}><LegalContent locale={locale} /></LegalDocumentPage>;
}
