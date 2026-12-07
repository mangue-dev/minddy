"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, LoaderCircleIcon } from "@hugeicons/core-free-icons";
import type { ComponentType } from "react";
import { Github, Gitlab } from "@/components/git/provider-icons";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ACTIVE_PROVIDERS,
  type RepoProviderIconName,
  type RepoProviderId,
} from "@/lib/repo-providers";

const ICONS: Record<RepoProviderIconName, ComponentType<Omit<React.ComponentProps<typeof HugeiconsIcon>, "icon">>> = {
  github: Github,
  gitlab: Gitlab,
};

interface ProviderConnectButtonsProps {
  onConnect: (provider: RepoProviderId) => void;
  /** The provider currently connecting (spinner + locks the others). */
  connecting?: RepoProviderId | null;
  /** Restricted to these providers (those configured on the server side). */
  only?: RepoProviderId[];
  disabled?: boolean;
}

/**
 * One “Connect” button for every active forge (the catalog is
 * `@/lib/repo-providers`), at the end of a settings card title. The menu says
 * once that you connect, and only unfolds the brands when choosing.
 *
 * A single forge deployed → no menu: a button that only opens one choice
 * charges a click for nothing.
 */
export function ProviderConnectMenu({
  onConnect,
  connecting,
  only,
  disabled,
  align = "end",
}: ProviderConnectButtonsProps & {
  align?: "start" | "end";
}) {
  const t = useTranslations("Settings");
  const providers = only
    ? ACTIVE_PROVIDERS.filter((p) => (only as string[]).includes(p.id))
    : ACTIVE_PROVIDERS;

  if (providers.length === 0) return null;

  if (providers.length === 1) {
    const provider = providers[0];
    const Icon = ICONS[provider.iconName];
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled || connecting != null}
        onClick={() => onConnect(provider.id)}
      >
        {connecting === provider.id ? <HugeiconsIcon icon={LoaderCircleIcon} className="animate-spin" /> : <Icon />}
        {t("gitConnectWith", { provider: provider.displayName })}
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="group"
          disabled={disabled || connecting != null}
        >
          {connecting && <HugeiconsIcon icon={LoaderCircleIcon} className="animate-spin" />}
          {t("gitConnect")}
          <HugeiconsIcon icon={ArrowDown01Icon} className="transition-transform group-data-[state=open]:rotate-180" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="w-52">
        {providers.map((provider) => {
          const Icon = ICONS[provider.iconName];
          return (
            <DropdownMenuItem
              key={provider.id}
              onSelect={() => onConnect(provider.id)}
            >
              <Icon />
              {t("gitConnectWith", { provider: provider.displayName })}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
