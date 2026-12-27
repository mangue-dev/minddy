import { describe, expect, it } from "vitest";
import { LAST_BOARD_MS, parseLastBoard } from "./last-board";

const NOW = 1_800_000_000_000;

describe("the board to go back to", () => {
  it("is the last one seen, a project's or My issues", () => {
    expect(parseLastBoard(JSON.stringify({ projectId: "p", at: NOW - 1 }), NOW)).toEqual({ projectId: "p", at: NOW - 1 });
    expect(parseLastBoard(JSON.stringify({ projectId: null, at: NOW }), NOW)).toEqual({ projectId: null, at: NOW });
  });

  it("is forgotten after a while, and when it cannot be read", () => {
    expect(parseLastBoard(JSON.stringify({ projectId: "p", at: NOW - LAST_BOARD_MS - 1 }), NOW)).toBeNull();
    for (const raw of [null, "{", "null", "{}", JSON.stringify({ projectId: 3, at: NOW })]) expect(parseLastBoard(raw, NOW)).toBeNull();
  });
});
