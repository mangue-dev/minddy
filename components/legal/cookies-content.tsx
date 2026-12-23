import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { CONTACT_EMAIL } from "@/lib/site";
import {
  CookieTable,
  Intro,
  LegalDocument,
  List,
  MailLink,
  P,
  Section,
} from "@/components/legal/prose";

export async function CookiesContent({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "Cookies" });
  const contents = await getTranslations({ locale, namespace: "Documentation" });

  const headers = {
    name: t("thCookie"),
    purpose: t("thPurpose"),
    duration: t("thDuration"),
  };

  return (
    <LegalDocument title={t("title")} updated={t("lastUpdated")} contentsLabel={contents("contents")}>
      <Section id="what" title={t("whatTitle")}>
        <P>{t("whatText")}</P>
      </Section>

      <Section id="used" title={t("usedTitle")}>
        <div className="space-y-14">
          <CookieTable
            caption={t("essentialName")}
            badge={t("required")}
            description={t("essentialDesc")}
            headers={headers}
            rows={[
              {
                name: t("essentialCookie1Name"),
                purpose: t("essentialCookie1Purpose"),
                duration: t("essentialCookie1Duration"),
              },
              {
                name: t("essentialCookie2Name"),
                purpose: t("essentialCookie2Purpose"),
                duration: t("essentialCookie2Duration"),
              },
              // MIN-119: disclose the public feedback session cookie on the
              // board's origin, including boards on a publisher's custom domain.
              {
                name: t("essentialCookie3Name"),
                purpose: t("essentialCookie3Purpose"),
                duration: t("essentialCookie3Duration"),
              },
              // MIN-880: the browser's time zone, read when a page is served.
              {
                name: t("essentialCookie4Name"),
                purpose: t("essentialCookie4Purpose"),
                duration: t("essentialCookie4Duration"),
              },
              // MIN-1189: a refusal of analytics, for the server's own events.
              {
                name: t("essentialCookie5Name"),
                purpose: t("essentialCookie5Purpose"),
                duration: t("essentialCookie5Duration"),
              },
            ]}
          />

          <CookieTable
            caption={t("analyticName")}
            badge={t("optional")}
            description={t("analyticDesc")}
            headers={headers}
            rows={[
              {
                name: t("analyticCookie1Name"),
                purpose: t("analyticCookie1Purpose"),
                duration: t("analyticCookie1Duration"),
              },
            ]}
          />

          {/* These local preferences remain on the device and do not belong to
              an analytics consent category, so they have no consent badge. */}
          <CookieTable
            caption={t("localStorageName")}
            description={t("localStorageDesc")}
            headers={{ ...headers, name: t("thKey") }}
            rows={[
              {
                name: t("localStorageKey1Name"),
                purpose: t("localStorageKey1Purpose"),
                duration: t("localStorageKey1Duration"),
              },
              {
                name: t("localStorageKey2Name"),
                purpose: t("localStorageKey2Purpose"),
                duration: t("localStorageKey2Duration"),
              },
              {
                name: t("localStorageKey3Name"),
                purpose: t("localStorageKey3Purpose"),
                duration: t("localStorageKey3Duration"),
              },
              {
                name: t("localStorageKey4Name"),
                purpose: t("localStorageKey4Purpose"),
                duration: t("localStorageKey4Duration"),
              },
              {
                name: t("localStorageKey5Name"),
                purpose: t("localStorageKey5Purpose"),
                duration: t("localStorageKey5Duration"),
              },
            ]}
          />
        </div>
      </Section>

      <Section id="no-cookie" title={t("noCookieTitle")}>
        <P>{t("noCookieText")}</P>
      </Section>

      <Section id="third-party" title={t("thirdPartyTitle")}>
        <P>{t("thirdPartyText")}</P>
      </Section>

      <Section id="preferences" title={t("preferencesTitle")}>
        <Intro>{t("preferencesText")}</Intro>
        <List>
          <li>{t("preferencesOption1")}</li>
          <li>{t("preferencesOption2")}</li>
          <li>
            {t.rich("preferencesOption3", {
              email: () => <MailLink address={CONTACT_EMAIL} />,
            })}
          </li>
        </List>
        <P>{t("preferencesNote")}</P>
      </Section>
    </LegalDocument>
  );
}
