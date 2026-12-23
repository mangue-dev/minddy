import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { CONTACT_EMAIL } from "@/lib/site";
import {
  Intro,
  LegalDocument,
  List,
  MailLink,
  P,
  Section,
} from "@/components/legal/prose";

export async function TermsContent({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "Terms" });
  const contents = await getTranslations({ locale, namespace: "Documentation" });

  return (
    <LegalDocument title={t("title")} updated={t("lastUpdated")} contentsLabel={contents("contents")}>
      <Section id="service" title={t("serviceTitle")}>
        <P>{t("serviceP1")}</P>
        <P>{t("serviceP2")}</P>
        <P>{t("serviceP3")}</P>
      </Section>

      <Section id="access" title={t("accessTitle")}>
        <List>
          <li>{t("accessI1")}</li>
          <li>{t("accessI2")}</li>
          <li>{t("accessI3")}</li>
        </List>
      </Section>

      <Section id="pricing" title={t("pricingTitle")}>
        <List>
          <li>{t("pricingI1")}</li>
          <li>{t("pricingI2")}</li>
          <li>{t("pricingI3")}</li>
          <li>{t("pricingI4")}</li>
          <li>{t("pricingI5")}</li>
        </List>
      </Section>

      <Section id="acceptable" title={t("acceptableTitle")}>
        <Intro>{t("acceptableIntro")}</Intro>
        <List>
          <li>{t("acceptableI1")}</li>
          <li>{t("acceptableI2")}</li>
          <li>{t("acceptableI3")}</li>
          <li>{t("acceptableI4")}</li>
          <li>{t("acceptableI5")}</li>
        </List>
      </Section>

      <Section id="content" title={t("contentTitle")}>
        <P>{t("contentP1")}</P>
        <P>{t("contentP2")}</P>
      </Section>

      <Section id="ai" title={t("aiTitle")}>
        <P>{t("aiP1")}</P>
        <P>{t("aiP2")}</P>
        <P>{t("aiP3")}</P>
      </Section>

      <Section id="feedback" title={t("feedbackTitle")}>
        <P>{t("feedbackP1")}</P>
        <P>{t("feedbackP2")}</P>
      </Section>

      <Section id="mcp" title={t("mcpTitle")}>
        <P>{t("mcpP1")}</P>
        <P>{t("mcpP2")}</P>
      </Section>

      <Section id="liability" title={t("liabilityTitle")}>
        <P>{t("liabilityP1")}</P>
        <P>{t("liabilityP2")}</P>
      </Section>

      <Section id="ip" title={t("ipTitle")}>
        <P>{t("ipP1")}</P>
        <P>{t("ipP2")}</P>
      </Section>

      <Section id="termination" title={t("terminationTitle")}>
        <List>
          <li>{t("terminationI1")}</li>
          <li>{t("terminationI2")}</li>
          <li>{t("terminationI3")}</li>
        </List>
      </Section>

      <Section id="withdrawal" title={t("withdrawalTitle")}>
        <P>{t("withdrawalP1")}</P>
        <P>{t("withdrawalP2")}</P>
      </Section>

      <Section id="law" title={t("lawTitle")}>
        <P>{t("lawText")}</P>
      </Section>

      <Section id="contact" title={t("contactTitle")}>
        <P>
          {t.rich("contactText", {
            email: () => <MailLink address={CONTACT_EMAIL} />,
          })}
        </P>
      </Section>
    </LegalDocument>
  );
}
