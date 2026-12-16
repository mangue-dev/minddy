// @vitest-environment jsdom
//
// The preview card of an external link rendered from Markdown: it opens from
// the keyboard or a hovering pointer, in the signed-in app only, and falls
// back to the site alone when the page cannot be read.
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MentionHoverProvider } from "@/components/mention-hover";
import { resetLinkCardCache } from "@/lib/link-card";
import { LinkPreviewHover } from "./link-preview-card";

let root: Root;
let host: HTMLElement;
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  resetLinkCardCache();
  fetchMock.mockReset();
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
  document.documentElement.removeAttribute("data-input-modality");
});

async function render(href: string, inApp = true) {
  const link = createElement(LinkPreviewHover, {
    href,
    children: createElement("a", { href }, "the link"),
  });
  const tree: ReactNode = inApp
    ? createElement(MentionHoverProvider, { card: ({ children }) => children, children: link })
    : link;
  await act(async () => root.render(tree));
}

async function focusFromKeyboard() {
  document.documentElement.setAttribute("data-input-modality", "keyboard");
  vi.useFakeTimers();
  try {
    await act(async () => {
      host.querySelector("a")!.focus();
      vi.advanceTimersByTime(500);
    });
  } finally {
    vi.useRealTimers();
  }
  // Let the card's request settle.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

const card = () => document.querySelector("[data-slot=hover-card-content]");

it("shows the page's title, description and site", async () => {
  fetchMock.mockResolvedValue(new Response(JSON.stringify({
    url: "https://www.example.com/post",
    title: "Launch notes",
    description: "What shipped this week.",
    image: null,
    site_name: "Example",
    favicon: null,
  })));
  await render("https://www.example.com/post");
  await focusFromKeyboard();
  expect(card()?.textContent).toBe("Launch notesWhat shipped this week.example.com");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("shows the site alone when the page cannot be read", async () => {
  fetchMock.mockResolvedValue(new Response("{}", { status: 400 }));
  await render("https://broken.example.com/");
  await focusFromKeyboard();
  expect(card()?.textContent).toBe("broken.example.com");
});

it("renders the link alone outside the signed-in app", async () => {
  await render("https://www.example.com/post", false);
  await focusFromKeyboard();
  expect(card()).toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
});

it("opens no card for a link to minddy itself", async () => {
  await render(`${window.location.origin}/projects/min-3f2a9c81`);
  await focusFromKeyboard();
  expect(card()).toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
});
