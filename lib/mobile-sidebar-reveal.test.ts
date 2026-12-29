// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { sidebarGestureIntent, sidebarGestureIsReserved, sidebarSettlesOpen } from "./mobile-sidebar-reveal";

describe("reading the gesture", () => {
  it("leaves tap jitter and vertical scrolling to the page", () => {
    expect(sidebarGestureIntent(4, 3)).toBe("pending");
    expect(sidebarGestureIntent(10, 30)).toBe("vertical");
    expect(sidebarGestureIntent(20, 18)).toBe("vertical");
    expect(sidebarGestureIntent(30, 10)).toBe("horizontal");
    expect(sidebarGestureIntent(-30, 10)).toBe("horizontal");
  });

  it("settles a slow drag by its place and a flick by its direction", () => {
    expect(sidebarSettlesOpen({ offset: 130, width: 320, velocity: 0.1, from: "closed" })).toBe(true);
    expect(sidebarSettlesOpen({ offset: 90, width: 320, velocity: 0.1, from: "closed" })).toBe(false);
    expect(sidebarSettlesOpen({ offset: 190, width: 320, velocity: -0.1, from: "open" })).toBe(false);
    expect(sidebarSettlesOpen({ offset: 230, width: 320, velocity: -0.1, from: "open" })).toBe(true);
    expect(sidebarSettlesOpen({ offset: 30, width: 320, velocity: 0.6, from: "closed" })).toBe(true);
    expect(sidebarSettlesOpen({ offset: 290, width: 320, velocity: -0.6, from: "open" })).toBe(false);
  });
});

describe("what keeps its own gesture", () => {
  let area: HTMLElement;
  beforeEach(() => {
    document.body.innerHTML = `<div id="area">
      <p id="text">Text</p>
      <div id="board" style="overflow-x: auto"><span id="card">Card</span></div>
      <div id="editor" contenteditable="true" tabindex="0"><span id="words">Words</span></div>
      <div role="slider"><span id="thumb"></span></div>
      <div style="touch-action: none"><span id="handle"></span></div>
    </div>`;
    area = document.getElementById("area")!;
    Object.defineProperties(document.getElementById("board"), { clientWidth: { value: 300 }, scrollWidth: { value: 900 } });
  });
  afterEach(() => { document.body.innerHTML = ""; });
  const reserved = (id: string, direction: "left" | "right" = "right") => sidebarGestureIsReserved(document.getElementById(id)!, area, direction);

  it("lets plain content open the sidebar", () => {
    expect(reserved("text")).toBe(false);
  });

  it("opens from the first column of a board, and scrolls back from the others", () => {
    expect(reserved("card")).toBe(false);
    expect(reserved("card", "left")).toBe(true);
    document.getElementById("board")!.scrollLeft = 300;
    expect(reserved("card")).toBe(true);
  });

  it("keeps the gesture in an editor only while it is being typed in", () => {
    expect(reserved("words")).toBe(false);
    document.getElementById("editor")!.focus();
    expect(reserved("words")).toBe(true);
  });

  it("leaves sliders and drag handles alone", () => {
    expect(reserved("thumb")).toBe(true);
    expect(reserved("handle")).toBe(true);
  });
});
