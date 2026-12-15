"use client";

import { useTranslations } from "next-intl";
import Link from "@/components/app-link";
import { ADMIN_SECTION_PARAM, ADMIN_SECTIONS } from "@/lib/admin-sections";
import { useOptionalRuntimeConfig } from "@/lib/runtime-config-provider";
import { useIsAdmin } from "@/lib/use-is-admin";

const AI_SETTINGS_HREF = "/settings?tab=ai";
/** Administration → AI, at the instance AI's providers (MIN-852). */
const INSTANCE_AI_HREF = `/admin?tab=ai&${ADMIN_SECTION_PARAM}=${ADMIN_SECTIONS.aiProviders}`;

const LINK_CLASS =
  "font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:underline";

/**
 * Home without AI (MIN-851): a way to bring Numo back. AI is decided per
 * person, so the link always leads to the reader's own AI settings.
 *
 * One quiet line under what Home shows without AI (MIN-1168), for everyone.
 * On a self-hosted instance an administrator's line also leads to the
 * instance AI, which gives every account AI at once (MIN-860).
 */
export function HomeAiSetupNotice() {
  const t = useTranslations("Home");
  const isAdmin = useIsAdmin();
  const selfHosted = useOptionalRuntimeConfig()?.edition === "self-hosted";

  if (isAdmin && selfHosted) {
    return (
      <p className="text-sm text-muted-foreground">
        {t.rich("aiSetupInviteInstance", {
          key: (chunks) => <Link href={AI_SETTINGS_HREF} className={LINK_CLASS}>{chunks}</Link>,
          share: (chunks) => <Link href={INSTANCE_AI_HREF} className={LINK_CLASS}>{chunks}</Link>,
        })}
      </p>
    );
  }

  return (
    <p className="text-sm text-muted-foreground">
      {t("aiSetupInvite")}{" "}
      <Link href={AI_SETTINGS_HREF} className={LINK_CLASS}>
        {t("aiSetupCta")}
      </Link>
    </p>
  );
}
