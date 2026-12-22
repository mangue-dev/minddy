"use client";

import { useLocale, useTranslations } from "next-intl";
import { FolderLibraryIcon } from "@hugeicons/core-free-icons";
import AppLink from "@/components/app-link";
import { AppIcon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  STORAGE_CATEGORIES,
  formatStorageSize,
  storagePercent,
  type StorageCategoryId,
} from "@/lib/storage-usage";
import { useBillingSummary, useStorageUsage } from "@/lib/use-billing-query";

/** One colour per category, shared by the meter and its legend. */
const CATEGORY_UI: Record<
  StorageCategoryId,
  {
    bar: string;
    labelKey:
      | "storageAttachments"
      | "storagePages"
      | "storageInline"
      | "storageNumo"
      | "storagePullRequests"
      | "storageData";
  }
> = {
  attachments: { bar: "bg-sky-500", labelKey: "storageAttachments" },
  pages: { bar: "bg-emerald-500", labelKey: "storagePages" },
  inline: { bar: "bg-amber-500", labelKey: "storageInline" },
  numo: { bar: "bg-blue-500", labelKey: "storageNumo" },
  pullRequests: { bar: "bg-fuchsia-500", labelKey: "storagePullRequests" },
  data: { bar: "bg-slate-400", labelKey: "storageData" },
};

/**
 * Storage the account uses out of what its plan includes, by category
 * (MIN-1045). Rendered on a managed instance only; when the figures cannot be
 * read the section is left out rather than shown empty.
 */
export function StorageSection() {
  const t = useTranslations("Billing");
  const locale = useLocale();
  const { status } = useBillingSummary();
  const managed = !!status?.managedBilling;
  const { data, isPending } = useStorageUsage(managed);
  const storage = data?.storage ?? null;
  if (!managed || (!isPending && !storage)) return null;

  const full = !!storage && storage.usedBytes >= storage.limitBytes;
  const summary = storage
    ? t("storageUsedOf", {
        used: formatStorageSize(storage.usedBytes, locale),
        limit: formatStorageSize(storage.limitBytes, locale),
      })
    : "";

  return (
    <section className="space-y-4 border-t border-border pt-6">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">{t("storageTitle")}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("storageSubtitle")}
          </p>
        </div>
        {/* The library lists the files counted here and where each one is. */}
        <Button asChild size="sm" variant="outline" className="shrink-0">
          <AppLink href="/library">
            <AppIcon icon={FolderLibraryIcon} strokeWidth={2} />
            {t("storageOpenLibrary")}
          </AppLink>
        </Button>
      </div>
      <Card surface="group" size="sm">
        <CardContent className="space-y-4">
          {storage ? (
            <>
              <p
                className={cn(
                  "text-lg font-medium tabular-nums",
                  full && "text-destructive",
                )}
              >
                {summary}
              </p>
              <div
                className="flex h-2 overflow-hidden rounded-full bg-muted"
                role="img"
                aria-label={summary}
              >
                {storage.categories.map((category) => (
                  <div
                    key={category.id}
                    className={cn("h-full", CATEGORY_UI[category.id].bar)}
                    style={{
                      width: `${storagePercent(category.bytes, storage.limitBytes)}%`,
                    }}
                  />
                ))}
              </div>
              {full && (
                <p className="text-sm text-destructive" role="status">
                  {t("storageFull")}
                </p>
              )}
            </>
          ) : (
            <>
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-2 w-full" />
            </>
          )}
          <ul className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
            {STORAGE_CATEGORIES.map((id) => {
              const bytes =
                storage?.categories.find((category) => category.id === id)
                  ?.bytes ?? 0;
              return (
                <li key={id} className="flex items-start justify-between gap-3">
                  <span className="flex min-w-0 items-start gap-2 text-muted-foreground">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-1.5 size-2 shrink-0 rounded-full",
                        CATEGORY_UI[id].bar,
                      )}
                    />
                    <span className="min-w-0 break-words">
                      {t(CATEGORY_UI[id].labelKey)}
                    </span>
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">
                    {storage ? formatStorageSize(bytes, locale) : "—"}
                  </span>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </section>
  );
}
