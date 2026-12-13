"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ADMIN_SECTION_PARAM, ADMIN_SECTIONS } from "@/lib/admin-sections";
import type { CapabilityId } from "@/lib/capabilities";
import { CAPABILITY_DOCUMENTATION } from "@/lib/capability-availability";
import { useCapability } from "@/lib/use-capability";
import { useDocumentationHref } from "@/lib/use-documentation-href";
import { useIsAdmin } from "@/lib/use-is-admin";
import { cn } from "@/lib/utils";

/** Administration → Instance, scrolled to the health section that lists every capability. */
export const ADMIN_CAPABILITIES_HREF =
  `/admin?tab=instance&${ADMIN_SECTION_PARAM}=${ADMIN_SECTIONS.instanceHealth}`;

/**
 * The one place that explains why a feature is absent (MIN-863), shown where
 * people would look for it: under the heading of its settings section, on
 * its empty page. The sentence leans on that heading for the feature's name,
 * so it reads the same in every language. Renders nothing when the
 * capability is available.
 *
 * A member learns that this instance doesn't offer the feature and whom to
 * ask, with no variable name or technical detail. An administrator learns
 * whether it is off or set up incompletely, with the way to the Instance tab
 * (which names what is missing) and to the manual.
 */
export function CapabilityNotice({
  capability,
  className,
}: {
  /** Several when any of them serves the feature (GitHub or GitLab). */
  capability: CapabilityId | readonly CapabilityId[];
  className?: string;
}) {
  const t = useTranslations("Capabilities");
  const availability = useCapability(capability);
  const isAdmin = useIsAdmin();
  const first = typeof capability === "string" ? capability : capability[0];
  const docs = CAPABILITY_DOCUMENTATION[first];
  const docsHref = useDocumentationHref(docs.id, docs.section);
  if (availability === "available") return null;

  if (!isAdmin) {
    return (
      <p className={cn("text-sm text-muted-foreground", className)} data-capability-notice={first}>
        {t("memberUnavailable")}
      </p>
    );
  }
  return (
    <div className={cn("flex flex-col items-start gap-2", className)} data-capability-notice={first}>
      <p className="text-sm text-muted-foreground">
        {availability === "misconfigured"
          ? t("adminMisconfigured")
          : t("adminMissing")}
      </p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button asChild variant="outline" size="sm">
          <Link href={ADMIN_CAPABILITIES_HREF}>{t("openAdmin")}</Link>
        </Button>
        <a
          href={docsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground"
        >
          {t("howToEnable")}
        </a>
      </div>
    </div>
  );
}
