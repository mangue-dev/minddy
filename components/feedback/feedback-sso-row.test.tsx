// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BoardSettings } from "@/components/feedback/feedback-settings-shared";
import { FeedbackSsoRow } from "./feedback-sso-row";

/**
 * Without application email (MIN-863) visitors get no sign-in code, so a
 * board without SSO is read only: the identity row must not promise a code.
 */

const capability = vi.hoisted(() => ({ value: "available" }));
vi.mock("@/lib/use-capability", () => ({ useCapability: () => capability.value }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
// The help sits in a popover; the stand-in prints what the row passes.
vi.mock("@/components/settings/settings-ui", () => ({
  SettingsRow: ({ help, hint }: { help?: ReactNode; hint?: ReactNode }) =>
    createElement("div", null, createElement("p", { "data-help": "" }, help), createElement("p", { "data-hint": "" }, hint)),
}));

const board = { sso_configured: false, sso_secret: null } as unknown as BoardSettings;
let root: Root;
let container: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  root = createRoot(container);
});

afterEach(async () => {
  await act(() => root.unmount());
  vi.unstubAllGlobals();
});

async function render() {
  await act(() => root.render(createElement(FeedbackSsoRow, {
    board, isOwner: false, busy: false, onPost: async () => true,
  })));
  return {
    help: container.querySelector("[data-help]")?.textContent,
    hint: container.querySelector("[data-hint]")?.textContent,
  };
}

describe("FeedbackSsoRow without application email (MIN-863)", () => {
  it("describes email codes when the instance sends email", async () => {
    capability.value = "available";
    expect(await render()).toEqual({ help: "feedbackIdentityHelp", hint: "feedbackIdentityEmail" });
  });

  it("says the board is read only without SSO when it does not", async () => {
    capability.value = "missing";
    expect(await render()).toEqual({ help: "feedbackNoEmailNote", hint: "feedbackIdentityReadOnly" });
  });
});
