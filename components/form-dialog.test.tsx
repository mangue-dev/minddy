// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextIntlClientProvider } from "next-intl";
import { AiBrain01Icon } from "@hugeicons/core-free-icons";
import { TooltipProvider } from "@/components/ui/tooltip";
import en from "@/messages/en.json";
import { FormDialog } from "./form-dialog";

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

async function renderDialog(props: Partial<Parameters<typeof FormDialog>[0]> = {}) {
  const onOpenChange = vi.fn();
  await act(async () => {
    root.render(
      createElement(NextIntlClientProvider, {
        locale: "en",
        messages: en,
        children: createElement(
          TooltipProvider,
          null,
          createElement(FormDialog, {
            open: true,
            onOpenChange,
            icon: AiBrain01Icon,
            title: "Custom prompt",
            submitLabel: "Copy as prompt",
            onSubmit: () => {},
            children: createElement("textarea"),
            ...props,
          }),
        ),
      }),
    );
  });
  return onOpenChange;
}

function button(name: string): HTMLButtonElement | undefined {
  return [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === name);
}

describe("FormDialog", () => {
  // Its head always has an icon, which hides the close cross: without a
  // Cancel action the dialog would have no visible way out (MIN-1194).
  it("offers Cancel when the caller names no way out", async () => {
    const onOpenChange = await renderDialog();
    const cancel = button(en.Common.cancel);
    expect(cancel).toBeDefined();
    await act(async () => cancel?.click());
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("keeps a renamed way out", async () => {
    const onCancel = vi.fn();
    await renderDialog({ cancelLabel: "Keep editing", onCancel });
    expect(button(en.Common.cancel)).toBeUndefined();
    await act(async () => button("Keep editing")?.click());
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
