// @vitest-environment jsdom

import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { WizardDialog, type WizardStep } from "@/components/wizard/wizard-dialog";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@hugeicons/react", () => ({ HugeiconsIcon: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const steps: WizardStep<"name" | "summary">[] = [
  { id: "name", title: "Name", content: <input data-testid="name" /> },
  { id: "summary", title: "Summary", content: <p>Ready</p> },
];

let container: HTMLDivElement;
let root: Root;

function render(stepIndex: number) {
  act(() => {
    root.render(
      <TooltipProvider>
        <WizardDialog
          open
          onOpenChange={() => {}}
          label="Wizard"
          steps={steps}
          stepIndex={stepIndex}
          onStepIndexChange={() => {}}
          onSubmit={() => {}}
        />
      </TooltipProvider>,
    );
  });
}

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("WizardDialog", () => {
  it("releases the leaving step's field as soon as the step changes", () => {
    render(0);
    const field = document.querySelector<HTMLInputElement>("[data-testid=name]");
    expect(field).not.toBeNull();
    field!.focus();
    expect(document.activeElement).toBe(field);

    // The leaving step is still mounted while it fades out; its field must not
    // keep the focus, which would keep a phone's keyboard up over the next step.
    render(1);
    expect(document.activeElement).not.toBe(field);
  });
});
