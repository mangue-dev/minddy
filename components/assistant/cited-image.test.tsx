// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { MessageResponse } from "@/components/ai-elements/message";
import { TooltipProvider } from "@/components/ui/tooltip";
import { withCitedImages } from "@/lib/markdown-cited-images";
import { CitedImagesProvider, CitedMarkdownImg } from "./cited-image";

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const SHOTS = [
  { name: "docs/shot.png", src: "docs/shot.png", preview: "data:image/png;base64,AAAA" },
  { name: "docs/second.png", src: "docs/second.png", preview: "data:image/png;base64,BBBB" },
];

async function render(text: string) {
  const cited = withCitedImages(text, SHOTS);
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
      <TooltipProvider>
        <CitedImagesProvider refs={cited.refs}>
          <MessageResponse components={{ img: CitedMarkdownImg }}>{cited.text}</MessageResponse>
        </CitedImagesProvider>
      </TooltipProvider>
    </NextIntlClientProvider>,
  ));
}

describe("CitedMarkdownImg", () => {
  it("draws a cited local image with its preview, and one without by its file name only (MIN-1203)", async () => {
    await render("Before: ![Login](docs/shot.png)\n\nAfter: ![](/Users/someone/repo/out/after.png)");
    const image = host.querySelector("img");
    expect(image?.getAttribute("src")).toBe("data:image/png;base64,AAAA");
    expect(image?.getAttribute("alt")).toBe("Login");
    expect(host.querySelector('[role="img"]')?.getAttribute("aria-label")).toBe("No preview of after.png");
    expect(host.innerHTML).not.toContain("/Users/someone");
    expect(host.textContent).not.toContain("blocked");
  });

  it("draws an image stored in minddy from its own address (MIN-1353)", async () => {
    const src = "/api/attachments/file?path=projects%2Fp1%2Fshot.png";
    await render(`![Upload](${src})\n\n![Login](docs/shot.png)`);
    expect(host.querySelector("img[alt='Upload']")?.getAttribute("src")).toBe(src);
    expect(host.querySelector("img[alt='Login']")?.getAttribute("src")).toBe("data:image/png;base64,AAAA");
    expect(host.querySelector('[role="img"]')).toBeNull();
  });

  it("opens one reader for the answer, which moves through its previews", async () => {
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
    await render("![Login](docs/shot.png)\n\n![](/missing.png)\n\n![Settings](docs/second.png)");
    await act(async () => (host.querySelector("img[alt='Login']") as HTMLImageElement).click());
    const dialog = () => document.querySelector("dialog[open]");
    expect(dialog()?.getAttribute("aria-label")).toBe("Login");
    // The file without a preview is skipped.
    await act(async () => (document.querySelector("button[aria-label='Next file']") as HTMLButtonElement).click());
    expect(dialog()?.getAttribute("aria-label")).toBe("Settings");
    expect(dialog()?.querySelector("img")?.getAttribute("src")).toBe("data:image/png;base64,BBBB");
    expect((document.querySelector("button[aria-label='Next file']") as HTMLButtonElement).disabled).toBe(true);
  });
});
