// @vitest-environment jsdom
//
// Previous and Next between the images of one text (MIN-1245), on the real
// editor: the reader opened from an image block moves through the others.
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { Editor } from "@tiptap/core";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DocumentEditor, type DocumentEditorApi } from "@/components/editor/document-editor";
import messages from "@/messages/en.json";

vi.mock("@/components/pages/page-comment-bubble", () => ({ PageCommentBubble: () => null }));
vi.mock("@/components/markdown-link-menu", () => ({ MarkdownLinkMenu: () => null }));

type ViewerProps = {
  src: string;
  fileName: string;
  downloadHref: string;
  open: boolean;
  navigation?: { onPrevious?: () => void; onNext?: () => void };
  onOpenChange: (open: boolean) => void;
  onRemove?: () => void;
};
const viewer = vi.hoisted(() => ({ open: null as unknown }));
vi.mock("@/components/file-viewer", () => ({
  FileViewer: (props: ViewerProps) => {
    if (props.open) viewer.open = props;
    return null;
  },
}));
const reader = () => viewer.open as ViewerProps;

const FIRST = "https://images.test/first.png";
const SECOND = "https://images.test/second.png";
const THIRD = "https://images.test/third.png";
const THREE_IMAGES = `Intro\n\n![First](${FIRST})\n\nBetween\n\n![](${SECOND})\n\n> Quoted\n>\n> ![Third](${THIRD})`;

let root: Root;
let host: HTMLElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));
  viewer.open = null;
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 10));

async function mount(value: string): Promise<Editor> {
  let api: DocumentEditorApi | null = null;
  await act(async () => {
    root.render(
      createElement(NextIntlClientProvider, {
        locale: "en",
        messages,
        children: createElement(DocumentEditor, { value, apiRef: (next) => { api = next; } }),
      }),
    );
    await settle();
  });
  return (api as DocumentEditorApi | null)!.editor()!;
}

async function openImage(index: number) {
  await act(async () => host.querySelectorAll<HTMLElement>("[data-image-open]")[index].click());
}

const imageSources = (editor: Editor) => {
  const sources: string[] = [];
  editor.state.doc.descendants((node) => {
    if (node.type.name === "image") sources.push(node.attrs.src);
  });
  return sources;
};

async function confirmRemoval() {
  await act(async () => reader().onRemove!());
  const dialog = document.querySelector('[role="alertdialog"]')!;
  const title = dialog.textContent;
  const confirm = [...dialog.querySelectorAll("button")].find((button) => button.textContent === "Remove")!;
  await act(async () => { confirm.click(); await settle(); });
  return title;
}

it("moves through every image of the text in order, nested ones included", async () => {
  await mount(THREE_IMAGES);
  await openImage(0);
  expect(reader()).toMatchObject({ src: FIRST, fileName: "First" });
  expect(reader().navigation?.onPrevious).toBeUndefined();

  await act(async () => reader().navigation!.onNext!());
  // An image without a caption takes the block's name, never its neighbour's.
  expect(reader()).toMatchObject({ src: SECOND, downloadHref: SECOND, fileName: "Image", open: true });

  await act(async () => reader().navigation!.onNext!());
  expect(reader()).toMatchObject({ src: THIRD, fileName: "Third" });
  expect(reader().navigation?.onNext).toBeUndefined();

  await act(async () => reader().navigation!.onPrevious!());
  expect(reader().src).toBe(SECOND);
});

it("opens on the clicked image again after the reader moved away from it", async () => {
  await mount(THREE_IMAGES);
  await openImage(1);
  expect(reader().src).toBe(SECOND);
  await act(async () => reader().navigation!.onPrevious!());
  await act(async () => reader().onOpenChange(false));
  await openImage(1);
  expect(reader().src).toBe(SECOND);
});

it("shows no navigation for a single image", async () => {
  await mount(`![Alone](${FIRST})`);
  await openImage(0);
  expect(reader().src).toBe(FIRST);
  expect(reader().navigation).toBeUndefined();
});

it("removes the image on screen, not the one the reader opened on", async () => {
  const editor = await mount(THREE_IMAGES);
  await openImage(0);
  await act(async () => reader().navigation!.onNext!());
  await act(async () => reader().navigation!.onNext!());
  // Someone else writes above it while the reader is open.
  await act(async () => { editor.commands.insertContentAt(0, "<p>Added meanwhile</p>"); });
  expect(await confirmRemoval()).toContain("“Third”");
  expect(imageSources(editor)).toEqual([FIRST, SECOND]);
  expect(editor.getText()).toContain("Added meanwhile");
  expect(editor.getText()).toContain("Quoted");
});
