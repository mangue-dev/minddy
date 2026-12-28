import { app, dialog, type BrowserWindow } from "electron";
import type { AppUpdater } from "electron-updater";

import { forgetDismissedUpdate, rememberDismissedUpdate, updateDismissed } from "./update-choice-store";
import { requireAutoUpdater } from "./updater-module";

import { sendDesktopEvent } from "@/lib/desktop/ipc-main";
import type { UpdateDismissal } from "@/lib/desktop/update-choice";
import {
  updatePromptChoice,
  updatePromptCopy,
} from "@/lib/desktop/update-prompt";
import {
  manualDesktopUpdateMessage,
  supportsAutomaticDesktopUpdates,
} from "@/lib/desktop/update-platform";
import {
  IDLE_UPDATE_STATUS,
  reduceUpdateStatus,
  type DesktopUpdateEvent,
  type DesktopUpdateStatus,
} from "@/lib/desktop/update-status";

/**
 * Shell updates (MIN-292) — §5 from docs/desktop-electron.md.
 *
 * **What the app updates is itself, not minddy.** The UI lives on
 * `www.minddy.app` and is delivered by `git push`; here we only replace the binary
 * when the shell changes — twice a year, plus a major Electron every
 * every eight weeks. Hence the pace, which does not have to be tight.
 *
 * **Squirrel.Mac REQUIRES a signed app.** The signature is therefore not only the
 * formality of the first launch: it is what allows the app to be updated afterwards. An unsigned build that tries to still fails on a
 * code check error, without saying anything useful — hence the
 * abort of `startAutoUpdates` outside the packaged app.
 *
 * The feed URL is NOT here. electron-builder copies it into
 * `app-update.yml`, inside the bundle, from the `publish` block of
 * desktop/electron-builder.yml — and `autoUpdater` reads it by itself. A URL
 * written twice is a URL that will diverge.
 */

/**
 * `electron-updater`, loaded on first use only (see updater-module.ts): once
 * automatic updates are allowed and the window has settled, or for a manual
 * check. Unpackaged runs never load it.
 */
let loadedUpdater: AppUpdater | null = null;

function autoUpdater(): AppUpdater {
  loadedUpdater ??= requireAutoUpdater();
  return loadedUpdater;
}

/** Six o'clock. A shell that moves twice a year doesn't need anything better. */
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

/**
 * The first automatic check waits for the window to settle: loading the
 * updater, fetching the feed and parsing it would otherwise compete with the
 * first navigation. An available update shows up a few seconds later.
 */
export const FIRST_UPDATE_CHECK_DELAY_MS = 20_000;

/** Whether this launch keeps the shell updated on its own. */
let automaticUpdates = false;
let automaticUpdatesWired = false;

/** The window to attach the install proposal to, when there is one. */
let ownerWindow: () => BrowserWindow | null = () => null;

/**
 * The state, held HERE and not in the page (MIN-353).
 *
 * The renderer always arrives after the fact - it is reloaded at each reload,
 * at each channel switch - while the shell lives for weeks.
 * It is therefore the only one of the two which can remember that a version is waiting for
 * on disk.
 */
let status: DesktopUpdateStatus = IDLE_UPDATE_STATUS;

export function currentUpdateStatus(): DesktopUpdateStatus {
  return status;
}

/**
 * Reduces the event, and only announces if something has changed.
 *
 * `reduceUpdateStatus` returns the PREVIOUS object when nothing changes (an already ready version re-announced by the six-hour check): equality de
 * reference is therefore exactly the test you need, and it avoids waking up
 * the sidebar every six hours to tell it the same thing again.
 */
function publish(event: DesktopUpdateEvent): void {
  const next = reduceUpdateStatus(status, event);
  if (next === status) return;
  status = next;
  sendStatus();
}

function sendStatus(target?: Electron.WebContents): void {
  const window = ownerWindow();
  const contents = target ?? (window && !window.isDestroyed() ? window.webContents : null);
  if (contents && !contents.isDestroyed()) sendDesktopEvent(contents, "minddy:update-status", status);
}

/** Answers one new subscriber only, so the other listeners hear nothing twice. */
export function replayUpdateStatus(target: Electron.WebContents): void {
  sendStatus(target);
}

/**
 * What the sidebar line triggers.
 *
 * It does NOT restart the app: it reopens the native box, which asks for the
 * last yes. A remote page must not be able to relaunch the app, and installing
 * on a single sidebar click without confirmation is not what we want anyway.
 *
 * No effect if nothing is ready: the file is not there, there is nothing to
 * to propose.
 */
export function requestInstall(): void {
  if (status.state !== "ready") return;
  void promptInstall(status.version);
}

/**
 * Puts the ready update off (MIN-1368): the page's line goes away, and the
 * six-hour check offers the version again once `updateDismissed` allows it.
 */
export function dismissUpdate(answer: UpdateDismissal): void {
  if (status.state !== "ready") return;
  rememberDismissedUpdate(answer, status.version);
  heldVersion = status.version;
  promptedVersion = null;
  publish({ kind: "dismissed" });
}

export function startAutoUpdates(owner: () => BrowserWindow | null): void {
  ownerWindow = owner;

  // Outside of the packaged app there is neither signature nor `app-update.yml`: Squirrel
  // would fail loudly every time the dev launches.
  if (
    !app.isPackaged ||
    !supportsAutomaticDesktopUpdates({
      platform: process.platform,
      appImagePath: process.env.APPIMAGE,
    })
  ) return;
  automaticUpdates = true;

  // ⚠ `checkForUpdates()` reports TWICE: the `error` event, AND
  // a rejected promise. Subscribing to one does not exempt you from catching the other —
  // a `void` left a `UnhandledPromiseRejectionWarning` for each
  // offline verification, and Node reserves the right to make them fatal. Measure
  // in the packaged app, not inferred.
  const check = () => {
    let updater: AppUpdater;
    try {
      updater = autoUpdater();
    } catch (error) {
      // A broken install must not crash the shell from a timer: say it in
      // the log and keep the app running without updates.
      console.error("[updater] load_failed", error);
      return;
    }
    wireAutomaticUpdates(updater);
    void updater.checkForUpdates().then((result) => {
      // The check resolves before its download. Observe that separate rejection;
      // the updater's error event publishes the state but does not consume it.
      void result?.downloadPromise?.catch(() => {});
    }).catch(() => {});
  };

  setTimeout(() => {
    check();
    setInterval(check, CHECK_INTERVAL_MS);
  }, FIRST_UPDATE_CHECK_DELAY_MS);
}

/**
 * The automatic download and its events, attached once to the loaded updater.
 * A manual check that loads it first attaches them too, so its download
 * still reaches the sidebar and the install proposal.
 */
function wireAutomaticUpdates(updater: AppUpdater): void {
  if (!automaticUpdates || automaticUpdatesWired) return;
  automaticUpdatesWired = true;

  // The app downloads on its own and installs only what the person accepted.
  // `autoInstallOnAppQuit` hands the file to Squirrel as soon as it is
  // downloaded, which then installs it at the next quit whatever the answer
  // was: off, "Later" and "Skip This Version" mean what they say (MIN-1368).
  updater.autoDownload = true;
  updater.autoInstallOnAppQuit = false;

  // ⚠ **Only once per version.** `update-downloaded` is only issued at the end
  // of a download, but the check runs every six hours and
  // nothing prevents electron-updater from redownloading after an error
  // resume. Propose the same version every six hours to someone who has
  // saying “later” transforms it into an interruption.
  updater.on("update-downloaded", (info) => {
    if (updateDismissed(info.version)) {
      heldVersion = info.version;
      return;
    }
    // The state, ALWAYS: it’s what brings the sidebar line to life
    // long after the box has been returned. Only the box is holding back.
    publish({ kind: "downloaded", version: info.version });
    if (promptedVersion === info.version) return;
    promptedVersion = info.version;
    void promptInstall(info.version);
  });

  // An update error is not an app error: network cut, flow
  // temporarily absent, hotel Wi-Fi. We journal it and try again
  // next turn, without ever displaying it — otherwise the only thing the app says to
  // someone offline means it couldn't update.
  updater.on("error", (error) => {
    console.error("[updater]", error);
    // Squirrel refused the accepted update: it can be asked for again.
    installScheduled = false;
    // The page doesn't say anything either: `reduceUpdateStatus` removes the line
    // of the current download and LEAVE that of a version already ready.
    publish({ kind: "error" });
  });

  // Detection, even before the file is there: it is the first of the two
  // states that the sidebar shows. Nothing to click at that moment — but we
  // sees that something is happening, and the wait ceases to be silence.
  updater.on("update-available", (info) => {
    if (updateDismissed(info.version)) return;
    publish({ kind: "available", version: info.version });
  });
}

/** The version already proposed, so as not to repropose it every round. */
let promptedVersion: string | null = null;
/** The version on disk the person put off: nothing is left to download for it. */
let heldVersion: string | null = null;
let installPrompt: Promise<void> | null = null;
let installScheduled = false;

/**
 * "minddy 0.9.5 is ready" — the proposal, and the restart if accepted.
 *
 * The box attaches to the window when it is VISIBLE, and floats alone otherwise:
 * a modal sheet placed on a hidden window is an app that no longer responds
 * to nothing, without anything being displayed.
 *
 * ⚠ `setImmediate` before `quitAndInstall`: called from the
 * `update-downloaded` manager, it leaves the app while electron-updater is still in
 *unwinding his own headphones. The next loop lets it
 * finish — this is the precaution that electron-updater documents, and it costs
 * nothing.
 *
 * Squirrel only fetches the file now, which takes a few seconds: the page
 * shows `installing` until the app relaunches.
 */
function promptInstall(version: string): Promise<void> {
  // The automatic download event, sidebar and menu can request the same modal
  // together. Share one response so the app cannot stack prompts or relaunch twice.
  if (installPrompt) return installPrompt;
  if (installScheduled) return Promise.resolve();
  installPrompt = (async () => {
    try {
      const copy = updatePromptCopy(version);
      const window = ownerWindow();
      const { response } = await (window && !window.isDestroyed() && window.isVisible()
        ? dialog.showMessageBox(window, copy)
        : dialog.showMessageBox(copy));
      const answer = updatePromptChoice(response);
      if (answer !== "update") {
        dismissUpdate(answer);
        return;
      }
      installScheduled = true;
      publish({ kind: "accepted" });
      setImmediate(() => autoUpdater().quitAndInstall());
    } catch (error) {
      // A closing window can reject its native sheet. Keep the ready update and
      // allow a later explicit request, rather than leaking a rejected promise.
      console.error("[updater] install_prompt_failed", error);
    }
  })().finally(() => {
    installPrompt = null;
  });
  return installPrompt;
}

/**
 * The REQUESTED verification — the only one that has the right to answer
 * “you are up to date”. That's the difference with the one above: here
 * someone asked the question, so silence would be a breakdown.
 */
export async function checkForUpdatesManually(): Promise<void> {
  if (!app.isPackaged) {
    await dialog.showMessageBox({
      type: "info",
      message: "Updates only work in the installed app.",
      detail: "This window was launched from the repository.",
    });
    return;
  }

  const manualUpdateMessage = manualDesktopUpdateMessage(process.platform);
  if (
    !supportsAutomaticDesktopUpdates({
      platform: process.platform,
      appImagePath: process.env.APPIMAGE,
    }) &&
    manualUpdateMessage
  ) {
    await dialog.showMessageBox({
      type: "info",
      message: "Updates are managed outside the app.",
      detail: manualUpdateMessage,
    });
    return;
  }

  try {
    // A version already downloaded and POSTPONED is the case that we catch up here:
    // someone who reopens this menu after saying "later" comes
    // specifically ask for the install button again. `checkForUpdates` does not
    // would restart nothing – the file is there – and would therefore respond “up to date”, this
    // which is false and dead end.
    if (status.state === "ready") {
      await promptInstall(status.version);
      return;
    }

    // Accepted: the relaunch is on its way.
    if (installScheduled) return;

    // Asking for a check is asking for the version put off, too.
    forgetDismissedUpdate();
    const updater = autoUpdater();
    wireAutomaticUpdates(updater);
    const result = await updater.checkForUpdates();
    // `updateInfo.version` names the release; `downloadPromise` only exists
    // when the updater has selected an update for download.
    if (result?.downloadPromise) {
      void result.downloadPromise.catch(() => {});
      // Already on disk: the install proposal follows at once.
      if (result.updateInfo.version === heldVersion) return;
      await dialog.showMessageBox({
        type: "info",
        message: `minddy ${result.updateInfo.version} is downloading.`,
        detail:
          "minddy will offer to install it as soon as the download is done.",
      });
      return;
    }
    await dialog.showMessageBox({
      type: "info",
      message: `minddy ${app.getVersion()} is up to date.`,
    });
  } catch (error) {
    await dialog.showMessageBox({
      type: "warning",
      message: "Could not check for updates.",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
}
