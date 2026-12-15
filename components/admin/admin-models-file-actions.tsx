"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { FileExportIcon, FileImportIcon, File01Icon } from "@hugeicons/core-free-icons";
import { useCallback, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import { formatModelName } from "@/lib/model-display";
import { getAiConfigField } from "@/lib/ai-model-config";
import { getAgentProvider } from "@/lib/agent-providers";
import { buildModelConfigFile, type ModelConfigChange } from "@/lib/ai-model-config-file";
import { ADMIN_SECTIONS, adminSectionAnchor } from "@/lib/admin-sections";
import { FILE_ERROR_KEYS, useFieldLabel, type ConfigValues } from "@/components/admin/admin-models-shared";

/** A changed key, in words: the label of its setting. */
function useChangeLabel() {
  const label = useFieldLabel();
  return useCallback(
    (key: string): string => {
      const field = getAiConfigField(key);
      return field ? label(field) : key;
    },
    [label],
  );
}

/**
 * Export and import of the configuration (MIN-829). Export writes the stored
 * values as a versioned file; import sends the file for a dry run first, shows
 * every change, and applies only on confirmation — all or nothing.
 */
export function ModelsFileActions({
  values,
  onImported,
}: {
  values: ConfigValues | null;
  onImported: () => Promise<void>;
}) {
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const changeLabel = useChangeLabel();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<{
    file: unknown;
    name: string;
    changes: ModelConfigChange[];
    ignored: string[];
    upgraded: boolean;
  } | null>(null);

  const exportFile = () => {
    if (!values) return;
    const file = buildModelConfigFile(values);
    const blob = new Blob([`${JSON.stringify(file, null, 2)}\n`], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `minddy-models-${file.exportedAt.slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const send = async (file: unknown, apply: boolean) => {
    const res = await fetch("/api/admin/app-config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ file, apply }),
    });
    const body = (await res.json().catch(() => null)) as
      | { error?: string; detail?: string; key?: string; changes?: ModelConfigChange[]; ignored?: string[]; upgraded?: boolean }
      | null;
    if (!res.ok) {
      const key = FILE_ERROR_KEYS[body?.error as keyof typeof FILE_ERROR_KEYS];
      throw new Error(
        key
          ? t(key, { setting: body?.key ? changeLabel(body.key) : "", detail: body?.detail ?? "" })
          : body?.error ?? `HTTP ${res.status}`,
      );
    }
    return body ?? {};
  };

  const pick = async (picked: File | undefined) => {
    if (!picked) return;
    setBusy(true);
    try {
      let file: unknown;
      try {
        file = JSON.parse(await picked.text());
      } catch {
        throw new Error(t("modelsFile.errors.invalid_json"));
      }
      const preview = await send(file, false);
      setPending({
        file,
        name: picked.name,
        changes: preview.changes ?? [],
        ignored: preview.ignored ?? [],
        upgraded: preview.upgraded === true,
      });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  const apply = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await send(pending.file, true);
      setPending(null);
      await onImported();
      toast.success(t("modelsFile.applied"));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  // A role's provider (MIN-852) reads as the provider's name, a model as its name.
  const shown = (key: string, value: string | null) => {
    if (!value) return t("modelsFile.defaultValue");
    if (getAiConfigField(key)?.kind === "provider") return getAgentProvider(value)?.label ?? value;
    return formatModelName(value) || value;
  };

  return (
    <div id={adminSectionAnchor(ADMIN_SECTIONS.modelsFile)} className="flex shrink-0 items-center gap-1 rounded-lg">
      <Button variant="ghost" size="sm" onClick={exportFile} disabled={!values}>
        <HugeiconsIcon icon={FileExportIcon} className="size-4" />
        {t("modelsFile.export")}
      </Button>
      <Button variant="ghost" size="sm" onClick={() => input.current?.click()} disabled={busy || !values}>
        {busy && !pending ? <Spinner /> : <HugeiconsIcon icon={FileImportIcon} className="size-4" />}
        {t("modelsFile.import")}
      </Button>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label={t("modelsFile.import")}
        onChange={(event) => void pick(event.target.files?.[0])}
      />

      <Dialog open={pending !== null} onOpenChange={(open) => !open && !busy && setPending(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader icon={File01Icon}>
            <DialogTitle>{t("modelsFile.previewTitle")}</DialogTitle>
            <DialogDescription>
              {pending && pending.changes.length > 0
                ? t("modelsFile.previewDescription", { count: pending.changes.length, file: pending.name })
                : t("modelsFile.previewNone", { file: pending?.name ?? "" })}
            </DialogDescription>
          </DialogHeader>
          {pending && pending.changes.length > 0 ? (
            <ul className="max-h-72 divide-y divide-border overflow-y-auto rounded-lg border border-border text-sm">
              {pending.changes.map((change) => (
                <li key={change.key} className="flex flex-col gap-0.5 px-3 py-2">
                  <span className="font-medium">{changeLabel(change.key)}</span>
                  <span className="text-xs text-muted-foreground">
                    {t("modelsFile.change", { from: shown(change.key, change.from), to: shown(change.key, change.to) })}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          {pending?.upgraded ? (
            <p className="text-xs text-muted-foreground">{t("modelsFile.upgraded")}</p>
          ) : null}
          {pending && pending.ignored.length > 0 ? (
            <p className="text-xs text-muted-foreground">
              {t("modelsFile.ignored", { count: pending.ignored.length, entries: pending.ignored.join(", ") })}
            </p>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)} disabled={busy}>
              {tCommon("cancel")}
            </Button>
            {pending && pending.changes.length > 0 ? (
              <Button onClick={() => void apply()} disabled={busy}>
                {busy ? <Spinner /> : null}
                {t("modelsFile.apply")}
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
