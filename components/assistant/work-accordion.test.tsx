// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { WorkAccordion } from "./work-accordion";

/** When the page was served, long before the turn. */
const SERVED = new Date("2026-12-22T09:00:00Z");
const STARTED = "2026-12-22T10:00:00.000Z";
const at = (seconds: number) => new Date(Date.parse(STARTED) + seconds * 1000);

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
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

const render = (key: string, props: { active: boolean; endedAt?: string | null }) => act(async () => root.render(
  <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages} now={SERVED}>
    <WorkAccordion key={key} startedAt={STARTED} endedAt={props.endedAt ?? null} active={props.active}>work</WorkAccordion>
  </NextIntlClientProvider>,
));

it("shows the real elapsed time from its first render, mounted again mid-turn included", async () => {
  vi.setSystemTime(at(12));
  await render("pending", { active: true });
  expect(host.textContent).toContain("Working for 12 seconds");
  // The CLI echoed the message: the turn takes another key.
  vi.setSystemTime(at(14));
  await render("echoed", { active: true });
  expect(host.textContent).toContain("Working for 14 seconds");
  await act(async () => vi.advanceTimersByTime(1000));
  expect(host.textContent).toContain("Working for 15 seconds");
});

it("counts from now when a paused turn resumes", async () => {
  vi.setSystemTime(at(5));
  await render("turn", { active: true });
  await render("turn", { active: false, endedAt: at(5).toISOString() });
  vi.setSystemTime(at(40));
  await render("turn", { active: true });
  expect(host.textContent).toContain("Working for 40 seconds");
});

it("counts in hours past sixty minutes, without a zero of minutes", async () => {
  await render("long", { active: false, endedAt: at(67 * 60 + 20).toISOString() });
  expect(host.textContent).toContain("Worked for 1 hour and 7 minutes");
  await render("exact", { active: false, endedAt: at(2 * 3600).toISOString() });
  expect(host.textContent).toBe("Worked for 2 hours");
  vi.setSystemTime(at(3 * 3600 + 60));
  await render("running", { active: true });
  expect(host.textContent).toContain("Working for 3 hours and 1 minute");
});
