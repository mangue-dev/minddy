// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "@/messages/en.json";

const h = vi.hoisted(() => ({
  config: { productFeedbackIntegrationEnabled: true, productFeedbackUrl: null as string | null },
  capture: vi.fn(),
  copy: vi.fn(async (_text: string) => true),
}));
vi.mock("@/lib/runtime-config-provider", () => ({ useOptionalRuntimeConfig: () => h.config }));
vi.mock("@/lib/analytics", () => ({ captureClientException: h.capture }));
vi.mock("@/lib/clipboard", () => ({ writeClipboardText: h.copy }));
vi.mock("@/components/app-link", () => ({ default: (props: React.ComponentProps<"a">) => <a {...props} /> }));
vi.mock("@/components/lazy-toaster", () => ({ LazyToaster: () => null }));
vi.mock("next/dynamic", () => ({
  default: () => ({ initialTitle, initialDescription }: { initialTitle: string; initialDescription: string }) => (
    <div role="dialog" aria-label={initialTitle}>{initialDescription}</div>
  ),
}));

const { AppCrashBoundary, ViewCrashBoundary } = await import("./app-crash-boundary");

const failure = new Error("Maximum update depth exceeded");
function Crash(): never { throw failure; }

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.spyOn(console, "error").mockImplementation(() => {});
  h.config = { productFeedbackIntegrationEnabled: true, productFeedbackUrl: null };
  h.capture.mockClear();
  h.copy.mockClear();
  window.history.replaceState(null, "", "/join/s3cret");
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host, { onCaughtError: () => {} });
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const render = (node: React.ReactNode) => act(() => root.render(
  <NextIntlClientProvider locale="en" timeZone="UTC" messages={en}>{node}</NextIntlClientProvider>,
));
const control = (name: string) =>
  [...host.querySelectorAll<HTMLElement>("button, a")].find((node) => node.textContent === name);

it("keeps the crash of one view out of the navigation around it", () => {
  render(<><nav>Tabs</nav><ViewCrashBoundary pathname="/projects/min-3f2a9c81"><Crash /></ViewCrashBoundary></>);
  expect(host.querySelector("nav")?.textContent).toBe("Tabs");
  expect(host.querySelector("h1")?.textContent).toBe("Can't show this page");
  expect(host.querySelector("dl")?.textContent).toContain("/projects/min-3f2a9c81");
  expect(host.querySelector("dl")?.textContent).toContain("Error: Maximum update depth exceeded");
  expect(control("Back to home")?.getAttribute("href")).toBe("/home");
  expect(h.capture).toHaveBeenCalledWith(failure);
});

it("offers no way back to the page that crashed", () => {
  render(<ViewCrashBoundary pathname="/home"><Crash /></ViewCrashBoundary>);
  expect(control("Reload")).toBeDefined();
  expect(control("Back to home")).toBeUndefined();
});

it("copies the report shown, without the token of the address", async () => {
  render(<AppCrashBoundary><Crash /></AppCrashBoundary>);
  await act(async () => control("Copy")!.click());
  const report = h.copy.mock.calls[0]![0];
  expect(report).toContain("- Page: /join/[token]");
  expect(report).toContain("- Error: Error: Maximum update depth exceeded");
  expect(control("Copied")).toBeDefined();
});

it("opens the feedback form with the report filled in", () => {
  render(<AppCrashBoundary><Crash /></AppCrashBoundary>);
  act(() => control("Report the problem")!.click());
  const dialog = host.querySelector('[role="dialog"]')!;
  expect(dialog.getAttribute("aria-label")).toBe("Can't show this page");
  expect(dialog.textContent).toContain("Maximum update depth exceeded");
});

it("falls back to the instance's feedback address, then to the copy alone", () => {
  h.config = { productFeedbackIntegrationEnabled: false, productFeedbackUrl: "https://feedback.example" };
  render(<AppCrashBoundary><Crash /></AppCrashBoundary>);
  expect(control("Report the problem")?.getAttribute("href")).toBe("https://feedback.example");
  h.config = { productFeedbackIntegrationEnabled: false, productFeedbackUrl: null };
  render(<AppCrashBoundary key="none"><Crash /></AppCrashBoundary>);
  expect(control("Report the problem")).toBeUndefined();
  expect(control("Copy")).toBeDefined();
});
