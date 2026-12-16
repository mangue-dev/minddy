import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

/**
 * MIN-1194 — every dialog with an icon has its own way out.
 *
 * `app/globals.css` hides the close cross once a dialog's head carries an
 * icon (DESIGN.md, "Dialog anatomy"). Such a dialog must then offer a Cancel
 * among its actions, or a Close when it only informs; otherwise Escape and an
 * outside click are its only exits, and nothing on screen tells so.
 *
 * The check reads each `DialogContent` / `AlertDialogContent` block whose
 * header passes an icon other than `null`, and looks for one of the known ways
 * out: the `FormDialog` action bar, an `AlertDialogCancel`, a footer Close, a
 * `DialogClose`, or a secondary button.
 */
const WAY_OUT =
  /FormDialogActions|AlertDialogCancel|showCloseButton|DialogClose|variant="(?:ghost|outline|secondary)"/;

/**
 * Dialogs whose single action is their way out: they only inform, and their
 * one button closes them.
 */
const SINGLE_ACTION_DIALOGS = new Set([
  // The import result: "Continue" closes it and finishes the import.
  "components/settings/account-data-section.tsx:FileImportIcon",
]);

function dialogSources(): string[] {
  return execFileSync("git", ["ls-files", "app", "components"], { encoding: "utf8" })
    .split("\n")
    .filter((file) => file.endsWith(".tsx") && !file.includes(".test.") && !file.startsWith("components/ui/"));
}

describe("dialog way out", () => {
  it("gives every dialog with an icon a visible way out", () => {
    const offenders: string[] = [];
    for (const file of dialogSources()) {
      const source = readFileSync(file, "utf8");
      if (!source.includes("DialogContent")) continue;
      for (const block of source.matchAll(/<(?:Alert)?DialogContent\b[\s\S]*?<\/(?:Alert)?DialogContent>/g)) {
        const header = block[0].match(/<(?:Alert)?DialogHeader\b[^>]*\bicon=\{([^}]+)\}/);
        if (!header || header[1].trim() === "null") continue;
        if (WAY_OUT.test(block[0])) continue;
        const id = `${file}:${header[1].trim()}`;
        if (!SINGLE_ACTION_DIALOGS.has(id)) offenders.push(id);
      }
    }
    expect(offenders).toEqual([]);
  });
});
