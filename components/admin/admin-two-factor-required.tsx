"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ShieldKeyIcon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";

/**
 * What `/admin` shows an administrator whose account has no verified TOTP
 * factor yet (MIN-857): the reason and the way to enable one, rather than a
 * silent redirect home.
 */
export function AdminTwoFactorRequired() {
  const t = useTranslations("Admin.twoFactorRequired");
  return (
    <main className="flex min-h-full items-center justify-center p-6">
      <EmptyState
        className="w-full max-w-md border-none"
        icon={<HugeiconsIcon icon={ShieldKeyIcon} className="size-6" />}
        title={t("title")}
        description={t("description")}
        action={
          <Button asChild>
            <Link href="/settings?tab=security">{t("action")}</Link>
          </Button>
        }
      />
    </main>
  );
}
