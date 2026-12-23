import { getLocale, getMessages } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { InheritedIntlProvider } from "@/components/browser-intl-provider";
import { DocumentationSession } from "@/components/documentation/documentation-session";
import { publicClientMessages } from "@/lib/public-client-messages";

/** The installer opens the documentation's help beside itself: Numo knows the step the reader is on. */
export default async function SelfHostingInstallLayout({ children }: { children: React.ReactNode }) {
  const [locale, messages] = await Promise.all([getLocale() as Promise<Locale>, getMessages()]);
  return (
    <InheritedIntlProvider
      messages={{
        ...publicClientMessages(messages),
        Common: messages.Common,
        Documentation: messages.Documentation,
        Auth: messages.Auth,
        ApiErrors: messages.ApiErrors,
        Assistant: messages.Assistant,
      }}
    >
      <DocumentationSession locale={locale} selfHosting>
        <div data-documentation-main className="min-w-0">{children}</div>
      </DocumentationSession>
    </InheritedIntlProvider>
  );
}
