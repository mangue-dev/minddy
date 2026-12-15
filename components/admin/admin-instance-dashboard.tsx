"use client";

import { PageHeading } from "@/components/page-heading";
import { useTranslations } from "next-intl";
import { AdminGitSection } from "@/components/admin/admin-git-section";
import { AdminPushSection } from "@/components/admin/admin-push-section";
import { AdminInstanceStatus, useInstanceOperations } from "@/components/admin/admin-instance-status";
import { useAdminCapabilities } from "@/lib/use-admin-capabilities";

/**
 * `/admin` → “Instance”: how the instance is doing (admin-instance-status.tsx,
 * MIN-1146), with a summary of its services that links each one to where it
 * is set up, then its Git connection and push notifications. The variables
 * that configure it have their own tab (admin-variables-dashboard.tsx,
 * MIN-1185).
 */
export function AdminInstanceDashboard() {
  const t = useTranslations("Admin");
  const { instanceOverrides, cloud, statuses } = useAdminCapabilities();
  const ops = useInstanceOperations();

  return (
    <div className="flex flex-col gap-6">
      <PageHeading as="h2" title={t("tabs.instance")} description={t("health.subtitle")} />
      <AdminInstanceStatus ops={ops} />
      {/* Self-hosted only: wait for the edition rather than flash it on Cloud. */}
      {statuses && !cloud ? <AdminGitSection overrides={instanceOverrides} /> : null}
      {statuses && !cloud ? <AdminPushSection /> : null}
    </div>
  );
}
