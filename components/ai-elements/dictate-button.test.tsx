// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as React from "react";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { DictateButton } from "@/components/ai-elements/dictate-button";

/**
 * Who decides whether the microphone shows (MIN-851): the current account's
 * speech to text, unless the caller says who pays. The public feedback board
 * bills the board owner, so the visitor's own AI does not matter there.
 */

const account = vi.hoisted(() => ({ canDictate: false }));
vi.mock("@/lib/use-ai-availability", () => ({
  useDictationAvailable: () => account.canDictate,
}));
vi.mock("next-intl", () => ({ useLocale: () => "en", useTranslations: () => (key: string) => key }));
vi.mock("@/lib/auth-context", () => ({ useAuthOptional: () => null }));

let root: Root;

beforeEach(() => {
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false, media: query, addEventListener() {}, removeEventListener() {},
  }));
  account.canDictate = false;
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(() => root.unmount());
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

async function render(available?: boolean) {
  await act(() => root.render(createElement(DictateButton, {
    context: "feedback_form",
    onTranscription: () => {},
    tooltipLabel: "Speak",
    ...(available === undefined ? {} : { available }),
  })));
  return document.querySelector("button");
}

describe("DictateButton availability (MIN-851)", () => {
  it("follows the current account when the caller says nothing", async () => {
    expect(await render()).toBeNull();
    account.canDictate = true;
    expect(await render()).not.toBeNull();
  });

  it("shows the microphone a paying owner provides to a visitor without AI", async () => {
    account.canDictate = false;
    expect(await render(true)).not.toBeNull();
  });

  it("hides it when the paying owner cannot transcribe, whatever the visitor has", async () => {
    account.canDictate = true;
    expect(await render(false)).toBeNull();
  });
});
