import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { PAGE_BODY_SYNTAX } = await import("@/lib/page-body-syntax");
const { CONVERSATION_ASSISTANT_TOOLS } = await import("./tools");

/** The page body syntax is one list for Numo and the MCP page tools (MIN-1111). */
describe("page body syntax", () => {
  it("is the start of the body description of every Numo page-writing tool", () => {
    const bodies = CONVERSATION_ASSISTANT_TOOLS.flatMap((tool) => {
      const properties = (tool.function.parameters as { properties?: Record<string, { description?: string }> }).properties;
      return properties?.markdown?.description?.startsWith("The page BODY") ? [properties.markdown.description] : [];
    });
    expect(bodies.length).toBeGreaterThan(0);
    for (const body of bodies) expect(body.startsWith(PAGE_BODY_SYNTAX)).toBe(true);
  });

  it("tells a model about callouts and that a price dollar stays plain", () => {
    expect(PAGE_BODY_SYNTAX).toContain('data-type="callout"');
    expect(PAGE_BODY_SYNTAX).toContain("a dollar that is not math, like a price, stays plain");
  });
});
