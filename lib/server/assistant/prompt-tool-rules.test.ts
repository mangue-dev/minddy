// A tool family's rules reach the model only in a turn that offers the
// family (MIN-996): a mention or a routine is not told how to set reminders
// it cannot set, and a turn without web search is not told to search.
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { buildGlobalSystemPrompt, buildSharedRules, buildSystemPrompt, toolRulesFor } = await import("./prompt");
const { NUMO_TOOL_NAMES } = await import("./tool-policy");
const { TOOL_FAMILIES } = await import("./tool-families");

const ALL_TOOLS: ReadonlySet<string> = new Set(NUMO_TOOL_NAMES);

function without(names: readonly string[]): ReadonlySet<string> {
  return new Set([...ALL_TOOLS].filter((name) => !names.includes(name)));
}

/**
 * The pull request rule covers the read tools and the link tool as well as the
 * pullRequestActions family, so any of them gives it.
 */
const PULL_REQUEST_TOOLS = [
  "list_pull_requests", "read_pull_request", "link_pull_request", ...TOOL_FAMILIES.pullRequestActions.tools,
];

/** The families that have a rule, with the line that opens it. */
const RULED = Object.entries(TOOL_FAMILIES).flatMap(([family, meta]: [string, { tools: readonly string[] }]) => {
  const tools = family === "pullRequestActions" ? PULL_REQUEST_TOOLS : meta.tools;
  const rule = toolRulesFor(new Set(tools));
  return rule ? [{ family, tools, rule, heading: rule.slice(0, rule.indexOf("\n")) }] : [];
});

const project = {
  id: "p1",
  name: "Minddy",
  key: "MIND",
  statusCounts: {},
  recentIssues: [],
  members: [],
  objectives: [],
  categories: [],
};

describe("tool-family rules in Numo's prompt", () => {
  it("covers the families whose use the prompt explains", () => {
    expect(RULED.map(({ family }) => family)).toEqual(
      expect.arrayContaining(["routines", "reminders", "journal", "webSearch", "pullRequestActions", "mcpConnections"]),
    );
  });

  for (const { family, tools, rule, heading } of RULED) {
    it(`gives the ${family} rules when the turn offers them`, () => {
      expect(buildSharedRules("en", ALL_TOOLS)).toContain(rule);
    });

    it(`leaves the ${family} rules out when none of their tools is offered`, () => {
      const rules = buildSharedRules("en", without(tools));
      expect(rules).not.toContain(heading);
      // The neighbouring rules stay, without a gap where the block was.
      expect(rules).toContain("- **Notes to the user (notify_me)**");
      expect(rules).not.toMatch(/\n\s*\n- \*\*(Notes to the user|Pull requests|MCP connections)/);
    });

    // A reminder's own turn, for one, may list reminders but not change them.
    it(`keeps the ${family} rules while any one of their tools is offered`, () => {
      for (const name of tools) {
        expect(buildSharedRules("en", without(tools.filter((other) => other !== name))), name).toContain(heading);
      }
    });
  }

  it("leaves the long pull request and MCP blocks out of a turn without their tools", () => {
    const rules = buildSharedRules("en", without([...PULL_REQUEST_TOOLS, ...TOOL_FAMILIES.mcpConnections.tools]));
    expect(rules).not.toContain("**Pull requests (");
    expect(rules).not.toContain("**MCP connections (");
    expect(rules).toContain("merging a pull request");
  });

  it("applies to the project and the global prompt alike", () => {
    const { tools, heading } = RULED.find(({ family }) => family === "reminders")!;
    const offered = without(tools);
    expect(buildSystemPrompt(project, "en", offered)).not.toContain(heading);
    expect(buildGlobalSystemPrompt("en", offered)).not.toContain(heading);
    expect(buildSystemPrompt(project, "en", ALL_TOOLS)).toContain(heading);
  });
});
