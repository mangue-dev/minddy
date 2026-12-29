// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CodeImageStrip } from "@/components/code-agent/code-image-strip";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { WorkEvent } from "@/lib/work-event-groups";
import messages from "@/messages/en.json";
import { TurnLayout, WorkAccordion } from "./work-accordion";
import { WorkEvents } from "./work-events";

vi.mock("framer-motion", async () => ({ ...await vi.importActual("framer-motion"), useReducedMotion: () => true }));

const STARTED = "2026-12-22T10:00:00.000Z";
const ENDED = "2026-12-22T10:00:12.000Z";
const read: WorkEvent<ReactNode> = {
  key: "read",
  kind: "action",
  content: <CodeImageStrip images={[{ name: "shot.png", preview: "data:image/png;base64,AAAA" }]} />,
};
const second: WorkEvent<ReactNode> = { key: "second", kind: "action", content: "Second action" };

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const render = (events: WorkEvent<ReactNode>[], answer?: string) => act(async () => root.render(
  <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
    <TooltipProvider>
      <TurnLayout
        work={(
          <WorkAccordion startedAt={STARTED} endedAt={answer ? ENDED : null} active={!answer}>
            <WorkEvents events={events} active={!answer} />
          </WorkAccordion>
        )}
      >
        {answer}
      </TurnLayout>
    </TooltipProvider>
  </NextIntlClientProvider>,
));
const thumbnail = () => host.querySelector<HTMLButtonElement>("button[aria-label*='shot.png']");
const preview = () => document.querySelector("dialog[open]");
const openPreview = () => act(async () => thumbnail()!.click());
const closePreview = async () => {
  await act(async () => document.querySelector<HTMLButtonElement>("[data-preview-close]")!.click());
  await vi.waitFor(() => act(async () => { expect(preview()).toBeNull(); }));
};

it("keeps a preview open when the turn ends, then folds the work once it closes (MIN-1397)", async () => {
  await render([read]);
  await openPreview();
  await render([read], "All done");
  expect(preview()).not.toBeNull();
  expect(thumbnail()).not.toBeNull();

  await closePreview();
  expect(host.textContent).toContain("Worked for 12 seconds");
  expect(host.textContent).toContain("All done");
  expect(thumbnail()).toBeNull();
});

it("keeps a preview open when another action joins its step (MIN-1397)", async () => {
  await render([read]);
  await openPreview();
  await render([read, second]);
  expect(preview()).not.toBeNull();

  await closePreview();
  expect(host.textContent).toContain("2 actions");
});

it("folds the work at the end of a turn whose preview is already closed", async () => {
  await render([read]);
  await openPreview();
  await closePreview();
  await render([read], "All done");
  expect(thumbnail()).toBeNull();
});
