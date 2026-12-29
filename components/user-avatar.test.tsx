// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { UserAvatar } from "./user-avatar";

let host: HTMLDivElement;
let root: Root;
let probes: FakeImage[];

/** The requests the retry makes, settled by hand. */
class FakeImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  src = "";
  constructor() {
    probes.push(this);
  }
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  probes = [];
  vi.stubGlobal("Image", FakeImage);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const PATH = "/api/avatars/123e4567-e89b-12d3-a456-426614174000?v=1";
const SEED = `uploaded:${PATH}`;
const render = (node: ReactNode) => act(async () => root.render(<TooltipProvider>{node}</TooltipProvider>));
const images = () => [...host.querySelectorAll("img")];
const fail = (image: HTMLImageElement) => act(async () => { image.dispatchEvent(new Event("error")); });
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const settle = (probe: FakeImage, result: "onload" | "onerror") => act(async () => { probe[result]?.(); });

it("replaces an imported image that fails, then shows it again once it loads", async () => {
  await render(<UserAvatar seed={SEED} className="size-5" />);
  await fail(images()[0]);
  expect(images()).toHaveLength(0);
  expect(host.querySelector("span.size-5")).not.toBeNull();

  await wait(1_000);
  await settle(probes[0], "onerror");
  expect(images()).toHaveLength(0);
  await wait(3_000);
  expect(probes.map((probe) => probe.src)).toEqual([PATH, PATH]);
  await settle(probes[1], "onload");
  expect(images().map((image) => image.getAttribute("src"))).toEqual([PATH]);
});

it("makes one request per attempt for every avatar of the same person", async () => {
  await render([1, 2, 3].map((key) => <UserAvatar key={key} seed={SEED} />));
  for (const image of images()) await fail(image);
  await wait(1_000);
  expect(probes).toHaveLength(1);
  await settle(probes[0], "onload");
  expect(images()).toHaveLength(3);
});

it("stops after the last delay, and tries again when the network or the window returns", async () => {
  await render(<UserAvatar seed={SEED} />);
  await fail(images()[0]);
  for (let index = 0; index < 5; index++) {
    await wait(60_000);
    await settle(probes[index], "onerror");
  }
  await wait(600_000);
  expect(probes).toHaveLength(5);

  await act(async () => { window.dispatchEvent(new Event("focus")); });
  expect(probes).toHaveLength(6);
  await settle(probes[5], "onerror");
  await act(async () => { window.dispatchEvent(new Event("online")); });
  expect(probes).toHaveLength(7);
  await settle(probes[6], "onload");
  expect(images()).toHaveLength(1);
});

it("backs off when attempts succeed but the image keeps failing in the page", async () => {
  await render(<UserAvatar seed={SEED} />);
  await fail(images()[0]);
  await wait(1_000);
  await settle(probes[0], "onload");
  await fail(images()[0]);
  await wait(1_000);
  expect(probes).toHaveLength(1);
  await wait(2_000);
  expect(probes).toHaveLength(2);
});

it("stops trying once nothing shows the image", async () => {
  await render(<UserAvatar seed={SEED} />);
  await fail(images()[0]);
  await render(null);
  await wait(60_000);
  expect(probes).toHaveLength(0);
});

it("names the person and keeps the tooltip trigger while the image is missing", async () => {
  await render(<UserAvatar seed={SEED} title="Ada Lovelace" />);
  await fail(images()[0]);
  const disc = host.querySelector("[role=img]");
  expect(disc?.getAttribute("aria-label")).toBe("Ada Lovelace");
  expect(disc?.getAttribute("data-slot")).toBe("tooltip-trigger");
});

it("draws the portrait of an external identity whose image is missing", async () => {
  await render(<UserAvatar url="https://avatars.example/ada.png" seed="ada" />);
  await fail(images()[0]);
  expect(images()[0].getAttribute("src")).toMatch(/^data:image\/svg/);
});

it("catches a server-rendered image that failed before hydration", async () => {
  const avatar = <UserAvatar seed={SEED} />;
  await act(async () => root.unmount());
  host.innerHTML = renderToString(avatar);
  const image = images()[0];
  Object.defineProperty(image, "complete", { value: true });
  image.decode = () => Promise.reject(new DOMException("broken", "EncodingError"));
  await act(async () => { root = hydrateRoot(host, avatar); });
  expect(images()).toHaveLength(0);
});
