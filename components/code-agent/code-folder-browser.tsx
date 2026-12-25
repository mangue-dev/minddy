"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, Folder01Icon, FolderGitIcon, HardDriveIcon, Home01Icon } from "@hugeicons/core-free-icons";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { CODE_FOLDER_PATH_MAX } from "@/lib/code-agent/desktop";
import type { CodeFolderListing, CodeMachineRequestFailure, CodeMachineRequestInput } from "@/lib/code-agent/remote";
import { canBrowseFoldersHere, useCodeBridge, useCodeRepo } from "@/lib/code-agent/use-code-desktop";
import { isImeComposing } from "@/lib/keyboard/ime";
import { askCodeMachineApi } from "@/lib/code-sessions-api";
import { useProjects } from "@/lib/projects-context";
import { CODE_DEVICES_KEY } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

/** A folder chosen on a computer before its project exists. */
export interface CodeFolderChoice {
  path: string;
  folderName: string;
}

/** The last segment of a folder path, on any platform. */
export function folderNameOf(path: string): string {
  return path.split(/[\\/]/).filter(Boolean).at(-1) ?? path;
}

type Shown =
  | { kind: "loading" }
  | { kind: "listing"; listing: CodeFolderListing }
  | { kind: "failed"; reason: CodeMachineRequestFailure; path: string | null };

type Answer =
  | { status: "done"; listing: CodeFolderListing }
  | { status: "done"; folderName: string }
  | { status: "failed"; reason: CodeMachineRequestFailure };

const FAILED: Answer = { status: "failed", reason: "failed" };

/**
 * The folders of a computer (MIN-1212), to choose a project's folder
 * there: this computer through the desktop app (`deviceId` null), or a runner
 * nobody sits at, a VPS or a Mac mini in a cupboard. Each folder opened asks
 * that computer for its subfolders, and a path can be typed. Any folder can be
 * used (MIN-1291); one in a git repository links the repository's top to the
 * project on that computer. Folder names only: files are never listed.
 */
export function CodeFolderBrowser({ open, onOpenChange, deviceId, machineName, projectId, projectName: namedProject,
  onLinked, onPicked }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The runner to browse; null for this computer. */
  deviceId: string | null;
  /** The runner's name; unused for this computer. */
  machineName?: string;
  projectId: string;
  /** The project's name, for a project not created yet. */
  projectName?: string;
  onLinked?: (folderName: string) => void;
  /**
   * Picks the folder instead of linking it, for a project not created yet
   * (the creation wizard links it once the project exists).
   */
  onPicked?: (choice: CodeFolderChoice) => void;
}) {
  const t = useTranslations("CodeMachines");
  const tCommon = useTranslations("Common");
  const tSettings = useTranslations("Settings");
  const client = useQueryClient();
  const { projects } = useProjects();
  const projectName = namedProject ?? projects.find((project) => project.id === projectId)?.name ?? "";
  const bridge = useCodeBridge();
  const { link: linkHere } = useCodeRepo(projectId);
  const [shown, setShown] = useState<Shown>({ kind: "loading" });
  const [typed, setTyped] = useState("");
  const [linking, setLinking] = useState(false);
  // Only the folder opened last shows: an earlier answer arriving late is dropped.
  const asked = useRef(0);

  const ask = useCallback(async (input: CodeMachineRequestInput): Promise<Answer> => {
    if (deviceId) return askCodeMachineApi(deviceId, input).catch(() => FAILED);
    if (input.kind === "browse") {
      if (!bridge?.listFolders) return { status: "failed", reason: "unsupported" };
      return bridge.listFolders(input.path).catch(() => FAILED);
    }
    if (!linkHere) return { status: "failed", reason: "unsupported" };
    const choice = await linkHere(input.path).catch(() => null);
    if (choice?.status === "chosen") return { status: "done", folderName: choice.folderName };
    return { status: "failed", reason: choice?.status === "not_git" ? "not_git" : "failed" };
  }, [deviceId, bridge, linkHere]);

  // The latest `ask`, so that opening a folder never depends on its identity.
  const askRef = useRef(ask);
  useEffect(() => {
    askRef.current = ask;
  }, [ask]);

  const browse = useCallback(async (path: string | null) => {
    const round = ++asked.current;
    setShown({ kind: "loading" });
    if (path !== null) setTyped(path);
    const answer = await askRef.current({ kind: "browse", path });
    if (round !== asked.current) return;
    if (answer.status === "done" && "listing" in answer) {
      setShown({ kind: "listing", listing: answer.listing });
      setTyped(answer.listing.path);
    } else {
      setShown({ kind: "failed", reason: answer.status === "failed" ? answer.reason : "failed", path });
    }
  }, []);

  useEffect(() => {
    if (open) void browse(null);
    return () => {
      asked.current += 1;
    };
  }, [open, browse]);

  const link = async (listing: CodeFolderListing) => {
    if (onPicked) {
      onPicked({ path: listing.path, folderName: folderNameOf(listing.path) });
      onOpenChange(false);
      return;
    }
    setLinking(true);
    try {
      const answer = await ask({ kind: "link_repo", projectId, path: listing.path });
      if (answer.status === "done" && "folderName" in answer) {
        toast.success(deviceId
          ? t("folderLinked", { folder: answer.folderName, machine: machineName ?? "" })
          : t("folderLinkedHere", { folder: answer.folderName }));
        // A runner says at once that the project is ready there.
        if (deviceId) void client.invalidateQueries({ queryKey: CODE_DEVICES_KEY });
        onLinked?.(answer.folderName);
        onOpenChange(false);
      } else {
        toast.error(failureText(answer.status === "failed" ? answer.reason : "failed"));
      }
    } finally {
      setLinking(false);
    }
  };

  const failureText = (reason: CodeMachineRequestFailure) => ({
    device_offline: t("folderOffline", { machine: machineName ?? "" }),
    unsupported: t("folderUnsupported"),
    not_found: t("folderNotFound"),
    not_git: tSettings("codeRepoNotGit"),
    failed: t("folderFailed"),
  })[reason];

  const listing = shown.kind === "listing" ? shown.listing : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader icon={Folder01Icon}>
          <DialogTitle>{t("folderBrowserTitle", { project: projectName })}</DialogTitle>
          <DialogDescription>
            {deviceId ? t("folderBrowserDescription", { machine: machineName ?? "" }) : t("folderBrowserDescriptionHere")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-w-0 flex-col gap-2">
          <form
            className="flex min-w-0 items-center gap-1.5"
            onSubmit={(event) => {
              event.preventDefault();
              const path = typed.trim();
              if (path) void browse(path);
            }}
          >
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label={t("folderUp")}
              disabled={!listing?.parent}
              onClick={() => listing?.parent && void browse(listing.parent)}
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" />
            </Button>
            <Input
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              onKeyDown={(event) => {
                // The form submits on Enter, except while an IME composes.
                if (event.key === "Enter" && isImeComposing(event)) event.preventDefault();
              }}
              aria-label={t("folderPath")}
              placeholder={t("folderPath")}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              maxLength={CODE_FOLDER_PATH_MAX}
              className="h-8 min-w-0 flex-1 font-mono text-xs"
            />
          </form>
          {listing && listing.places.length > 1 ? (
            <div className="flex flex-wrap gap-1.5">
              {listing.places.map((place) => (
                <Button key={place.path} type="button" variant="outline" size="sm" className="h-7 rounded-full px-2.5 text-xs"
                  onClick={() => void browse(place.path)}>
                  <HugeiconsIcon icon={place.kind === "home" ? Home01Icon : HardDriveIcon} className="size-3.5" />
                  {place.label}
                </Button>
              ))}
            </div>
          ) : null}

          <div className="h-72 overflow-y-auto rounded-lg border border-border">
            {shown.kind === "loading" ? (
              <RowsSkeleton rows={6} className="p-2" />
            ) : shown.kind === "failed" ? (
              <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-sm text-muted-foreground">
                <p>{failureText(shown.reason)}</p>
                {shown.reason === "unsupported" ? null : (
                  <Button type="button" variant="outline" size="sm" onClick={() => void browse(shown.reason === "not_found" ? null : shown.path)}>
                    {tCommon("retry")}
                  </Button>
                )}
              </div>
            ) : shown.listing.folders.length === 0 ? (
              <p className="flex h-full items-center justify-center px-6 text-center text-sm text-muted-foreground">{t("folderEmpty")}</p>
            ) : (
              <ul className="flex flex-col p-1">
                {shown.listing.folders.map((folder) => (
                  <li key={folder.path}>
                    <button
                      type="button"
                      onClick={() => void browse(folder.path)}
                      className={cn(
                        "flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none",
                        "hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                      )}
                    >
                      <HugeiconsIcon icon={folder.repo ? FolderGitIcon : Folder01Icon}
                        className={cn("size-4 shrink-0", folder.repo ? "text-foreground" : "text-muted-foreground")} />
                      <span className="min-w-0 flex-1 truncate">{folder.name}</span>
                      {folder.repo ? <span className="shrink-0 text-xs text-muted-foreground">{t("folderRepo")}</span> : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {listing?.truncated ? (
            <p className="text-xs text-muted-foreground">{t("folderTruncated", { count: listing.folders.length })}</p>
          ) : null}
          {listing && !listing.repo ? (
            <p className="text-xs text-muted-foreground">{t("folderNoGit")}</p>
          ) : null}
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>{tCommon("cancel")}</Button>
          <Button type="button" disabled={!listing || linking} onClick={() => listing && void link(listing)}>
            {linking ? <Spinner /> : null}
            {t("folderUse")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Chooses a project's folder on this computer (MIN-1212): in
 * minddy's folder browser, or in the native dialog of a desktop app that
 * predates it. `choose` opens it; render `browser` where the gesture lives.
 */
export function useHereRepoFolderChooser(projectId: string | null, onChosen?: () => void): {
  choose: () => void;
  choosing: boolean;
  browser: ReactNode;
} {
  const tSettings = useTranslations("Settings");
  const bridge = useCodeBridge();
  const { choose: chooseNatively } = useCodeRepo(projectId);
  const [browsing, setBrowsing] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const choose = () => {
    if (canBrowseFoldersHere(bridge)) {
      setBrowsing(true);
      return;
    }
    setChoosing(true);
    void chooseNatively().then((choice) => {
      if (choice?.status === "not_git") toast.error(tSettings("codeRepoNotGit"));
      else if (choice?.status === "chosen") onChosen?.();
    }).finally(() => setChoosing(false));
  };
  const browser = browsing && projectId !== null ? (
    <CodeFolderBrowser open onOpenChange={setBrowsing} deviceId={null} projectId={projectId} onLinked={() => onChosen?.()} />
  ) : null;
  return { choose, choosing, browser };
}
