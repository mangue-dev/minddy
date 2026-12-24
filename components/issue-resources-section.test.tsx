// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { IssueResourcesDropZone } from "./issue-resources-section";

const addFiles = vi.hoisted(() => vi.fn());
vi.mock("@/lib/use-attachment-uploads", () => ({ useAttachmentUploads: () => ({ addFiles, pending: [], remove: vi.fn() }) }));
vi.mock("@/lib/use-issue-resources", () => ({ useIssueResources: () => ({ resources: [], add: vi.fn() }) }));

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
const render = (disabled = false) => act(async () => root.render(
  <NextIntlClientProvider locale="en" messages={messages}>
    <IssueResourcesDropZone issueId="i" projectId="p" identifier="MIN-42" disabled={disabled} announce={false}>
      <p>Title</p>
      <section
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => { event.preventDefault(); event.stopPropagation(); }}
      >Comment</section>
    </IssueResourcesDropZone>
  </NextIntlClientProvider>,
));
const files = [new File(["a"], "spec.pdf")];
/** jsdom has no DragEvent: a plain event carrying the transfer React reads. */
async function drag(type: string, selector: string) {
  const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }),
    { dataTransfer: { types: ["Files"], files, dropEffect: "none" } });
  await act(async () => { host.querySelector(selector)!.dispatchEvent(event); });
}
const frame = () => host.textContent?.includes("Attach to MIN-42") ?? false;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  addFiles.mockClear();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

it("takes a file dropped anywhere on the issue panel", async () => {
  await render();
  await drag("dragenter", "p");
  await drag("dragover", "p");
  expect(frame()).toBe(true);
  await drag("drop", "p");
  expect(addFiles).toHaveBeenCalledWith(files);
  expect(frame()).toBe(false);
});

it("leaves a file to the surface inside that takes it", async () => {
  await render();
  await drag("dragenter", "p");
  await drag("dragover", "section");
  expect(frame()).toBe(false);
  await drag("drop", "section");
  await drag("dragover", "p");
  expect(frame()).toBe(false);
  expect(addFiles).not.toHaveBeenCalled();
});

it("takes nothing from a reader of the project", async () => {
  await render(true);
  await drag("dragenter", "p");
  await drag("drop", "p");
  expect([frame(), addFiles.mock.calls.length]).toEqual([false, 0]);
});
