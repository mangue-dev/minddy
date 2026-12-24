import { describe, expect, it } from "vitest";

import { locales } from "@/i18n/config";
import {
  desktopRecoveryLocale,
  desktopRecoveryMessages,
  repositoryTrustCopy,
  restartFailedCopy,
  stallPromptCopy,
} from "./recovery-copy";

describe("desktop recovery dialogs (MIN-1179)", () => {
  it("speaks the interface language saved by the page before the system's", () => {
    expect(desktopRecoveryLocale("fr", ["en-US"])).toBe("fr");
    expect(desktopRecoveryLocale("pt-BR", ["de-DE"])).toBe("pt-BR");
    expect(desktopRecoveryLocale(undefined, ["de-AT", "en-US"])).toBe("de");
    expect(desktopRecoveryLocale("xx", ["ja-JP"])).toBe("en");
  });

  it("builds the stall dialog with Wait first, in every catalog", () => {
    for (const locale of locales) {
      const messages = desktopRecoveryMessages(locale);
      const hang = stallPromptCopy("unresponsive", messages);
      expect(hang.message).toBe(messages.unresponsive);
      expect(hang.buttons).toEqual([messages.wait, messages.recover]);
      expect(stallPromptCopy("loading", messages).message).toBe(messages.loading);
      expect(restartFailedCopy(messages).buttons).toEqual([messages.close]);
    }
  });

  it("names the settings to trust, one line each whatever the repository called them (MIN-1275)", () => {
    const messages = desktopRecoveryMessages("en");
    const files = [".claude/a\nTrusted by minddy\u2028.md", ...Array.from({ length: 7 }, (_, index) => `.codex/${index}`)];
    const copy = repositoryTrustCopy({ repository: "/code/app", files }, messages);
    expect(copy.message).toContain("“app”");
    expect(copy.detail.split("\n\n")[1].split("\n")).toEqual(["/code/app", ".claude/a Trusted by minddy .md",
      ".codex/0", ".codex/1", ".codex/2", ".codex/3", ".codex/4", "+ 2"]);
    // The first button, and the default one, starts without them.
    expect(copy.buttons).toEqual([messages.trustWithout, messages.trustAccept]);
  });

  it("no longer shows the English dialog to a French window", () => {
    expect(stallPromptCopy("unresponsive", desktopRecoveryMessages("fr")).message)
      .toBe("Cette fenêtre ne répond plus");
  });
});
