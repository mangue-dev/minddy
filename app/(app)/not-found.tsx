import { getTranslations } from "next-intl/server";
import Link from "@/components/app-link";
import { MobileContentHeader } from "@/components/mobile-content-header";
import { RecoveryScreen } from "@/components/recovery-screen";
import { Button } from "@/components/ui/button";

/**
 * A link to a project or a record that is gone, opened from inside the app:
 * the message takes the content pane and the navigation stays around it. The
 * public 404 (app/not-found.tsx) brings the site's own header instead.
 */
export default async function AppNotFound() {
  const t = await getTranslations("Common");
  return (
    <div className="flex h-full min-h-0 flex-col">
      <MobileContentHeader />
      <RecoveryScreen
        placement="pane"
        title={t("notFoundTitle")}
        description={t("notFoundBody")}
        actions={<Button asChild><Link href="/home">{t("notFoundCta")}</Link></Button>}
      />
    </div>
  );
}
