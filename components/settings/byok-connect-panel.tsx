"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

import { SettingsEmpty, SettingsRow } from "./settings-ui";
import { numoPreferencesQueryKey } from "@/lib/use-numo-preferences-query";
import { ProviderLogo } from "@/components/model-logo";
import {
  AGENT_PROVIDERS,
  getAgentProvider,
} from "@/lib/agent-providers";
import { addAiKeyApi, deleteAiKeyApi, type AiKey } from "@/lib/agent-keys-api";
import { useRuntimeConfig } from "@/lib/runtime-config-provider";
import { aiKeysQueryKey, useAiKeysQuery } from "@/lib/use-ai-keys-query";
import { agentModelsQueryKey } from "@/lib/use-agent-models-query";
import { aiRoutesQueryKey } from "@/lib/use-ai-routes-query";
import { SHARED_AI_PROVIDER } from "@/lib/ai-surfaces";
import { sharedAiFromCapabilities } from "@/lib/shared-ai";
import { MinddyLogo } from "@/components/minddy-logo";
import { isImeComposing } from "@/lib/keyboard/ime";


/** Multi-provider BYOK credential list shared by account settings and onboarding. */
export function ByokConnectPanel({
  className,
  onConnected,
  mode = "onboarding",
}: {
  className?: string;
  onConnected?: () => void;
  mode?: "onboarding" | "settings";
}) {
  const t = useTranslations("Account");
  const tc = useTranslations("Common");
  const queryClient = useQueryClient();
  const sharedAi = sharedAiFromCapabilities(useRuntimeConfig().capabilities);
  const managedAiAvailable = sharedAi !== null;
  const instanceAi = sharedAi === "instance";
  const showManagedChoice = managedAiAvailable && mode === "onboarding";
  const [adding, setAdding] = useState(mode === "onboarding");
  const { keys, loading } = useAiKeysQuery();
  const [editing, setEditing] = useState<AiKey | null>(null);
  const [provider, setProvider] = useState<string>(() =>
    showManagedChoice
      ? SHARED_AI_PROVIDER
      : (AGENT_PROVIDERS[0]?.id ?? ""),
  );
  const [keyDraft, setKeyDraft] = useState("");
  const [baseUrlDraft, setBaseUrlDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<AiKey | null>(null);
  const [deleting, setDeleting] = useState(false);

  const providerLabel = (entry: { id: string; label: string }) => {
    if (entry.id === "generic") return t("aiProviderGeneric");
    return entry.label;
  };
  const keyProviderLabel = (provider: string) => {
    const definition = getAgentProvider(provider);
    return definition ? providerLabel(definition) : provider;
  };
  const availableProviders = useMemo(
    () =>
      AGENT_PROVIDERS.filter(
        (entry) =>
          entry.id === editing?.provider ||
          !keys.some((key) => key.provider === entry.id),
      ),
    [editing?.provider, keys],
  );

  useEffect(() => {
    if (
      editing ||
      (showManagedChoice && provider === SHARED_AI_PROVIDER) ||
      (provider && availableProviders.some((entry) => entry.id === provider))
    )
      return;
    setProvider(
      showManagedChoice
        ? SHARED_AI_PROVIDER
        : (availableProviders[0]?.id ?? ""),
    );
  }, [availableProviders, editing, showManagedChoice, provider]);

  const selectedDef = getAgentProvider(provider);
  const refresh = async () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: aiKeysQueryKey }),
      queryClient.invalidateQueries({ queryKey: agentModelsQueryKey }),
      queryClient.invalidateQueries({ queryKey: numoPreferencesQueryKey }),
      queryClient.invalidateQueries({ queryKey: aiRoutesQueryKey }),
    ]);
  const resetForm = () => {
    setEditing(null);
    setAdding(mode === "onboarding");
    setKeyDraft("");
    setBaseUrlDraft("");
    setProvider(
      showManagedChoice
        ? SHARED_AI_PROVIDER
        : (availableProviders[0]?.id ?? ""),
    );
  };
  const beginEdit = (key: AiKey) => {
    setEditing(key);
    setAdding(true);
    setProvider(key.provider);
    setKeyDraft("");
    setBaseUrlDraft(key.base_url ?? "");
  };
  const selectProvider = (next: string) => {
    setProvider(next);
    setKeyDraft("");
    setBaseUrlDraft("");
  };
  const saveKey = async () => {
    const key = keyDraft.trim();
    if (!selectedDef || !key || saving) return;
    if (
      selectedDef.requiresBaseUrl &&
      !/^https?:\/\/.+/i.test(baseUrlDraft.trim())
    ) {
      toast.error(t("aiKeyBaseUrlInvalid"));
      return;
    }
    setSaving(true);
    try {
      await addAiKeyApi({
        provider: selectedDef.id,
        key,
        baseUrl: selectedDef.requiresBaseUrl ? baseUrlDraft.trim() : undefined,
      });
      await refresh();
      toast.success(t("aiKeyAddedToast"));
      resetForm();
      onConnected?.();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const removeKey = async (key: AiKey) => {
    if (deleting) return;
    setDeleting(true);
    try {
      await deleteAiKeyApi(key.id);
      await refresh();
      if (editing?.id === key.id) resetForm();
      toast.success(t("aiKeyRemovedToast"));
      setRemoving(null);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setDeleting(false);
    }
  };

  if (loading)
    return <RowsSkeleton rows={2} leading="avatar" secondLine className="max-w-2xl" />;

  return (
    <div className={cn("flex max-w-2xl flex-col gap-3", className)}>
      <ConfirmDeleteDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setRemoving(null);
        }}
        title={t("aiKeyRemoveConfirmTitle")}
        description={t("aiKeyRemoveConfirmDescription", {
          provider: removing ? keyProviderLabel(removing.provider) : "",
        })}
        confirmLabel={t("aiKeyRemove")}
        cancelLabel={tc("cancel")}
        isLoading={deleting}
        closeOnConfirm={false}
        onConfirm={async () => {
          if (removing) await removeKey(removing);
        }}
      />
      {mode === "settings" && managedAiAvailable && (
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
          <MinddyLogo className="size-5 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-medium">{t(instanceAi ? "aiProviderInstance" : "aiProviderMinddy")}</span>
            <span className="text-xs text-muted-foreground">
              {t(instanceAi ? "aiProviderInstanceIncluded" : "aiProviderMinddyIncluded")}
            </span>
          </div>
        </div>
      )}
      {keys.map((key) => (
        <div
          key={key.id}
          className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
        >
          <ProviderLogo provider={key.provider} size={20} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-medium">
              {keyProviderLabel(key.provider)}
            </span>
            <span className="flex min-w-0 gap-3 font-mono text-xs text-muted-foreground">
              {key.base_url && <span className="min-w-0 truncate">{key.base_url}</span>}
              {key.base_url && key.key_prefix && " "}
              {key.key_prefix && <span className="shrink-0">{key.key_prefix}</span>}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => beginEdit(key)}
          >
            {tc("edit")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setRemoving(key)}
          >
            {t("aiKeyRemove")}
          </Button>
        </div>
      ))}

      {/* Without shared AI or a key nothing can run (MIN-862): say so above
          the one action that fixes it. */}
      {mode === "settings" && !managedAiAvailable && keys.length === 0 && !adding && (
        <SettingsEmpty className="py-0">{t("aiNoProviderEmpty")}</SettingsEmpty>
      )}
      {/* Adding starts by choosing the provider: the form below opens
          with it already selected. */}
      {mode === "settings" && !adding && (
        <div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline" disabled={availableProviders.length === 0}>
                {t("aiAddProvider")}
                <HugeiconsIcon icon={ArrowDown01Icon} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {availableProviders.map((entry) => (
                <DropdownMenuItem
                  key={entry.id}
                  onSelect={() => {
                    selectProvider(entry.id);
                    setAdding(true);
                  }}
                >
                  <ProviderLogo provider={entry.id} size={16} />
                  {providerLabel(entry)}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      {adding && <div className="flex flex-col gap-3 rounded-lg border border-border/70 p-3">
        <SettingsRow label={editing ? tc("edit") : t(mode === "settings" ? "aiAddProvider" : "aiProviderTitle")}
          control={
          <Select
            value={provider}
            onValueChange={selectProvider}
            disabled={!!editing}
          >
            <SelectTrigger className="w-72 max-w-full" aria-label={t(mode === "settings" ? "aiAddProvider" : "aiProviderTitle")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {showManagedChoice && !editing ? (
                <SelectItem value={SHARED_AI_PROVIDER}>
                  {t(instanceAi ? "aiProviderInstance" : "aiProviderMinddy")}
                </SelectItem>
              ) : null}
              {availableProviders.map((entry) => (
                <SelectItem key={entry.id} value={entry.id}>
                  <span className="flex items-center gap-2">
                    <ProviderLogo provider={entry.id} size={16} />
                    {providerLabel(entry)}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>} />
          {provider === SHARED_AI_PROVIDER ? (
            <p className="text-xs text-muted-foreground">
              {t(instanceAi ? "aiProviderInstanceHint" : "aiProviderMinddyHint")}
            </p>
          ) : null}
          {selectedDef?.requiresBaseUrl ? (
            <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
              {t("aiKeyBaseUrlLabel")}
              <Input
                value={baseUrlDraft}
                onChange={(event) => setBaseUrlDraft(event.target.value)}
                placeholder={t("aiKeyBaseUrlPlaceholder")}
                spellCheck={false}
                className="font-mono text-[0.8125rem]"
              />
            </label>
          ) : null}
          {selectedDef ? (
            <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
              {t("aiKeyLabel")}
              <Input
                value={keyDraft}
                onChange={(event) => setKeyDraft(event.target.value)}
                placeholder={t("aiKeyPlaceholder")}
                type="password"
                autoComplete="new-password"
                spellCheck={false}
                className="font-mono text-[0.8125rem]"
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !isImeComposing(event)) void saveKey();
                }}
              />
            </label>
          ) : null}
          {!editing && selectedDef?.keysUrl ? (
            <a
              href={selectedDef.keysUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-muted-foreground underline-offset-2 hover:underline"
            >
              {t("aiKeyGetKey", { provider: providerLabel(selectedDef) })}
            </a>
          ) : null}
          <div className="flex justify-end gap-2">
            {mode === "settings" || editing ? (
              <Button type="button" variant="outline" onClick={resetForm}>
                {tc("cancel")}
              </Button>
            ) : null}
            {selectedDef ? (
              <Button
                type="button"
                onClick={() => void saveKey()}
                disabled={saving || !keyDraft.trim()}
              >
                {saving ? <Spinner /> : null}
                {editing ? tc("save") : t("aiKeySave")}
              </Button>
            ) : null}
          </div>
        </div>}
      {keys.some((key) => !key.validated_at) ? (
        <p className="text-xs text-warning-strong">
          {t(sharedAi === "cloud_plan" ? "aiKeyUnconfirmed"
            : instanceAi ? "aiKeyUnconfirmedInstance" : "aiKeyUnconfirmedOwnKeys")}
        </p>
      ) : null}
      {keys.length > 0 ? (
        <p className="text-xs text-muted-foreground">{t("aiKeyVmNote")}</p>
      ) : null}
    </div>
  );
}
