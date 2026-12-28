/**
 * The proposal to install an update of the app, once it is downloaded
 * (MIN-353).
 *
 * The app downloads on its own and installs nothing without a yes, not even
 * when it quits (MIN-1368). "Install and Relaunch" names both halves of what
 * happens. "Later" asks again the next day; "Skip This Version" asks again
 * for the next version only. "Later" is the Escape button: the default
 * outcome of a dialog closed unread must neither interrupt the work nor
 * silence a version for good.
 *
 * Pure module: `desktop/src/updater.ts` opens the dialog and reads the answer.
 */

import type { UpdateAnswer } from "./update-choice";

/** What `dialog.showMessageBox` expects, reduced to what we decide here. */
export interface UpdatePromptCopy {
  type: "info";
  message: string;
  detail: string;
  buttons: string[];
  /** The highlighted button, the one that ⏎ triggers. */
  defaultId: number;
  /** The one from Escape and the red light — never the installation. */
  cancelId: number;
}

export function updatePromptCopy(version: string): UpdatePromptCopy {
  return {
    type: "info",
    message: `minddy ${version} is ready to install.`,
    detail:
      "minddy closes and reopens to install it. Later asks you again tomorrow. If you skip this version, minddy asks you when the next one is out.",
    buttons: ["Install and Relaunch", "Later", "Skip This Version"],
    defaultId: 0,
    cancelId: 1,
  };
}

/**
 * What the answer means. Only the first button installs and only the third
 * skips: `showMessageBox` returns `cancelId` when the dialog is closed without
 * a choice, and can return `-1`, which both mean "later".
 */
export function updatePromptChoice(response: number): UpdateAnswer {
  if (response === 0) return "update";
  return response === 2 ? "skip" : "later";
}
