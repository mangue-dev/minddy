"use client";

// The icon picker of a page or a database (MIN-1153): an emoji, a Hugeicons
// drawing or an image, in three tabs. An image is sent from a file or taken
// from a site's favicon; it is stored as a file of the page
// (app/api/projects/[id]/pages/[pageId]/icon), and the picker then saves the
// icon as it saves an emoji. Callouts keep the emoji picker alone.

import { lazy, Suspense, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { ImageUploadIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from "@/components/ui/responsive-popover";
import { PageIconGlyph } from "@/components/page-icon";
import { EmojiPanel } from "@/components/pages/emoji-picker";
import { DropOverlay, useFileDrop } from "@/components/resources";
import { hugeiconPageIcon, pageIconValue } from "@/lib/page-icon";
import { importPageIconApi, uploadPageIconApi } from "@/lib/pages-api";
import { isImeComposing } from "@/lib/keyboard/ime";
import { TAB_LIST_DENSE } from "@/components/tab-bar";
import { cn } from "@/lib/utils";

// The drawings load with the Icon tab.
const PageIconGrid = lazy(() => import("./page-icon-grid"));

type PickerTab = "emoji" | "icon" | "upload";

function UploadPanel({
  projectId,
  pageId,
  onUploaded,
}: {
  projectId: string;
  pageId: string;
  onUploaded: (icon: string) => void;
}) {
  const t = useTranslations("Pages");
  // The same gestures as a project's icon, with the same words.
  const tIcon = useTranslations("Projects");
  const [busy, setBusy] = useState(false);
  const [site, setSite] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const send = async (work: () => Promise<string>) => {
    if (busy) return;
    setBusy(true);
    try {
      onUploaded(await work());
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const sendFile = (file: File | null | undefined) => {
    if (!file) return;
    // No size or format check beyond this: the server reads the image and
    // reduces it, and says what it cannot read.
    if (file.type && !file.type.startsWith("image/")) {
      toast.error(tIcon("iconFileNotImage"));
      return;
    }
    void send(() => uploadPageIconApi(projectId, pageId, file));
  };
  const sendSite = () => {
    const url = site.trim();
    if (url) void send(() => importPageIconApi(projectId, pageId, url));
  };
  const drop = useFileDrop((files) => sendFile(files[0]));

  return (
    <div className="relative flex flex-col gap-4 p-3" aria-busy={busy} {...drop.handlers}>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          sendFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <Button
        variant="outline"
        className="h-24 w-full flex-col gap-1.5 border-dashed"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        {busy ? <Spinner className="size-5" /> : <HugeiconsIcon icon={ImageUploadIcon} className="size-5" />}
        <span>{tIcon("iconUploadLabel")}</span>
      </Button>
      <form
        className="flex flex-col gap-1.5"
        onSubmit={(event) => {
          event.preventDefault();
          sendSite();
        }}
      >
        <label htmlFor={`${pageId}-icon-site`} className="text-xs font-medium text-muted-foreground">
          {t("iconUploadSiteLabel")}
        </label>
        <div className="flex gap-2">
          <Input
            id={`${pageId}-icon-site`}
            value={site}
            inputMode="url"
            placeholder={t("iconUploadSitePlaceholder")}
            disabled={busy}
            onChange={(event) => setSite(event.target.value)}
            onKeyDown={(event) => {
              // Enter that ends an IME composition does not send the form.
              if (event.key === "Enter" && isImeComposing(event)) event.preventDefault();
            }}
          />
          <Button type="submit" variant="outline" disabled={busy || !site.trim()}>
            {tIcon("iconImportButton")}
          </Button>
        </div>
      </form>
      <DropOverlay show={drop.dragging} label={tIcon("iconDropLabel")} />
    </div>
  );
}

/** The panel's radius (`rounded-lg`, --radius) minus the 8px around the tabs. */
const PICKER_TAB_CLASS = "group-data-[variant=line]/tabs-list:rounded-[calc(var(--radius)-0.5rem)]";

export function PageIconPicker({
  projectId,
  pageId,
  value,
  onChange,
  children,
}: {
  projectId: string;
  pageId: string;
  value: string | null;
  /** `null` removes the icon: the page then shows none (page-header.tsx). */
  onChange: (icon: string | null) => void;
  /** The trigger. Absent: a button showing the current icon. */
  children?: ReactNode;
}) {
  const t = useTranslations("Pages");
  const tCommon = useTranslations("Common");
  const [open, setOpen] = useState(false);
  const current = pageIconValue(value);
  const [tab, setTab] = useState<PickerTab>("emoji");
  const choose = (icon: string | null) => {
    onChange(icon);
    setOpen(false);
  };

  return (
    <ResponsivePopover
      open={open}
      onOpenChange={(next) => {
        // The picker opens on the kind of the current icon.
        if (next) setTab(current?.kind === "icon" ? "icon" : current?.kind === "image" ? "upload" : "emoji");
        setOpen(next);
      }}
    >
      <ResponsivePopoverTrigger asChild>
        {children ?? (
          <Button
            variant="ghost"
            aria-label={t("changeIcon")}
            tooltip={t("changeIcon")}
            className="size-12 shrink-0 p-0 text-4xl leading-none"
          >
            <PageIconGlyph icon={value} />
          </Button>
        )}
      </ResponsivePopoverTrigger>
      {/* `overflow-hidden`: the emoji list paints its own background to the
          corners, which would otherwise cover the panel's radius. */}
      <ResponsivePopoverContent align="start" mobileTitle={t("changeIcon")} className="w-[352px] overflow-hidden p-0">
        <Tabs value={tab} onValueChange={(next) => setTab(next as PickerTab)} className="gap-0">
          {/* As much padding above the tabs as beside them, and their radius
              the panel's minus that padding: concentric with its corners. No
              line under them; the search row follows directly. */}
          <div className="flex items-center justify-between gap-2 px-2 pt-2">
            <TabsList variant="line" className={cn(TAB_LIST_DENSE, "min-w-0")}>
              <TabsTrigger value="emoji" className={PICKER_TAB_CLASS}>{t("iconTabEmoji")}</TabsTrigger>
              <TabsTrigger value="icon" className={PICKER_TAB_CLASS}>{t("iconTabIcon")}</TabsTrigger>
              <TabsTrigger value="upload" className={PICKER_TAB_CLASS}>{t("iconTabUpload")}</TabsTrigger>
            </TabsList>
            {value ? (
              <Button variant="ghost" size="sm" className="h-8 shrink-0 px-2 text-xs" onClick={() => choose(null)}>
                {tCommon("remove")}
              </Button>
            ) : null}
          </div>
          <TabsContent value="emoji">
            <EmojiPanel onSelect={choose} />
          </TabsContent>
          <TabsContent value="icon">
            <Suspense fallback={<div className="h-[340px]" aria-busy />}>
              <PageIconGrid
                value={current?.kind === "icon" ? current.name : null}
                onSelect={(name) => choose(hugeiconPageIcon(name))}
              />
            </Suspense>
          </TabsContent>
          <TabsContent value="upload">
            <UploadPanel projectId={projectId} pageId={pageId} onUploaded={choose} />
          </TabsContent>
        </Tabs>
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );
}
