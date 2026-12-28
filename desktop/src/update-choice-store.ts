import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { app } from "electron";

import {
  dismissedUpdate,
  isUpdateDismissed,
  parseDismissedUpdate,
  type UpdateDismissal,
} from "@/lib/desktop/update-choice";

/** The update of the app this person put off (MIN-1368), kept across launches. */
function choiceFile(): string {
  return path.join(app.getPath("userData"), "update-choice.json");
}

/** Whether the person put this version off; an unreadable file means the app asks. */
export function updateDismissed(version: string): boolean {
  try {
    return isUpdateDismissed(parseDismissedUpdate(JSON.parse(readFileSync(choiceFile(), "utf8"))), version, Date.now());
  } catch {
    return false;
  }
}

/** Keeps the answer. A failed write only means the app asks again. */
export function rememberDismissedUpdate(answer: UpdateDismissal, version: string): void {
  try {
    writeFileSync(choiceFile(), `${JSON.stringify(dismissedUpdate(answer, version, Date.now()), null, 2)}\n`, "utf8");
  } catch (error) {
    console.error("[updater] choice_write_failed", error);
  }
}

export function forgetDismissedUpdate(): void {
  try {
    rmSync(choiceFile(), { force: true });
  } catch (error) {
    console.error("[updater] choice_clear_failed", error);
  }
}
