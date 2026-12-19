import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MinddyLogo } from "@/components/minddy-logo";
import { getServiceClient } from "@/lib/supabase-service";
import { SITE_NAME } from "@/lib/site";
import { resolveProductEmailPrefs } from "@/lib/product-email-prefs";
import { verifyUnsubscribeToken } from "@/lib/server/product-email/unsubscribe-token";

/**
 * The page a product email's Unsubscribe link opens (MIN-1217). Opening it
 * changes nothing: link scanners open every URL of an email. The person
 * confirms with one click, which posts to `/api/email/unsubscribe` and comes
 * back here. What the page shows comes from the account's current switch,
 * so a reload or a shared link never claims an unsubscribe that did not happen.
 *
 * Public (`/email/` in `proxy.ts`): the person may read the email on a device
 * where they are not signed in.
 */

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("EmailUnsubscribe");
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

const LIST_LABEL_KEYS = {
  onboarding: "onboardingLabel",
  alerts: "alertsLabel",
  announcements: "announcementsLabel",
} as const;

async function isSubscribed(userId: string, category: keyof typeof LIST_LABEL_KEYS): Promise<boolean | null> {
  const { data, error } = await getServiceClient().auth.admin.getUserById(userId);
  if (error || !data?.user) return null;
  return resolveProductEmailPrefs(data.user.user_metadata as Record<string, unknown>)[category];
}

export default async function EmailUnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[]; state?: string | string[] }>;
}) {
  const [t, tLists, params] = await Promise.all([
    getTranslations("EmailUnsubscribe"),
    getTranslations("EmailSettings"),
    searchParams,
  ]);
  const token = Array.isArray(params.token) ? params.token[0] : params.token;
  const failed = (Array.isArray(params.state) ? params.state[0] : params.state) === "failed";
  const grant = verifyUnsubscribeToken(token);
  const subscribed = grant ? await isSubscribed(grant.userId, grant.category) : null;
  const list = grant ? tLists(LIST_LABEL_KEYS[grant.category]) : "";

  const view = !grant || subscribed === null ? "invalid" : subscribed ? "confirm" : "done";
  const title = view === "invalid" ? t("invalidTitle") : view === "done" ? t("doneTitle") : t("confirmTitle", { list });
  const body = view === "invalid"
    ? t("invalidBody")
    : view === "done"
      ? t("doneBody", { site: SITE_NAME, list })
      : t("confirmBody", { site: SITE_NAME, list });

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-background p-6">
      <Card className="w-full max-w-md rounded-2xl">
        <CardContent className="flex flex-col items-center gap-6 px-8 py-10 text-center">
          <MinddyLogo className="h-7 w-auto text-foreground" />

          <div className="flex flex-col gap-1.5">
            <h1 className="font-display text-xl font-semibold tracking-tight">{title}</h1>
            <p className="text-sm text-muted-foreground">{body}</p>
          </div>

          {view === "confirm" && (
            <form method="post" action="/api/email/unsubscribe" className="flex w-full flex-col gap-3">
              <input type="hidden" name="token" value={token} />
              <input type="hidden" name="from" value="page" />
              {failed && <p role="alert" className="text-sm text-destructive">{t("failed")}</p>}
              <Button type="submit" className="h-10 w-full justify-center">{t("confirm")}</Button>
            </form>
          )}

          <Button asChild variant={view === "confirm" ? "ghost" : "outline"} className="h-10 w-full justify-center">
            <Link href="/settings?tab=inbox">{t("settings")}</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
