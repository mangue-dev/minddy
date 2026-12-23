// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { REPEAT_DELETION_MINUTES, resetRepeatDeletions, type RepeatableDeletion } from "@/lib/repeat-deletions";
import messages from "@/messages/en.json";
import { ConfirmDeleteDialog } from "./confirm-delete-dialog";

function Harness({ onConfirm, repeatable, closeOnConfirm }: {
  onConfirm: () => void | Promise<void>;
  repeatable?: RepeatableDeletion;
  closeOnConfirm?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <NextIntlClientProvider locale="en" messages={messages}>
      <button type="button" onClick={() => setOpen(true)}>Ask</button>
      <ConfirmDeleteDialog open={open} onOpenChange={setOpen} title="Move “A” to the trash?"
        confirmLabel="Move to trash" cancelLabel="Cancel" onConfirm={onConfirm}
        repeatable={repeatable} closeOnConfirm={closeOnConfirm} />
    </NextIntlClientProvider>
  );
}

let root: Root;
let host: HTMLDivElement;

const show = (props: React.ComponentProps<typeof Harness>) =>
  act(async () => root.render(<Harness {...props} />));
const dialog = () => document.querySelector('[role="alertdialog"][data-state="open"]');
const checkbox = () => document.querySelector<HTMLElement>('[role="alertdialog"] [role="checkbox"]');
const press = (label: string) => act(async () => {
  [...document.querySelectorAll("button")].find((button) => button.textContent === label)!.click();
});
const ask = () => press("Ask");
const optOut = () => act(async () => checkbox()!.click());

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  resetRepeatDeletions();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("ConfirmDeleteDialog, repeated deletions", () => {
  it("asks every time unless the person opts out", async () => {
    const onConfirm = vi.fn();
    await show({ onConfirm, repeatable: "issue" });
    await ask();
    await press("Move to trash");
    await ask();
    expect(dialog()).not.toBeNull();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("deletes without asking once opted out, then asks again when the time is up", async () => {
    const onConfirm = vi.fn();
    await show({ onConfirm, repeatable: "issue" });
    await ask();
    await optOut();
    await press("Move to trash");

    await ask();
    expect(dialog()).toBeNull();
    expect(onConfirm).toHaveBeenCalledTimes(2);

    const later = Date.now() + REPEAT_DELETION_MINUTES * 60_000 + 1;
    vi.spyOn(Date, "now").mockReturnValue(later);
    await ask();
    expect(dialog()).not.toBeNull();
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });

  it("does not remember a choice that was cancelled", async () => {
    const onConfirm = vi.fn();
    await show({ onConfirm, repeatable: "issue" });
    await ask();
    await optOut();
    await press("Cancel");
    await ask();
    expect(dialog()).not.toBeNull();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("covers one kind of item only, and never a dialog that does not offer it", async () => {
    const onConfirm = vi.fn();
    await show({ onConfirm, repeatable: "issue" });
    await ask();
    await optOut();
    await press("Move to trash");

    await show({ onConfirm, repeatable: "objective" });
    await ask();
    expect(dialog()).not.toBeNull();
    await press("Cancel");

    await show({ onConfirm });
    await ask();
    expect(dialog()).not.toBeNull();
    expect(checkbox()).toBeNull();
    // A target that becomes repeatable while the dialog is up deletes nothing.
    await show({ onConfirm, repeatable: "issue" });
    expect(dialog()).not.toBeNull();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("shows the dialog when an unconfirmed deletion leaves it open", async () => {
    const onConfirm = vi.fn();
    await show({ onConfirm, repeatable: "issue" });
    await ask();
    await optOut();
    await press("Move to trash");

    await show({ onConfirm, repeatable: "issue", closeOnConfirm: false });
    await ask();
    expect(dialog()).not.toBeNull();
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });
});
