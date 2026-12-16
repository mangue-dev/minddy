// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import { PageIconGlyph } from "./page-icon";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let root: Root | undefined;
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = undefined;
  document.body.innerHTML = "";
});

const fallback: ReactNode = createElement("i", { "data-fallback": "" });

async function render(icon: string | null) {
  const host = document.body.appendChild(document.createElement("span"));
  root = createRoot(host);
  await act(async () => root!.render(createElement(PageIconGlyph, { icon, fallback })));
  return host;
}

describe("PageIconGlyph (MIN-1153)", () => {
  it("shows an emoji as text", async () => {
    const host = await render("📘");
    expect(host.textContent).toBe("📘");
  });

  it("draws a catalog icon", async () => {
    const host = await render("hugeicons:Rocket01");
    await act(async () => { await import("./page-icon-drawing"); });
    expect(host.querySelector("svg")).not.toBeNull();
  });

  it("shows an image, and the fallback once it fails to load", async () => {
    const src = "/api/projects/5a1e0000-0000-4000-8000-000000000001/pages/files/5a1e0000-0000-4000-8000-000000000002";
    const host = await render(src);
    const image = host.querySelector("img")!;
    expect(image.getAttribute("src")).toBe(src);
    await act(async () => { image.dispatchEvent(new Event("error")); });
    expect(host.querySelector("img")).toBeNull();
    expect(host.querySelector("[data-fallback]")).not.toBeNull();
  });

  it("shows the fallback for no icon or an unknown drawing", async () => {
    expect((await render(null)).querySelector("[data-fallback]")).not.toBeNull();
    await act(async () => root?.unmount());
    expect((await render("hugeicons:NotAnIcon")).querySelector("[data-fallback]")).not.toBeNull();
  });
});
