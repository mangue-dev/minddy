import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

/**
 * What Numo sends a model, frozen in committed files: the tool catalog (names,
 * descriptions, parameter schemas and their order) and the system prompt for
 * the tool sets a turn can offer. Both are the prefix a provider's prompt
 * cache reuses (MIN-1001), so a change here is a contract change that shows
 * up in review. Update the files deliberately (`vitest -u`), never to make a
 * refactor pass.
 */

const { CONVERSATION_ASSISTANT_TOOLS } = await import("./tools");
const { ADMIN_ASSISTANT_TOOLS } = await import("./admin-tools");
const { buildGlobalSystemPrompt, buildSharedRules, buildSystemPrompt, toolRulesFor } = await import("./prompt");
const { deferredToolsCatalog, searchToolsDefinition, splitToolPool } = await import("./tool-loading");
const {
  CONVERSATION_ONLY_TOOLS, MEMORY_TOOLS, REMINDER_TOOLS, REMINDER_WRITE_TOOLS, ROUTINE_EXCLUDED_TOOLS, ROUTINE_OWNER_STARTED_TOOLS, WAITS_FOR_USER_TOOLS,
  numoToolCapability,
} = await import("./tool-policy");

type Tool = (typeof CONVERSATION_ASSISTANT_TOOLS)[number] | (typeof ADMIN_ASSISTANT_TOOLS)[number];

const POOL: readonly Tool[] = [...CONVERSATION_ASSISTANT_TOOLS, ...ADMIN_ASSISTANT_TOOLS];
const nameOf = (tool: Tool) => tool.function.name;
const without = (tools: readonly Tool[], ...hidden: ReadonlySet<string>[]) =>
  tools.filter((tool) => !hidden.some((set) => set.has(nameOf(tool))));
/** The reader filter of a turn: reads, and comments when the owner allows them. */
const readerPool = (canComment: boolean) => CONVERSATION_ASSISTANT_TOOLS.filter((tool) => {
  const capability = numoToolCapability(nameOf(tool));
  return capability === "personal" || capability === "read" || (canComment && capability === "comment");
});

const project = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Minddy",
  key: "MIND",
  statusCounts: { todo: 2, done: 5 },
  recentIssues: [{ id: "22222222-2222-4222-8222-222222222222", identifier: "MIND-7", title: "Ship", status: "todo" }],
  members: [
    { user_id: "33333333-3333-4333-8333-333333333333", name: "Ada", role: "owner" as const },
    { user_id: "44444444-4444-4444-8444-444444444444", name: "Linus", role: "reader" as const },
  ],
  objectives: [{ id: "55555555-5555-4555-8555-555555555555", name: "Launch", status: "in_progress" }],
  categories: [{ id: "66666666-6666-4666-8666-666666666666", name: "Bug" }],
  pages: [
    { id: "77777777-7777-4777-8777-777777777777", title: "Handbook", parent_id: null },
    { id: "88888888-8888-4888-8888-888888888888", title: "Release", parent_id: "77777777-7777-4777-8777-777777777777" },
  ],
};

/** The prompt inputs of a turn whose tool pool is `pool`, as `numo/turn-input.ts` builds them. */
function turn(pool: readonly Tool[], loaded: readonly string[] = []) {
  const { active, deferred } = splitToolPool(pool, loaded);
  const sent = deferred.length > 0 ? [...active, searchToolsDefinition()] : active;
  const offered = new Set(sent.map((tool) => tool.function.name));
  const loadable = new Set([...offered, ...deferred.map(nameOf)]);
  return { sent, offered, loadable, catalog: deferredToolsCatalog(splitToolPool(pool, []).deferred) };
}

const sha = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 16);
/** The bold label of each rule, in order: what a variant adds or drops reads at a glance. */
const ruleLabels = (rules: string) => rules.split("\n").filter((line) => line.startsWith("- **"))
  .map((line) => line.slice(4, line.indexOf("**", 4)).replace(/ \(.*\)$/, "")).join(" | ");
/** The catalog's family lines, without the heading every catalog shares. */
const catalogLines = (catalog: string) => catalog.split("\n").filter((line) => line.startsWith("- "));

/**
 * A turn's prompt as a digest: the tools change only the shared rules (the
 * rest of the prompt is frozen whole above) and the catalog appended to them.
 */
function describeTurn(offered: ReadonlySet<string>, loadable: ReadonlySet<string>, catalog = "") {
  const rules = buildSharedRules("en", offered, undefined, loadable);
  return { rules: ruleLabels(rules), sharedRules: sha(rules), catalog: catalogLines(catalog) };
}

const ALL = new Set(POOL.map(nameOf));
const fresh = turn(POOL);

/** Families named by the frozen output itself, so the variants survive a refactor of their source. */
const catalogFamilies = [...fresh.catalog.matchAll(/^- ([^:\n]+): .* \(([a-z_, ]+)\)$/gm)]
  .map(([, family, names]) => ({ family: `catalog ${family}`, names: names.split(", ") }));
const ruleFamilies = [...buildSharedRules("en", ALL).matchAll(/^- \*\*([^(*\n]+) \(([a-z_, ]+)\)\*\*/gm)]
  .map(([, family, names]) => ({ family: `rule ${family}`, names: names.split(", ") }));

describe("the Numo contract sent to the model", () => {
  it("keeps the tool catalog, in order", async () => {
    await expect(`${JSON.stringify([...POOL, searchToolsDefinition()], null, 2)}\n`)
      .toMatchFileSnapshot("./__snapshots__/numo-tool-catalog.json");
  });

  it("keeps the prompt of a fresh conversation, project and global", async () => {
    const text = [
      "=== project prompt ===",
      buildSystemPrompt(project, "en", fresh.offered, undefined, fresh.loadable) + fresh.catalog,
      "=== global prompt ===",
      buildGlobalSystemPrompt("en", fresh.offered, undefined, fresh.loadable) + fresh.catalog,
      "=== sent tools ===",
      fresh.sent.map((tool) => tool.function.name).join(", "),
      ...ruleFamilies.flatMap(({ family, names }) => [
        `=== toolRulesFor ${family} ===`, toolRulesFor(new Set(names)),
      ]),
    ].join("\n").trimEnd() + "\n";
    await expect(text).toMatchFileSnapshot("./__snapshots__/numo-prompt.snap");
  });

  it("keeps the prompt of each tool set a turn can offer", async () => {
    const pools: Record<string, readonly Tool[]> = {
      reader: readerPool(false),
      "reader who comments": readerPool(true),
      routine: without(CONVERSATION_ASSISTANT_TOOLS, WAITS_FOR_USER_TOOLS, ROUTINE_EXCLUDED_TOOLS, REMINDER_TOOLS, MEMORY_TOOLS, CONVERSATION_ONLY_TOOLS),
      "event-triggered routine": without(CONVERSATION_ASSISTANT_TOOLS, WAITS_FOR_USER_TOOLS, ROUTINE_EXCLUDED_TOOLS,
        ROUTINE_OWNER_STARTED_TOOLS, REMINDER_TOOLS, MEMORY_TOOLS, CONVERSATION_ONLY_TOOLS),
      mention: without(CONVERSATION_ASSISTANT_TOOLS, REMINDER_TOOLS, MEMORY_TOOLS, CONVERSATION_ONLY_TOOLS),
      "reminder turn": without(CONVERSATION_ASSISTANT_TOOLS, WAITS_FOR_USER_TOOLS, REMINDER_WRITE_TOOLS, MEMORY_TOOLS, CONVERSATION_ONLY_TOOLS),
      "loaded routines": POOL,
    };
    const variants: Record<string, unknown> = {
      "every tool offered": describeTurn(ALL, ALL),
      "fresh conversation": describeTurn(fresh.offered, fresh.loadable, fresh.catalog),
    };
    for (const [name, pool] of Object.entries(pools)) {
      const { offered, loadable, catalog } = turn(pool, name === "loaded routines" ? ["create_routine", "update_routine"] : []);
      variants[name] = { ...describeTurn(offered, loadable, catalog), sent: [...offered].join(", ") };
    }
    for (const { family, names } of [...catalogFamilies, ...ruleFamilies]) {
      const hidden = new Set(names);
      const { offered, loadable, catalog } = turn(POOL.filter((tool) => !hidden.has(nameOf(tool))));
      variants[`without ${family}`] = { ...describeTurn(offered, loadable), catalog: sha(catalog) };
      variants[`every tool but ${family}`] = describeTurn(
        new Set([...ALL].filter((name) => !hidden.has(name))),
        new Set([...ALL].filter((name) => !hidden.has(name))),
      );
    }
    await expect(`${JSON.stringify(variants, null, 2)}\n`)
      .toMatchFileSnapshot("./__snapshots__/numo-prompt-variants.json");
  }, 60_000);
});
