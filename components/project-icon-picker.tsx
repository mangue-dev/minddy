"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { ImageUploadIcon, ShuffleIcon } from "@hugeicons/core-free-icons";
import { createUuid } from "@/lib/create-uuid";

import { useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OrDivider } from "@/components/ui/or-divider";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import { ProjectOrb } from "@/components/project-orb";
import { DropOverlay, useFileDrop } from "@/components/resources";
import {
  clearProjectIconApi,
  importProjectIconApi,
  previewProjectIconFileApi,
  regenerateProjectOrbApi,
  uploadProjectIconApi,
} from "@/lib/projects-api";
import { PROJECTS_KEY } from "@/lib/query-keys";
import { isImeComposing } from "@/lib/keyboard/ime";

/**
 * The icon gestures of a project — import a site's favicon, upload a file,
 * remove the icon, redraw the orb — shared by this picker and the project
 * header of the settings (MIN-737), which offers them from a menu.
 */
export function useProjectIconActions({
  projectId,
  onChanged,
  onSeedChanged,
}: {
  projectId: string | null;
  onChanged: (choice: ProjectIconChoice) => void;
  onSeedChanged?: (seed: string) => void;
}) {
  const t = useTranslations("Projects");
  const queryClient = useQueryClient();
  const [importing, setImporting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [rerolling, setRerolling] = useState(false);

  const busy = importing || uploading || removing || rerolling;

  const refresh = () =>
    void queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });

  /**
   * Resolves `true` once the favicon is imported, `false` otherwise. A draft
   * has no project to import into: the wizard resolves the address itself, so
   * that its Continue button and the Import button share one path.
   */
  const handleImport = async (rawUrl: string): Promise<boolean> => {
    const url = rawUrl.trim();
    if (!url || busy || projectId === null) return false;
    setImporting(true);
    try {
      const { icon_url } = await importProjectIconApi(projectId, url);
      toast.success(t("iconImportedToast"));
      onChanged({ kind: "site", previewUrl: icon_url, siteUrl: url });
      refresh();
      return true;
    } catch (err) {
      toast.error((err as Error).message);
      return false;
    } finally {
      setImporting(false);
    }
  };

  /**
 * No size or dimension cap here: the server returns the image to
 * a WebP square. We only cross out what is clearly not an image —
 * an empty MIME type (unknown extension) passes, libvips will decide.
 */
  const handleFile = async (file: File | null | undefined) => {
    if (!file || busy) return;
    if (file.type && !file.type.startsWith("image/")) {
      toast.error(t("iconFileNotImage"));
      return;
    }
    setUploading(true);
    try {
      if (projectId === null) {
        const { icon_url } = await previewProjectIconFileApi(file);
        onChanged({ kind: "file", previewUrl: icon_url });
      } else {
        const { icon_url } = await uploadProjectIconApi(projectId, file);
        toast.success(t("iconImportedToast"));
        onChanged({ kind: "file", previewUrl: icon_url });
        refresh();
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    if (busy) return;
    // Draft: nothing has been stored, removing is forgetting.
    if (projectId === null) {
      onChanged({ kind: "none" });
      return;
    }
    setRemoving(true);
    try {
      await clearProjectIconApi(projectId);
      toast.success(t("iconRemovedToast"));
      onChanged({ kind: "none" });
      refresh();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setRemoving(false);
    }
  };

  /**
 * Restarts drawing the orb. Without a project, the draw is done here and the
 * wizard keeps it; with a project, it's the server that pulls and writes —
 * a seed placed by the client would be a color that no one else would
 * see until the cache has run.
 */
  const handleReroll = async () => {
    if (busy) return;
    if (projectId === null) {
      onSeedChanged?.(createUuid());
      return;
    }
    setRerolling(true);
    try {
      const { orb_seed } = await regenerateProjectOrbApi(projectId);
      onSeedChanged?.(orb_seed);
      refresh();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setRerolling(false);
    }
  };

  return {
    handleImport,
    handleFile,
    handleRemove,
    handleReroll,
    busy,
    importing,
    uploading,
    removing,
    rerolling,
  };
}

/** What the parent should remember from the choice — and play again, if there is no plan yet. */
export type ProjectIconChoice =
  /** Favicon of a site: this is the SITE that we keep, the import will re-resolve it. */
  | { kind: "site"; previewUrl: string; siteUrl: string }
  /** File sent: `previewUrl` is the image already compressed (data URL in draft). */
  | { kind: "file"; previewUrl: string }
  | { kind: "none" };

/** A phone gives every action the full width (MIN-907). */
const ACTION_CLASS = "shrink-0 app-mobile:h-12 app-mobile:w-full app-mobile:rounded-full";

/**
 * The "Icon" step of the creation wizard (MIN-62, MIN-1297): the icon as the
 * project will show it, then its three sources, each under its own name — an
 * uploaded image, the generated icon and the icon of a website. A file dropped
 * anywhere on the step is an upload.
 *
 * The project does not exist yet, so nothing is stored: `onChanged` provides
 * enough to replay the real import once it is created (see
 * {@link ProjectIconChoice}). The website address belongs to the wizard, whose
 * Continue button must know about an address that was typed and not imported.
 */
export function ProjectIconPicker({
  seed,
  iconUrl,
  siteUrl,
  siteInvalid,
  importing,
  onSiteUrlChange,
  onImportSite,
  onChanged,
  onSeedChanged,
}: {
  /** Generated orb seed: the draft's own draw, or its id. */
  seed: string;
  iconUrl: string | null;
  siteUrl: string;
  /** The address on screen was refused: the wizard shows why under the step. */
  siteInvalid: boolean;
  importing: boolean;
  onSiteUrlChange: (siteUrl: string) => void;
  onImportSite: () => void;
  onChanged: (choice: ProjectIconChoice) => void;
  /** The orb was drawn again: the wizard keeps the seed until the project exists. */
  onSeedChanged: (seed: string) => void;
}) {
  const t = useTranslations("Projects");
  const tSettings = useTranslations("Settings");
  const fieldId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { handleFile, handleRemove, handleReroll, busy: iconBusy, uploading } =
    useProjectIconActions({ projectId: null, onChanged, onSeedChanged });
  const busy = iconBusy || importing;
  const { dragging, handlers } = useFileDrop((files) => {
    if (!busy) void handleFile(files[0]);
  });

  return (
    <div {...handlers} className="relative flex w-full flex-col gap-6 rounded-2xl">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          // Reset: re-choosing THE SAME file should restart a sending.
          e.target.value = "";
        }}
      />
      <div className="flex flex-col items-center gap-3">
        <ProjectOrb seed={seed} iconUrl={iconUrl} className="size-16 rounded-2xl ring-1 ring-border" />
        <Button
          type="button"
          variant="outline"
          className={ACTION_CLASS}
          disabled={busy}
          onClick={() => fileInputRef.current?.click()}
        >
          {uploading ? <Spinner /> : <HugeiconsIcon icon={ImageUploadIcon} />}
          {t("iconUploadLabel")}
        </Button>
      </div>

      <div className="flex items-center justify-between gap-3 text-left app-mobile:flex-col app-mobile:items-stretch">
        <div className="min-w-0">
          <p className="text-sm font-medium">{t("iconGeneratedTitle")}</p>
          <p className="text-sm text-muted-foreground">{t("iconGeneratedHint")}</p>
        </div>
        {/* Drawing again changes nothing on screen while an image covers the
            generated icon: the button brings it back first. */}
        <Button
          type="button"
          variant="outline"
          className={ACTION_CLASS}
          disabled={busy}
          onClick={() => void (iconUrl ? handleRemove() : handleReroll())}
        >
          {!iconUrl && <HugeiconsIcon icon={ShuffleIcon} />}
          {iconUrl ? t("iconGeneratedUse") : t("iconGeneratedAgain")}
        </Button>
      </div>

      <OrDivider />

      <div className="flex flex-col gap-1.5 text-left">
        <label htmlFor={fieldId} className="text-sm font-medium">{t("iconSiteTitle")}</label>
        <p id={`${fieldId}-hint`} className="text-sm text-muted-foreground">
          {tSettings("importSiteIconHint")}
        </p>
        <div className="flex items-center gap-2 app-mobile:flex-col app-mobile:items-stretch">
          <Input
            id={fieldId}
            aria-describedby={`${fieldId}-hint`}
            aria-invalid={siteInvalid || undefined}
            value={siteUrl}
            onChange={(e) => onSiteUrlChange(e.target.value)}
            placeholder={t("iconSiteUrlPlaceholder")}
            inputMode="url"
            spellCheck={false}
            autoCapitalize="none"
            autoCorrect="off"
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              if (isImeComposing(e) || busy || !siteUrl.trim()) return;
              onImportSite();
            }}
          />
          <Button
            type="button"
            variant="outline"
            className={ACTION_CLASS}
            disabled={busy || !siteUrl.trim()}
            onClick={onImportSite}
          >
            {importing && <Spinner />}
            {t("iconImportButton")}
          </Button>
        </div>
      </div>

      {/* Almost opaque background: during a drag, the target is what should be
          read, not what it covers. */}
      <DropOverlay
        show={dragging}
        label={t("iconDropLabel")}
        icon={<HugeiconsIcon icon={ImageUploadIcon} className="size-4 shrink-0" aria-hidden />}
        className="bg-background/85"
      />
    </div>
  );
}
