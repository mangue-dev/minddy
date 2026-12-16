import { describe, expect, it } from "vitest";
import { resolveWriteSource } from "./analytics-source";

describe("resolveWriteSource (MIN-1189)", () => {
  it("names the most specific provenance first", () => {
    expect(resolveWriteSource({ forge: "github", mcpKeyId: "k", actorId: "u" })).toBe("forge");
    expect(resolveWriteSource({ integrationId: "i", actorId: null })).toBe("integration");
    expect(resolveWriteSource({ viaAssistant: true, mcpKeyId: "k", actorId: "u" })).toBe("numo");
    expect(resolveWriteSource({ mcpKeyId: "k", actorId: "u" })).toBe("mcp");
    expect(resolveWriteSource({ actorId: null })).toBe("system");
    expect(resolveWriteSource({ actorId: "u" })).toBe("web");
  });
});
