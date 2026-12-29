// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { trackRowDrag, type RowDropTarget } from "./database-row-drag";

const ROW_HEIGHT = 40;
const IDS = ["a", "b", "c"];

let table: HTMLTableElement;
let onTarget: ReturnType<typeof vi.fn<(target: RowDropTarget | null) => void>>;
let onDrop: ReturnType<typeof vi.fn<(target: RowDropTarget) => void>>;

beforeEach(() => {
  vi.stubGlobal("requestAnimationFrame", () => 0);
  vi.stubGlobal("cancelAnimationFrame", () => {});
  document.body.innerHTML = `<table><tbody>${IDS.map((id) => `<tr data-entry-id="${id}"><td>${id}</td></tr>`).join("")}</tbody></table>`;
  table = document.querySelector("table")!;
  const rows = [...table.querySelectorAll("tr")];
  rows.forEach((row, index) => {
    row.getBoundingClientRect = () => new DOMRect(0, index * ROW_HEIGHT, 300, ROW_HEIGHT);
  });
  document.elementFromPoint = (_x, y) => rows[Math.floor(y / ROW_HEIGHT)] ?? null;
  onTarget = vi.fn();
  onDrop = vi.fn();
});
afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

const pointer = (type: string, y: number) =>
  window.dispatchEvent(new MouseEvent(type, { clientX: 10, clientY: y, bubbles: true, cancelable: true }));

function press() {
  trackRowDrag({
    start: new MouseEvent("mousedown", { clientX: 10, clientY: 5 }),
    table,
    dragged: ["a"],
    onBegin: () => {},
    onTarget,
    onDrop,
    onEnd: () => {},
  });
}

it("reports a row or half only when the pointer reaches it, then drops there", () => {
  press();
  for (const y of [12, 20, 42, 48, 55, 65, 75, 82]) pointer("mousemove", y);
  expect(onTarget.mock.calls.map(([target]) => target)).toEqual([
    { id: "b", above: true },
    { id: "b", above: false },
    { id: "c", above: true },
  ]);
  pointer("mouseup", 82);
  expect(onDrop).toHaveBeenCalledWith({ id: "c", above: true });
});

it("clears the drop line over the dragged row and drops nothing there", () => {
  press();
  for (const y of [45, 20, 15]) pointer("mousemove", y);
  expect(onTarget.mock.calls.map(([target]) => target)).toEqual([{ id: "b", above: true }, null]);
  pointer("mouseup", 15);
  expect(onDrop).not.toHaveBeenCalled();
});
