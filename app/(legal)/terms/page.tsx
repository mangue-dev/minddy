import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { publicPageMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/config";
import { LegalDocumentPage } from "@/components/legal/legal-page";
import { TermsContent } from "@/components/legal/terms-content";

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata({ routeKey: "terms", locale: (await getLocale()) as Locale });
}

export default async function TermsPage() {
  const locale = (await getLocale()) as Locale;
  return <LegalDocumentPage current="terms" locale={locale}><TermsContent locale={locale} /></LegalDocumentPage>;
}
