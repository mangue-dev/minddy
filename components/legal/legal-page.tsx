import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { LegalTabs } from "@/components/legal/legal-tabs";
import type { Locale } from "@/i18n/config";
import { localizedHref } from "@/lib/locale-href";

const DOCUMENTS = [
  { key: "legal", href: "/legal", label: "footerLegalNotice" },
  { key: "terms", href: "/terms", label: "footerTerms" },
  { key: "privacy", href: "/privacy", label: "footerPrivacy" },
  { key: "cookies", href: "/cookies", label: "footerCookies" },
] as const;

/** One legal document, under the links to the four of them. Its text is its own component, shared with the Markdown export. */
export async function LegalDocumentPage({
  current,
  locale,
  children,
}: {
  current: (typeof DOCUMENTS)[number]["key"];
  locale: Locale;
  children: ReactNode;
}) {
  const [t, tLegal] = await Promise.all([
    getTranslations({ locale, namespace: "Landing" }),
    getTranslations({ locale, namespace: "Legal" }),
  ]);
  return (
    <>
      <LegalTabs
        label={tLegal("documentsLabel")}
        tabs={DOCUMENTS.map((document) => ({
          href: localizedHref(document.href, locale),
          label: t(document.label),
          current: document.key === current,
        }))}
      />
      {children}
    </>
  );
}
