"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";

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
import { ProviderLogo } from "@/components/model-logo";
import { AGENT_PROVIDERS, getAgentProvider, type AgentProviderId } from "@/lib/agent-providers";
import { SHARED_AI_PROVIDER } from "@/lib/ai-surfaces";
import { isImeComposing } from "@/lib/keyboard/ime";
import { cn } from "@/lib/utils";

import { SettingsEmpty, SettingsRow } from "./settings-ui";

/** A connected AI provider, as the list shows it: never its key. */
export interface ProviderCredential {
  id: string;
  provider: string;
  base_url: string | null;
  key_prefix: string | null;
  validated_at: string | null;
  /**
   * Where the credential comes from when this screen cannot remove it (the
   * instance's configuration file): shown in place of the Remove button.
   */
  lockedSource?: string;
}

export interface ProviderCredentialInput {
  provider: AgentProviderId;
  key: string;
  baseUrl?: string;
}

/**
 * The list of connected AI providers and the form that adds one, shared by
 * an account's AI settings (`ByokConnectPanel`) and the instance AI in
 * Administration → AI (MIN-852): the same providers, fields and checks, fed
 * by each screen's own store. `save` and `remove` resolve `false` when the
 * write did not happen (its error already shown).
 */
export function ProviderCredentialsPanel({
  className,
  mode,
  credentials,
  loading,
  save,
  remove,
  onConnected,
  leading,
  sharedChoice,
  emptyNote,
  unconfirmedNote,
  footerNote,
  removeDescription,
}: {
  className?: string;
  mode: "onboarding" | "settings";
  credentials: readonly ProviderCredential[];
  loading: boolean;
  save: (input: ProviderCredentialInput) => Promise<boolean>;
  remove: (credential: ProviderCredential) => Promise<boolean>;
  onConnected?: () => void;
  /** Shown above the list (the AI an account already has). */
  leading?: ReactNode;
  /** The shared AI as a first choice of the onboarding form. */
  sharedChoice?: { label: string; hint: string } | null;
  /** Shown when nothing is connected and the form is closed. */
  emptyNote?: string | null;
  /** Shown when a key could not be confirmed with its provider. */
  unconfirmedNote?: string | null;
  footerNote?: string | null;
  removeDescription: (providerLabel: string) => string;
}) {
  const t = useTranslations("Account");
  const tc = useTranslations("Common");
  const [adding, setAdding] = useState(mode === "onboarding");
  const [editing, setEditing] = useState<ProviderCredential | null>(null);
  const firstChoice = () => (sharedChoice ? SHARED_AI_PROVIDER : (AGENT_PROVIDERS[0]?.id ?? ""));
  const [provider, setProvider] = useState<string>(firstChoice);
  const [keyDraft, setKeyDraft] = useState("");
  const [baseUrlDraft, setBaseUrlDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<ProviderCredential | null>(null);
  const [deleting, setDeleting] = useState(false);

  const providerLabel = (entry: { id: string; label: string }) =>
    entry.id === "generic" ? t("aiProviderGeneric") : entry.label;
  const credentialLabel = (id: string) => {
    const definition = getAgentProvider(id);
    return definition ? providerLabel(definition) : id;
  };
  const availableProviders = useMemo(
    () => AGENT_PROVIDERS.filter((entry) =>
      entry.id === editing?.provider || !credentials.some((credential) => credential.provider === entry.id)),
    [editing?.provider, credentials],
  );

  useEffect(() => {
    if (
      editing ||
      (sharedChoice && provider === SHARED_AI_PROVIDER) ||
      (provider && availableProviders.some((entry) => entry.id === provider))
    ) return;
    setProvider(sharedChoice ? SHARED_AI_PROVIDER : (availableProviders[0]?.id ?? ""));
  }, [availableProviders, editing, sharedChoice, provider]);

  const selectedDef = getAgentProvider(provider);
  const resetForm = () => {
    setEditing(null);
    setAdding(mode === "onboarding");
    setKeyDraft("");
    setBaseUrlDraft("");
    setProvider(sharedChoice ? SHARED_AI_PROVIDER : (availableProviders[0]?.id ?? ""));
  };
  const beginEdit = (credential: ProviderCredential) => {
    setEditing(credential);
    setAdding(true);
    setProvider(credential.provider);
    setKeyDraft("");
    setBaseUrlDraft(credential.base_url ?? "");
  };
  const selectProvider = (next: string) => {
    setProvider(next);
    setKeyDraft("");
    setBaseUrlDraft("");
  };
  const saveKey = async () => {
    const key = keyDraft.trim();
    if (!selectedDef || !key || saving) return;
    if (selectedDef.requiresBaseUrl && !/^https?:\/\/.+/i.test(baseUrlDraft.trim())) {
      toast.error(t("aiKeyBaseUrlInvalid"));
      return;
    }
    setSaving(true);
    try {
      const saved = await save({
        provider: selectedDef.id,
        key,
        baseUrl: selectedDef.requiresBaseUrl ? baseUrlDraft.trim() : undefined,
      });
      if (!saved) return;
      resetForm();
      onConnected?.();
    } finally {
      setSaving(false);
    }
  };
  const removeCredential = async (credential: ProviderCredential) => {
    if (deleting) return;
    setDeleting(true);
    try {
      if (!(await remove(credential))) return;
      if (editing?.id === credential.id) resetForm();
      setRemoving(null);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <RowsSkeleton rows={2} leading="avatar" secondLine className="max-w-2xl" />;

  return (
    <div className={cn("flex max-w-2xl flex-col gap-3", className)}>
      <ConfirmDeleteDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setRemoving(null);
        }}
        title={t("aiKeyRemoveConfirmTitle")}
        description={removeDescription(removing ? credentialLabel(removing.provider) : "")}
        confirmLabel={t("aiKeyRemove")}
        cancelLabel={tc("cancel")}
        isLoading={deleting}
        closeOnConfirm={false}
        onConfirm={async () => {
          if (removing) await removeCredential(removing);
        }}
      />
      {leading}
      {credentials.map((credential) => (
        <div
          key={credential.id}
          className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
        >
          <ProviderLogo provider={credential.provider} size={20} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-medium">{credentialLabel(credential.provider)}</span>
            <span className="flex min-w-0 gap-3 font-mono text-xs text-muted-foreground">
              {credential.base_url && <span className="min-w-0 truncate">{credential.base_url}</span>}
              {credential.key_prefix && <span className="shrink-0">{credential.key_prefix}</span>}
            </span>
            {credential.lockedSource ? (
              <span className="text-xs text-muted-foreground">{credential.lockedSource}</span>
            ) : null}
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => beginEdit(credential)}>
            {tc("edit")}
          </Button>
          {credential.lockedSource ? null : (
            <Button type="button" variant="outline" size="sm" onClick={() => setRemoving(credential)}>
              {t("aiKeyRemove")}
            </Button>
          )}
        </div>
      ))}

      {mode === "settings" && emptyNote && credentials.length === 0 && !adding && (
        <SettingsEmpty className="py-0">{emptyNote}</SettingsEmpty>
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

      {adding && <div className="flex flex-col gap-3 rounded-lg border border-border-subtle p-3">
        <SettingsRow
          label={editing ? tc("edit") : t(mode === "settings" ? "aiAddProvider" : "aiProviderTitle")}
          control={
            <Select value={provider} onValueChange={selectProvider} disabled={!!editing}>
              <SelectTrigger className="w-72 max-w-full" aria-label={t(mode === "settings" ? "aiAddProvider" : "aiProviderTitle")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sharedChoice && !editing ? (
                  <SelectItem value={SHARED_AI_PROVIDER}>{sharedChoice.label}</SelectItem>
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
            </Select>
          }
        />
        {sharedChoice && provider === SHARED_AI_PROVIDER ? (
          <p className="text-xs text-muted-foreground">{sharedChoice.hint}</p>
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
            <Button type="button" onClick={() => void saveKey()} disabled={saving || !keyDraft.trim()}>
              {saving ? <Spinner /> : null}
              {editing ? tc("save") : t("aiKeySave")}
            </Button>
          ) : null}
        </div>
      </div>}
      {unconfirmedNote && credentials.some((credential) => !credential.validated_at && !credential.lockedSource) ? (
        <p className="text-xs text-warning-strong">{unconfirmedNote}</p>
      ) : null}
      {footerNote && credentials.length > 0 ? (
        <p className="text-xs text-muted-foreground">{footerNote}</p>
      ) : null}
    </div>
  );
}
