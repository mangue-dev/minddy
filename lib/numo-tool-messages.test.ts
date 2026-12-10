import { describe, expect, it } from "vitest";
import {
  isCompactionMetadata,
  storedLoadedToolNames,
  storedToolResult,
  storedToolSuccess,
  toolResultMetadata,
} from "./numo-tool-messages";

/** Representative stored `metadata` values, including the shapes older releases wrote. */
describe("stored tool message metadata", () => {
  it("writes the same JSON the loop always stored", () => {
    expect(JSON.stringify(toolResultMetadata({ success: true }))).toBe('{"success":true}');
    expect(JSON.stringify(toolResultMetadata({ success: false, fullResult: { value: { a: 1 } } })))
      .toBe('{"success":false,"result":{"a":1}}');
    expect(JSON.stringify(toolResultMetadata({ success: true, loaded: { value: ["create_routine"] } })))
      .toBe('{"success":true,"loaded":["create_routine"]}');
    expect(JSON.stringify(toolResultMetadata({ success: true, fullResult: { value: 1 }, loaded: { value: undefined } })))
      .toBe('{"success":true,"result":1}');
  });

  it("reads success, defaulting to true for rows without it", () => {
    expect(storedToolSuccess({ success: false })).toBe(false);
    expect(storedToolSuccess({ success: true })).toBe(true);
    for (const legacy of [{}, null, undefined, "x", [], { success: "no" }]) {
      expect(storedToolSuccess(legacy)).toBe(true);
    }
  });

  it("reads the full result kept beside a shortened content", () => {
    expect(storedToolResult({ success: true, result: { n: 40 } })).toEqual({ value: { n: 40 } });
    expect(storedToolResult({ result: null })).toEqual({ value: null });
    expect(storedToolResult({ success: true })).toBeNull();
    expect(storedToolResult(null)).toBeNull();
  });

  it("reads the names a search_tools row loaded", () => {
    expect(storedLoadedToolNames({ success: true, loaded: ["a", "b"] })).toEqual(["a", "b"]);
    for (const legacy of [{}, null, { loaded: "a" }, { loaded: { a: 1 } }]) {
      expect(storedLoadedToolNames(legacy)).toEqual([]);
    }
  });

  it("recognizes compaction rows only by the explicit marker", () => {
    expect(isCompactionMetadata({ context_compaction: true })).toBe(true);
    expect(isCompactionMetadata({ success: true, context_compaction: true })).toBe(true);
    for (const other of [{}, null, { context_compaction: "true" }, { context_compaction: false }]) {
      expect(isCompactionMetadata(other)).toBe(false);
    }
  });
});
