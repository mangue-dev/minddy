"use client";

import { useTranslations } from "next-intl";
import { useOptionalRuntimeConfig } from "@/lib/runtime-config-provider";
import { cn } from "@/lib/utils";

/**
 * The server the auth screens sign in to (MIN-849), as its host name
 * (`localhost:6463`, `minddy.example.com`), so a self-hosted instance never
 * passes for minddy Cloud. minddy Cloud shows nothing: it is where the app
 * starts and what most people use.
 *
 * The host comes from the instance's own public address, which the server
 * renders into the page, so the first paint already holds it. It is plain
 * text, with no status dot: it only says where you are, and changing server
 * is the self-hosting button's job in the desktop and mobile apps.
 */
export function ServerBadge({ className }: { className?: string }) {
  const t = useTranslations("Auth");
  const config = useOptionalRuntimeConfig();
  if (!config || config.edition !== "self-hosted") return null;
  return (
    <p
      data-server-badge
      className={cn("min-w-0 max-w-full truncate px-3 py-1.5 text-sm text-muted-foreground", className)}
    >
      {t("connectedServer", { host: new URL(config.appUrl).host })}
    </p>
  );
}
