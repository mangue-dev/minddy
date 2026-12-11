// @vitest-environment jsdom

import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";

vi.mock("@hugeicons/react", () => ({ HugeiconsIcon: () => null }));

import { DateTimePicker } from "@/components/date-time-picker";

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.useFakeTimers();
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  window.matchMedia ??= ((query: string) => ({
    matches: false, media: query, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
  globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.body.innerHTML = "";
  vi.useRealTimers();
});

/** A parent that stores what the picker saves, like an issue's due date. */
function Harness({ initial, onChange, open = true }: {
  initial: string;
  onChange: (value: string | null) => void;
  open?: boolean;
}) {
  const [value, setValue] = React.useState<string | null>(initial);
  return (
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <TooltipProvider>
        <DateTimePicker
          value={value}
          open={open}
          onOpenChange={() => {}}
          onChange={(next) => { onChange(next); setValue(next); }}
        />
      </TooltipProvider>
    </NextIntlClientProvider>
  );
}

const timeField = () => document.querySelector<HTMLInputElement>('input[type="time"]')!;

/** What a native time field reports after a keystroke. */
function typeTime(value: string) {
  const input = timeField();
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  act(() => {
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

const timed = new Date(2026, 11, 11, 9, 30).toISOString();

it("saves the time once typing pauses, not at every keystroke", () => {
  const onChange = vi.fn();
  act(() => root.render(<Harness initial={timed} onChange={onChange} />));
  typeTime("01:30");
  typeTime("14:30");
  typeTime("14:45");
  expect(onChange).not.toHaveBeenCalled();
  expect(timeField().value).toBe("14:45");
  act(() => vi.advanceTimersByTime(600));
  expect(onChange).toHaveBeenCalledTimes(1);
  const saved = new Date(onChange.mock.calls[0][0]);
  expect([saved.getHours(), saved.getMinutes()]).toEqual([14, 45]);
});

it("saves the typed time at once when the field loses focus", () => {
  const onChange = vi.fn();
  act(() => root.render(<Harness initial={timed} onChange={onChange} />));
  typeTime("18:05");
  act(() => timeField().dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
  expect(onChange).toHaveBeenCalledTimes(1);
  act(() => vi.advanceTimersByTime(600));
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(timeField().value).toBe("18:05");
});

it("saves the typed time when the picker closes before the pause", () => {
  const onChange = vi.fn();
  act(() => root.render(<Harness initial={timed} onChange={onChange} />));
  typeTime("07:15");
  act(() => root.render(<Harness initial={timed} onChange={onChange} open={false} />));
  expect(onChange).toHaveBeenCalledTimes(1);
  const saved = new Date(onChange.mock.calls[0][0]);
  expect([saved.getHours(), saved.getMinutes()]).toEqual([7, 15]);
});
