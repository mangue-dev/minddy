// @vitest-environment jsdom
import { act, useRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useImageZoom } from "./use-image-zoom";

let root: Root;
let host: HTMLDivElement;

function Frame({ src, returning = false }: { src: string; returning?: boolean }) {
  const frame = useRef<HTMLDivElement>(null);
  const zoomed = useImageZoom(frame, src, returning);
  return <div ref={frame} data-frame="" data-zoomed={zoomed}><img src={src} alt="" /></div>;
}

const show = async (src: string, returning = false) => {
  await act(async () => root.render(<Frame src={src} returning={returning} />));
  // The effect asks for d3 once rendered.
  await act(() => vi.dynamicImportSettled());
};
const frame = () => host.querySelector<HTMLElement>("[data-frame]")!;
const image = () => host.querySelector("img")!;
/** A scroll on the frame; returns whether the page was kept from scrolling. */
const wheel = async (deltaY: number, clientX = 0, clientY = 0) => {
  const event = new WheelEvent("wheel", { deltaY, clientX, clientY, bubbles: true, cancelable: true });
  await act(async () => { frame().dispatchEvent(event); });
  return event.defaultPrevented;
};

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(300);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await show("a.png");
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("zooms on the pointer with the wheel, and never below the whole image", async () => {
  expect(await wheel(-500, 100, 50)).toBe(true);
  // 2^(500 × 0.002) = 2: the point under the pointer stays in place.
  expect(image().style.transform).toBe("translate(-100px, -50px) scale(2)");
  expect(frame().dataset.zoomed).toBe("true");

  expect(await wheel(5000, 100, 50)).toBe(true);
  expect(image().style.transform).toBe("");
  expect(frame().dataset.zoomed).toBe("false");
  // The page behind does not scroll or zoom instead.
  expect(await wheel(5000)).toBe(true);
});

it("enlarges on a double click, and shows the whole image on the next one", async () => {
  const doubleClick = () => act(async () => {
    frame().dispatchEvent(new MouseEvent("dblclick", { bubbles: true, cancelable: true }));
  });
  await doubleClick();
  expect(image().style.transform).toContain("scale(2.5)");
  await doubleClick();
  expect(image().style.transform).toBe("");
});

it("shows the next image whole, and goes back to size on the way out", async () => {
  await wheel(-500);
  await show("b.png");
  expect(image().style.transform).toBe("");
  expect(frame().dataset.zoomed).toBe("false");

  await wheel(-500);
  await show("b.png", true);
  expect(image().style.transform).toBe("");
});
