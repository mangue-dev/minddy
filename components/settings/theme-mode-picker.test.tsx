// @vitest-environment jsdom

import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ThemeModePicker, type ThemeModeValue } from "./theme-mode-picker";

let root: Root;
let container: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const LABELS = { light: "Light", dark: "Dark", system: "System" };
const APPEARANCE = { light: "minddy-light", dark: "nord-dark" } as const;

function Picker({ initial, onChange }: { initial: ThemeModeValue | ""; onChange?: (value: ThemeModeValue) => void }) {
  const [value, setValue] = useState(initial);
  return (
    <ThemeModePicker
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
      appearance={APPEARANCE}
      labels={LABELS}
      ariaLabel="Theme"
    />
  );
}

const radios = () => [...container.querySelectorAll<HTMLButtonElement>("[role=radio]")];
const checked = () => radios().map((radio) => radio.getAttribute("aria-checked"));

it("reads as a named radio group of three cards", async () => {
  await act(async () => root.render(createElement(Picker, { initial: "dark" })));
  expect(container.querySelector("[role=radiogroup]")?.getAttribute("aria-label")).toBe("Theme");
  expect(radios().map((radio) => radio.textContent)).toEqual(["Light", "Dark", "System"]);
  expect(checked()).toEqual(["false", "true", "false"]);
});

it("chooses nothing while the theme is still unknown", async () => {
  await act(async () => root.render(createElement(Picker, { initial: "" })));
  expect(checked()).toEqual(["false", "false", "false"]);
});

it("reports the card that is clicked", async () => {
  const onChange = vi.fn();
  await act(async () => root.render(createElement(Picker, { initial: "light", onChange })));
  await act(async () => {
    radios()[2].dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
  expect(onChange).toHaveBeenCalledWith("system");
  expect(checked()).toEqual(["false", "false", "true"]);
});

it("previews each mode in the account's own palettes", async () => {
  await act(async () => root.render(createElement(Picker, { initial: "light" })));
  const previews = (card: HTMLElement) =>
    [...card.querySelectorAll("[data-theme-miniature]")].map((node) => node.getAttribute("data-theme-miniature"));
  const [light, dark, system] = radios();
  expect(previews(light)).toEqual(["minddy-light"]);
  expect(previews(dark)).toEqual(["nord-dark"]);
  // System: the light palette, with the dark one over its right half.
  expect(previews(system)).toEqual(["minddy-light", "nord-dark"]);
});
