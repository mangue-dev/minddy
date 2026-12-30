// @vitest-environment jsdom
import { Activity, act, useState } from "react";
import { createRoot } from "react-dom/client";
import { motion } from "framer-motion";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ImageViewer, heroThumbnailMotion } from "./image-viewer";

/** The opacity animations handed to the browser, which times them itself. */
const fades: { keyframes: PropertyIndexedKeyframes; options: KeyframeAnimationOptions }[] = [];
let root: ReturnType<typeof createRoot>;
let container: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
  // jsdom has no Web Animations: record what a browser would be asked to play.
  vi.stubGlobal("KeyframeEffect", class {});
  vi.stubGlobal("Animation", class { finished = new Promise(() => {}); cancel() {} play() {} pause() {} });
  Element.prototype.animate = function (keyframes, options) {
    const frames = keyframes as PropertyIndexedKeyframes;
    if (frames.opacity) fades.push({ keyframes: frames, options: options as KeyframeAnimationOptions });
    return { cancel() {}, finish() {}, play() {}, pause() {}, commitStyles() {}, finished: new Promise(() => {}) } as unknown as Animation;
  };
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  fades.length = 0;
  Reflect.deleteProperty(Element.prototype, "animate");
  vi.unstubAllGlobals();
});

it("brings the thumbnail back before the closing image starts to fade", async () => {
  const layoutId = "hero";
  function Harness() {
    const [open, setOpen] = useState(true);
    return <>
      <motion.img layoutId={layoutId} {...heroThumbnailMotion(open, false, layoutId)} />
      <ImageViewer src="/image.png" alt="" label="Image" open={open} onOpenChange={setOpen} layoutId={layoutId} />
    </>;
  }
  await act(() => root.render(<NextIntlClientProvider locale="en" messages={{ Common: { close: "Close" } }}><Harness /></NextIntlClientProvider>));
  fades.length = 0;
  await act(async () => {
    document.querySelector<HTMLButtonElement>("[data-preview-close]")!.click();
    await new Promise((resolve) => setTimeout(resolve, 50));
  });

  const copy = fades.find(({ keyframes }) => Array.isArray(keyframes.opacity) && keyframes.opacity.length === 3)!;
  expect(copy.keyframes.opacity).toEqual([1, 1, 0]);
  // Any other easing bends the whole timeline, and the fade starts early.
  expect(copy.options.easing).toBe("linear");
  const fadeStart = (copy.keyframes.offset as number[])[1] * (copy.options.duration as number);
  const thumbnailBack = heroThumbnailMotion(false, false, layoutId).transition.opacity.delay * 1000;
  expect(thumbnailBack).toBeLessThan(fadeStart);
});

it("shows the open image again when its in-app tab comes back", async () => {
  // Like the browser, which refuses a dialog that is not in the document.
  HTMLDialogElement.prototype.showModal = function () {
    if (!this.isConnected) throw new DOMException("The element is not in a Document.", "InvalidStateError");
    this.setAttribute("open", "");
  };
  const render = (visible: boolean) => act(() => root.render(
    <NextIntlClientProvider locale="en" messages={{ Common: { close: "Close" } }}>
      <Activity mode={visible ? "visible" : "hidden"}>
        <ImageViewer src="/image.png" alt="" label="Image" open onOpenChange={() => {}} />
      </Activity>
    </NextIntlClientProvider>,
  ));
  await render(true);
  expect(document.querySelector("dialog[open]")).not.toBeNull();
  await render(false);
  // The other tab stays usable: no modal, and the page scrolls.
  expect(document.querySelector("dialog")).toBeNull();
  expect(document.body.style.overflow).toBe("");
  await render(true);
  expect(document.querySelectorAll("dialog[open]")).toHaveLength(1);
});
