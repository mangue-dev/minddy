// @vitest-environment jsdom
//
// The preview card of a link inside an editor: it opens under a hovered link,
// gives way to a press (which opens the link's menu), and stays out of
// surfaces without a session.
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MarkdownLinkMark } from "@/components/markdown-link-mark";
import { MentionHoverProvider } from "@/components/mention-hover";
import { resetLinkCardCache } from "@/lib/link-card";
import { EditorLinkPreview } from "./link-preview";

let root: Root;
let editor: Editor;
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  resetLinkCardCache();
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => new Response(JSON.stringify({ title: "Launch notes" })));
  root = createRoot(document.body.appendChild(document.createElement("div")));
  vi.useFakeTimers();
});
afterEach(async () => {
  vi.useRealTimers();
  await act(async () => root.unmount());
  editor.destroy();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

async function render(href: string, inApp = true) {
  editor = new Editor({
    element: document.body.appendChild(document.createElement("div")),
    extensions: [StarterKit.configure({ link: false }), MarkdownLinkMark],
    content: `<p>Read <a href="${href}">the notes</a></p>`,
  });
  // jsdom lays nothing out, so a link has no line boxes.
  editor.view.dom.querySelector("a")!.getClientRects = () => [] as unknown as DOMRectList;
  const preview = createElement(EditorLinkPreview, { editor });
  await act(async () => root.render(inApp
    ? createElement(MentionHoverProvider, { card: ({ children }) => children, children: preview })
    : preview));
  // The editor announces its view on the next task.
  await act(async () => vi.advanceTimersByTimeAsync(0));
}

const card = () => document.querySelector("[data-slot=hover-card-content]");

async function pointer(type: string, target: Element, wait = 600) {
  await act(async () => {
    // jsdom has no PointerEvent.
    target.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true }), { pointerType: "mouse" }));
    await vi.advanceTimersByTimeAsync(wait);
  });
}

it("opens the page's card once the pointer rests on a link", async () => {
  await render("https://www.example.com/post");
  await pointer("pointerover", editor.view.dom.querySelector("a")!);
  expect(card()?.textContent).toContain("Launch notes");
});

it("closes when the link is pressed", async () => {
  await render("https://www.example.com/post");
  const link = editor.view.dom.querySelector("a")!;
  await pointer("pointerover", link);
  expect(card()).not.toBeNull();
  await pointer("pointerdown", link);
  expect(card()).toBeNull();
});

it("opens nothing when the pointer only crosses the link", async () => {
  await render("https://www.example.com/post");
  await pointer("pointerover", editor.view.dom.querySelector("a")!, 100);
  await pointer("pointerover", editor.view.dom.querySelector("p")!);
  expect(card()).toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
});

it("opens nothing for a link to minddy, or without a session", async () => {
  await render(`${window.location.origin}/projects/min-3f2a9c81`);
  await pointer("pointerover", editor.view.dom.querySelector("a")!);
  expect(card()).toBeNull();
  editor.destroy();
  await render("https://www.example.com/post", false);
  await pointer("pointerover", editor.view.dom.querySelector("a")!);
  expect(card()).toBeNull();
});
