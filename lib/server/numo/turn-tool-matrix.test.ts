import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it, vi } from "vitest";

/**
 * Which tools each kind of Numo turn offers, and what `executeTool` answers
 * when the model calls one anyway (MIN-1107). The turn runs through the real
 * `executeNumoTurn`, tool catalog, tool policy and admin registry; only the
 * database, the model and the prompt text are faked. Each tool is then called
 * with empty arguments on a database that refuses every access, so a refusal
 * decided by the turn's kind is written in full and a call that reached its
 * handler reads "Tool execution failed".
 *
 * The snapshot is a security contract: a change in it widens or narrows what
 * an unattended, shared or read-only turn may do.
 */

vi.mock("server-only", () => ({}));

const USER = "70000000-0000-4000-8000-000000000001";
const PROJECT = "70000000-0000-4000-8000-000000000002";
const TURN = "70000000-0000-4000-8000-000000000003";
const CONVERSATION = "70000000-0000-4000-8000-000000000004";

const h = vi.hoisted(() => ({
  turn: null as Record<string, unknown> | null,
  access: null as Record<string, unknown> | null,
  /** While true, every database access throws: the tool calls run then. */
  toolPhase: false,
  adminLive: false,
  processChat: vi.fn(),
}));

class DatabaseTouched extends Error {}

/** A client whose every query throws: what a tool reaches once it runs. */
const closedDatabase = new Proxy({}, {
  get() {
    throw new DatabaseTouched("database touched");
  },
}) as SupabaseClient;

function queryFor(table: string) {
  const query: Record<string, unknown> = {};
  for (const method of ["select", "update", "insert", "eq", "neq", "is", "not", "in", "or", "lte", "lt",
    "gt", "gte", "contains", "order", "limit", "range"]) {
    query[method] = () => query;
  }
  query.single = async () => ({ data: table === "numo_assistant_turns" ? h.turn : null, error: null });
  query.maybeSingle = async () => ({ data: table === "numo_assistant_turns" ? h.turn : null, error: null });
  query.then = (resolve: (value: unknown) => unknown) => Promise.resolve({
    data: table === "assistant_messages"
      ? [{ id: "user-message", turn_id: TURN, role: "user", content: "Hello", tool_calls: null,
          tool_call_id: null, tool_name: null, metadata: {}, context: null, created_at: "2026-12-01T00:00:00Z" }]
      : [],
    error: null,
    count: 0,
  }).then(resolve);
  return query;
}

const turnService = {
  auth: { admin: { getUserById: async () => ({ data: null, error: { message: "unreadable" } }) } },
  from: (table: string) => queryFor(table),
  rpc: async (name: string, args: Record<string, unknown> = {}) => {
    if (name === "claim_numo_turn") {
      h.turn = { ...h.turn, status: "running", claim_token: args.p_claim_token, attempts: 1 };
      return { data: [h.turn], error: null };
    }
    if (name === "checkpoint_numo_turn") {
      h.turn = { ...h.turn, status: args.p_status, checkpoint: args.p_checkpoint };
      return { data: [h.turn], error: null };
    }
    return { data: true, error: null };
  },
} as unknown as SupabaseClient;

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => (h.toolPhase ? closedDatabase : turnService),
}));
vi.mock("@/lib/server/assistant/loop", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/server/assistant/loop")>(),
  processChat: (...args: unknown[]) => h.processChat(...args),
}));
vi.mock("@/lib/server/assistant/prompt", () => ({
  buildClockBlock: () => "",
  buildGlobalSystemPrompt: () => "System",
  buildPageContextBlock: () => "",
  buildProjectSnapshotBlock: () => "",
  buildSystemPrompt: () => "Project system",
}));
vi.mock("@/lib/server/assistant/prompt-context", () => ({ gatherProjectPromptContext: async () => ({}) }));
vi.mock("@/lib/server/assistant/skills", () => ({
  authorizedSkillsNotes: async (_client: unknown, metadata: unknown[]) => metadata.map(() => ""),
}));
vi.mock("@/lib/server/assistant/documentation-help", () => ({ buildDocumentationHelpPrompt: async () => "Help" }));
vi.mock("./memory-prompt", () => ({ loadNumoMemoryPrompt: async () => null }));
vi.mock("./journal-prompt", () => ({ loadNumoJournalPrompt: async () => null }));
vi.mock("./project-instructions-prompt", () => ({ loadProjectAiInstructionsPrompt: async () => "" }));
vi.mock("@/lib/server/routine-runs", () => ({ routineHistoryForPrompt: async () => [] }));
vi.mock("@/lib/server/ai-usage", () => ({ recordAiUsage: async () => {}, spentFromNumoOperation: async () => 0 }));
vi.mock("@/lib/server/usage", () => ({ getUserUsage: async () => null }));
vi.mock("@/lib/server/ai-consent", () => ({
  assertAiAllowedInBackground: async () => {},
  assertAiConsent: async () => {},
  runAsBackgroundAiWork: <T>(work: () => Promise<T>) => work(),
}));
vi.mock("@/lib/server/project-access", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/server/project-access")>(),
  getProjectAccess: async () => h.access,
}));
vi.mock("@/lib/server/routine-hooks", () => ({ notifyRoutineOfNumoTurn: async () => {} }));
vi.mock("./watch-clock", () => ({ notifyReminderOfNumoTurn: async () => {} }));
vi.mock("./home-brief", () => ({ scheduleHomeBriefRewrite: () => {} }));
vi.mock("@/lib/server/mention-access", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/server/mention-access")>(),
  markdownForReader: async (_userId: string, markdown: string) => markdown,
}));
vi.mock("@/lib/server/ai-runtime", () => ({
  resolveAiRuntime: async () => ({
    apiKey: "key", mode: "platform", provider: "generic", baseUrl: "http://localhost", model: "model",
    requestProfile: { usageAccounting: false, streamUsage: false, outputTokenField: "max_tokens",
      defaultMaxOutputTokens: 4096, attribution: false, promptCaching: false },
  }),
}));
vi.mock("@/lib/server/admin", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/server/admin")>(),
  isAdminAccountLive: async () => h.adminLive,
  isAdminUser: async () => h.adminLive,
}));
// Nothing reaches the network: these tools run on outside services.
vi.mock("@/lib/server/mcp-client", () => ({
  executeMcpTool: async () => { throw new DatabaseTouched("mcp"); },
  mcpToolIsReadOnly: async () => false,
}));
vi.mock("@/lib/server/mcp-setup", () => ({
  executeMcpSetupTool: async () => { throw new DatabaseTouched("mcp setup"); },
}));
vi.mock("@/lib/server/web-search", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/server/web-search")>(),
  runWebSearchTool: async () => { throw new DatabaseTouched("web"); },
}));
vi.mock("@/lib/server/link-resource", () => ({
  resolveLinkResource: async () => { throw new DatabaseTouched("link"); },
}));

const { executeNumoTurn } = await import("./turns");
const { executeTool } = await import("@/lib/server/assistant/execute-tool");
const { CONVERSATION_ASSISTANT_TOOLS } = await import("@/lib/server/assistant/tools");
const { ADMIN_ASSISTANT_TOOLS } = await import("@/lib/server/assistant/admin-tools");
const { NUMO_TOOL_NAMES } = await import("@/lib/server/assistant/tool-policy");

type Def = { function: { name: string; parameters: { properties?: Record<string, unknown> } } };

const BASE = new Map<string, Def>([...CONVERSATION_ASSISTANT_TOOLS, ...ADMIN_ASSISTANT_TOOLS]
  .map((tool) => [tool.function.name, tool as unknown as Def]));
const EVERY_TOOL = [...new Set([...NUMO_TOOL_NAMES, ...BASE.keys()])].sort();

function access(role: "owner" | "member" | "reader", canComment = role !== "reader") {
  return {
    project: { id: PROJECT, key: "MIN", name: "minddy", owner_id: role === "owner" ? USER : "someone" },
    isOwner: role === "owner",
    isMember: true,
    role,
    canWrite: role !== "reader",
    canComment,
  };
}

interface Kind {
  name: string;
  intent: Record<string, unknown>;
  access?: ReturnType<typeof access> | null;
  adminLive?: boolean;
}

const ADMIN_SESSION = { sessionId: "70000000-0000-4000-8000-000000000009", aal: "aal2", amr: [] };
const REMINDER = { watchId: "70000000-0000-4000-8000-000000000010", projectId: PROJECT, targetType: "date", targetId: null };

const KINDS: Kind[] = [
  { name: "conversation", intent: {} },
  { name: "conversation with an admin session", intent: { adminSession: ADMIN_SESSION }, adminLive: true },
  { name: "conversation with the memory switched off", intent: { memoryEnabled: false } },
  { name: "conversation without web search", intent: { webSearchEnabled: false } },
  { name: "documentation help", intent: { documentation: { articleId: "numo" } } },
  { name: "mention by a member", intent: { triggerSource: "mention", projectId: PROJECT }, access: access("member") },
  { name: "mention by a reader who may not comment", intent: { triggerSource: "mention", projectId: PROJECT },
    access: access("reader", false) },
  { name: "mention by a reader who may comment", intent: { triggerSource: "mention", projectId: PROJECT },
    access: access("reader", true) },
  { name: "routine occurrence", intent: { routineId: "70000000-0000-4000-8000-000000000011", projectId: PROJECT,
    routineOrigin: "manual", adminSession: ADMIN_SESSION }, access: access("owner"), adminLive: true },
  // Started by someone else's action: no call through the owner's connections (MIN-1172).
  { name: "routine occurrence triggered by an event", intent: { routineId: "70000000-0000-4000-8000-000000000011",
    projectId: PROJECT, routineOrigin: "event" }, access: access("owner") },
  { name: "one-off reminder", intent: { reminder: REMINDER, projectId: PROJECT }, access: access("member") },
  { name: "recurring reminder with grants", intent: {
    reminder: { ...REMINDER, recurring: { firedAt: "2026-12-01T18:00:00Z", grants: ["administration", "notification"] } },
    projectId: PROJECT }, access: access("member"), adminLive: true },
  { name: "background wake of an admin account", intent: { wake: { batchId: "batch-1" } }, adminLive: true },
  { name: "background wake", intent: { wake: { batchId: "batch-1" } } },
  { name: "mention on a pull request from the app", intent: { triggerSource: "mention", repliesOnForge: true,
    projectId: PROJECT }, access: access("member") },
  { name: "forge review of a read-only project", intent: { triggerSource: "mention", readOnlyProject: true,
    projectId: PROJECT }, access: access("member") },
  // A chat stays cross-project, unlike a mention: the Reader's role is enforced per call.
  { name: "conversation held by a project Reader", intent: { projectId: PROJECT },
    access: access("reader", false) },
];

function extraParameters(tool: Def): string {
  const base = BASE.get(tool.function.name)?.function.parameters.properties ?? {};
  const added = Object.keys(tool.function.parameters.properties ?? {}).filter((key) => !(key in base));
  return added.length > 0 ? ` +${added.join(" +")}` : "";
}

async function outcome(toolName: string, context: Record<string, unknown>): Promise<string> {
  try {
    const execution = await executeTool(toolName, {}, {
      ...context, supabase: closedDatabase, service: closedDatabase, toolCallId: "call-1",
    } as never);
    const error = (execution.result as { error?: unknown } | null)?.error;
    if (execution.success) return "ran";
    return typeof error === "string" ? error : JSON.stringify(execution.result);
  } catch (error) {
    return `throws ${(error as Error).constructor.name}`;
  }
}

async function matrixFor(kind: Kind): Promise<string> {
  h.toolPhase = false;
  h.access = kind.access ?? null;
  h.adminLive = kind.adminLive ?? false;
  h.turn = {
    id: TURN, conversation_id: CONVERSATION, user_id: USER, request_id: "request", run_id: "run",
    status: "queued", checkpoint: {}, model: "model", reasoning_level: "medium", attempts: 0, cost_usd: 0,
    intent: { projectId: null, locale: "en", timezone: "UTC", numoDefaultStatus: "triage",
      webSearchEnabled: true, ...kind.intent },
  };
  h.processChat.mockReset().mockResolvedValue({
    fullContent: "Done.", finalReasoning: null, generations: [], suspension: null,
  });
  await executeNumoTurn({ turnId: TURN, readClient: turnService });
  expect(h.processChat).toHaveBeenCalledTimes(1);
  const [, sent, , context] = h.processChat.mock.calls[0] as [unknown, Def[], unknown, Record<string, unknown>];
  const pool = [...sent, ...((context.deferredTools as Def[] | undefined) ?? [])];
  const offered = new Map(pool.map((tool) => [tool.function.name, tool]));
  const lines = [
    `## ${kind.name}`,
    `sent: ${sent.map((tool) => tool.function.name).join(", ")}`,
    `catalog sha256: ${createHash("sha256").update(JSON.stringify(pool)).digest("hex")}`,
  ];
  h.toolPhase = true;
  for (const name of EVERY_TOOL) {
    const tool = offered.get(name);
    const offer = tool ? `offered${extraParameters(tool)}` : "hidden";
    lines.push(`${name} | ${offer} | ${await outcome(name, context)}`);
  }
  const unknown = [...offered.keys()].filter((name) => !EVERY_TOOL.includes(name));
  if (unknown.length > 0) lines.push(`also offered: ${unknown.join(", ")}`);
  return lines.join("\n");
}

describe("Numo tool access by turn kind", () => {
  const sections: string[] = [];
  beforeAll(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("offers and refuses the same tools for every kind of turn", async () => {
    for (const kind of KINDS) sections.push(await matrixFor(kind));
    await expect(`${sections.join("\n\n")}\n`).toMatchFileSnapshot("./__snapshots__/turn-tool-matrix.txt");
  }, 120_000);
});
