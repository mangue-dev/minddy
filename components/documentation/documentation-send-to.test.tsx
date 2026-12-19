// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { toast } from "sonner";
import en from "@/messages/en.json";
import { DocumentationSendTo } from "./documentation-send-to";

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  toast: { success: vi.fn(), error: vi.fn() },
}));

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
const writeText = vi.fn().mockResolvedValue(undefined);
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

async function openMenu() {
  act(() => root.render(<NextIntlClientProvider locale="en" messages={en}>
    <DocumentationSendTo articleId="code-runner" locale="fr" />
  </NextIntlClientProvider>));
  const trigger = host.querySelector("button")!;
  expect(trigger.textContent).toContain("Send to");
  await act(async () => {
    trigger.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Enter" }));
  });
  return document.body;
}

it("opens each assistant in a new tab with a prompt naming the localized article", async () => {
  const body = await openMenu();
  const links = [...body.querySelectorAll<HTMLAnchorElement>("[role=menuitem][href]")];
  const claude = links.find(link => link.href.startsWith("https://claude.ai/"))!;
  expect(claude.target).toBe("_blank");
  const prompt = new URL(claude.href).searchParams.get("q");
  expect(prompt).toContain("https://www.minddy.app/fr/documentation/code-runner.md");
  expect(links.map(link => new URL(link.href).hostname)).toEqual(["claude.ai", "chatgpt.com", "chat.mistral.ai", "www.perplexity.ai"]);
});

it("copies the Markdown this instance serves", async () => {
  vi.stubGlobal("ClipboardItem", undefined);
  const fetchMock = vi.fn().mockResolvedValue(new Response("# Article", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  const body = await openMenu();
  const copy = [...body.querySelectorAll("[role=menuitem]")].find(item => item.textContent === "Copy as Markdown") as HTMLElement;
  await act(async () => { copy.click(); });
  await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith("Article copied as Markdown"));
  expect(fetchMock).toHaveBeenCalledWith("/fr/documentation/code-runner.md", expect.anything());
  expect(writeText).toHaveBeenCalledWith("# Article");
});

it("says so when the article can't be read", async () => {
  vi.stubGlobal("ClipboardItem", undefined);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 500 })));
  const body = await openMenu();
  const copy = [...body.querySelectorAll("[role=menuitem]")].find(item => item.textContent === "Copy as Markdown") as HTMLElement;
  await act(async () => { copy.click(); });
  await vi.waitFor(() => expect(toast.error).toHaveBeenCalledWith("Could not copy to the clipboard"));
  expect(writeText).not.toHaveBeenCalled();
});

it("hands the text to ClipboardItem in the click, where the browser has one", async () => {
  const write = vi.fn(async (items: { text: Promise<Blob> }[]) => { await items[0].text; });
  Object.defineProperty(navigator, "clipboard", { value: { write }, configurable: true });
  vi.stubGlobal("ClipboardItem", class { text: Promise<Blob>; constructor(data: Record<string, Promise<Blob>>) { this.text = data["text/plain"]; } });
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("# Article", { status: 200 })));
  const body = await openMenu();
  const copy = [...body.querySelectorAll("[role=menuitem]")].find(item => item.textContent === "Copy as Markdown") as HTMLElement;
  await act(async () => { copy.click(); });
  expect(write).toHaveBeenCalledTimes(1);
  await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith("Article copied as Markdown"));
  const blob = await write.mock.calls[0][0][0].text;
  expect([blob.type, blob.size]).toEqual(["text/plain", "# Article".length]);
});
