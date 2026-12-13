"use client";

import { useTranslations } from "next-intl";
import { MinddyLogo } from "@/components/minddy-logo";
import { ProviderLogo } from "@/components/model-logo";
import { SHARED_AI_PROVIDER } from "@/lib/ai-surfaces";
import type { AiProviderOption } from "@/lib/ai-provider-options";
import { useSharedAi } from "@/lib/use-shared-ai";

/**
 * A provider an account can choose (MIN-826): its logo and name. The shared
 * provider is "minddy Cloud" on Minddy Cloud only, and the instance AI on a
 * self-hosted instance (MIN-860). On an instance without either, a usage that
 * no credential serves has no provider, and says so.
 */
export function ProviderOptionLabel({ option }: { option: Pick<AiProviderOption, "id" | "label"> }) {
  const t = useTranslations("Account");
  const sharedAi = useSharedAi();
  const shared = option.id === SHARED_AI_PROVIDER;
  if (shared && sharedAi === null) {
    return <span className="truncate text-muted-foreground">{t("aiProviderNone")}</span>;
  }
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      {shared ? <MinddyLogo className="size-4 shrink-0" /> : <ProviderLogo provider={option.id} size={16} />}
      <span className="truncate">
        {shared ? t(sharedAi === "instance" ? "aiProviderInstance" : "aiProviderMinddy") : option.label}
      </span>
    </span>
  );
}
