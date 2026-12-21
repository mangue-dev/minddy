import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";
import {
  LegalTitle,
  MailLink,
  P,
  Row,
  Rows,
  Section,
} from "@/components/legal/prose";

export async function LegalContent({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "Legal" });

  return (
    <>
      <LegalTitle title={t("title")} updated={t("lastUpdated")} />

      <Section title={t("editorTitle")}>
        <Rows>
          <Row label={t("tradeName")} value={SITE_NAME} />
          <Row label={t("responsible")} value="Clément Guérin" />
          <Row label={t("legalStatus")} value={t("legalStatusValue")} />
          <Row label={t("siret")} value="10028571700011" />
          <Row label={t("tva")} value={t("tvaValue")} />
          <Row label={t("address")} value="43 Quai Malakoff, 44000 Nantes, France" />
          <Row label={t("email")} value={CONTACT_EMAIL} />
        </Rows>
      </Section>

      <Section title={t("publicationDirectorTitle")}>
        <P>Clément Guérin</P>
      </Section>

      {/* MIN-654: the Cloud runs on servers rented from OVHcloud in Roubaix.
          Cloudflare (network, backups) and Vercel (desktop downloads until
          the Blob feed is retired) are listed on the privacy page. */}
      <Section title={t("hostTitle")}>
        <Rows>
          <Row label={t("company")} value="OVH SAS" />
          <Row label={t("address")} value="2 rue Kellermann, 59100 Roubaix, France" />
          <Row label={t("website")} value="ovhcloud.com" />
        </Rows>
      </Section>

      <Section title={t("dataHostTitle")}>
        <P>{t("dataHostText")}</P>
      </Section>

      <Section title={t("ipTitle")}>
        <P>{t("ipText")}</P>
      </Section>

      <Section title={t("contactTitle")}>
        <P>
          {t.rich("contactText", {
            email: () => <MailLink address={CONTACT_EMAIL} />,
          })}
        </P>
      </Section>
    </>
  );
}
