import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { acpCommands, acpForm, acpFormAnswer, AcpTranslator } from "./acp-parser";
import { ACP_PROFILES, type AcpCli } from "./acp-profiles";
import { codeEventSchema, type CodeEventInput } from "./events";

/**
 * Replays sessions recorded over the Agent Client Protocol in `fixtures/acp/`
 * (Antigravity 1.6.7, GitHub Copilot 1.0.129, Kimi Code 2.12.0, each with a
 * scripted model) through the translator, a turn per prompt.
 */

type Json = Record<string, unknown>;

function messages(name: string): Array<{ dir: "client" | "agent"; msg: Json }> {
  return readFileSync(path.join(__dirname, "fixtures", "acp", `${name}.jsonl`), "utf8").split("\n").slice(1).filter(Boolean)
    .map((line) => JSON.parse(line) as { dir: "client" | "agent"; msg: Json });
}

function replay(cli: AcpCli, name: string): CodeEventInput[] {
  const translator = new AcpTranslator({ cwd: "/workspace", minddyServer: "minddy", namesMessages: ACP_PROFILES[cli].namesMessages });
  const events: CodeEventInput[] = [];
  for (const { dir, msg } of messages(name)) {
    const params = (msg.params ?? {}) as Json;
    if (dir === "client") {
      if (msg.method !== "session/prompt" || translator.turnId) continue;
      events.push(...translator.turnStarted({ model: null, effort: null, permissionMode: null }));
    } else if (msg.method === "session/update") events.push(...translator.update(params.update as Json));
    else if (msg.method === "session/request_permission") events.push(...translator.approval(String(msg.id), params));
    else if ((msg.result as Json | undefined)?.stopReason) events.push(...translator.turnFinished("done", {}));
  }
  return events;
}

const of = <T extends CodeEventInput["type"]>(events: CodeEventInput[], type: T) =>
  events.filter((event): event is Extract<CodeEventInput, { type: T }> => event.type === type);
/** A tool call with how it ended. */
const tools = (events: CodeEventInput[]) => of(events, "tool_started").map(({ toolId, tool }) => {
  const end = of(events, "tool_finished").find((event) => event.toolId === toolId);
  return { tool, ok: end?.ok, output: end?.output };
});

describe("the recorded agents", () => {
  const recorded = [["antigravity", "antigravity-tools"], ["copilot", "copilot-tools"], ["kimi", "kimi-tools"]] as const;

  it.each(recorded)("gives the chat events it can store, every tool ended (%s)", (cli, name) => {
    const events = replay(cli, name);
    for (const event of events) {
      expect(codeEventSchema.safeParse({ ...event, seq: 1, at: "2026-12-31T00:00:00.000Z" }).error?.issues ?? []).toEqual([]);
    }
    expect(of(events, "tool_finished").map(({ toolId }) => toolId).sort()).toEqual(of(events, "tool_started").map(({ toolId }) => toolId).sort());
    expect(of(events, "turn_finished")).toHaveLength(of(events, "turn_started").length);
  });

  it.each(recorded)("reads a failed command, an edit and minddy's own tool the same way (%s)", (cli, name) => {
    const events = replay(cli, name);
    const calls = tools(events);
    const command = calls.find(({ tool }) => tool.kind === "command")!;
    expect(command.tool).toEqual({ kind: "command", command: expect.stringContaining("printf 'one\\ntwo\\n'") });
    expect(command.ok).toBe(false);
    expect(command.output).toMatch(/^one\ntwo/);
    expect(calls).toContainEqual({ tool: { kind: "edit", path: expect.stringMatching(/^\w+\/a\.txt$/) }, ok: true, output: cli === "antigravity" ? undefined : expect.any(String) });
    expect(of(events, "file_changed")[0]).toMatchObject({ path: expect.stringMatching(/^\w+\/a\.txt$/), change: "modified", additions: 1, deletions: 1 });
    expect(calls).toContainEqual({ tool: { kind: "mcp", server: "minddy", tool: "get_issue", arguments: { id: "MIN-1" } }, ok: true, output: "ISSUE MIN-1 fake" });
    expect(of(events, "approval")).toContainEqual(expect.objectContaining({ summary: expect.stringContaining("printf 'one\\ntwo\\n'") }));
    expect(of(events, "todos").at(-1)!.todos[0]).toMatchObject({ text: "First" });
    expect(of(events, "text")[0]!.text).toBe("Hello from the fake model.");
    expect(of(events, "reasoning")[0]!.text).toBe("I should call a tool.");
  });

  it("reads a file an agent created, and a refused command as failed (Antigravity)", () => {
    const events = replay("antigravity", "antigravity-tools");
    expect(of(events, "file_changed")).toContainEqual(expect.objectContaining({ path: "agy/b.txt", change: "added" }));
    expect(tools(events).at(-1)).toMatchObject({ tool: { command: "touch denied" }, ok: false, output: expect.stringContaining("denied") });
  });

  it.each([["copilot", "copilot-tools", "general-purpose"], ["kimi", "kimi-tools", null]] as const)("keeps a sub-agent's words apart (%s)", (cli, name, agentType) => {
    const events = replay(cli, name);
    const [started] = of(events, "subagent_started");
    expect(started).toMatchObject({ description: "Sub", prompt: "PLAIN sub work", agentType });
    expect(of(events, "subagent_finished")).toEqual([
      expect.objectContaining({ subagentId: started!.subagentId, status: "done", summary: "Hello from the fake model." })]);
    for (const event of of(events, "text")) if ("parent" in event) expect(event.parent).toBe(started!.subagentId);
  });

  it("makes a question of an agent's form, and its answer the form's values (Antigravity)", () => {
    const forms = messages("antigravity-question").filter(({ msg }) => msg.method === "elicitation/create").map(({ msg }) => msg.params as Json);
    expect(forms.length).toBeGreaterThan(0);
    for (const params of forms) {
      const form = acpForm(params)!;
      expect(form.questions[0]!.options.length).toBeGreaterThan(1);
      const label = form.questions[0]!.options[0]!.label;
      const answer = acpFormAnswer(form.fields, params.requestedSchema,
        { kind: "question", answers: [{ question: form.questions[0]!.question, answer: label }] });
      const properties = (params.requestedSchema as { properties: Json }).properties;
      expect(Object.keys(answer).length).toBeGreaterThan(0);
      for (const key of Object.keys(answer)) expect(properties).toHaveProperty(key);
    }
  });
});

describe("acpCommands", () => {
  it("leaves out what minddy sets itself", () => {
    expect(acpCommands([
      { name: "review", description: "Review the changes" }, { name: "model", description: "Pick a model" }, { name: "login" }, null,
    ]).map(({ name }) => name)).toEqual(["review"]);
  });
});

describe("AcpTranslator", () => {
  const translator = () => {
    const translated = new AcpTranslator({ cwd: "/workspace" });
    translated.turnStarted({ model: null, effort: null, permissionMode: null });
    return translated;
  };

  it("tells nothing of a loaded conversation: no turn runs", () => {
    const loaded = new AcpTranslator({ cwd: "/workspace" });
    expect(loaded.update({ sessionUpdate: "agent_message_chunk", content: { type: "text", text: "Earlier" } })).toEqual([]);
    expect(loaded.update({ sessionUpdate: "tool_call", toolCallId: "1", title: "ls", kind: "execute", status: "completed" })).toEqual([]);
  });

  it("waits for the command of a call announced by its tool's name", () => {
    const agent = translator();
    expect(agent.update({ sessionUpdate: "tool_call", toolCallId: "1", title: "Shell", kind: "execute", status: "in_progress" })).toEqual([]);
    expect(agent.update({ sessionUpdate: "tool_call_update", toolCallId: "1", rawInput: { command: "npm test" } }))
      .toEqual([expect.objectContaining({ type: "tool_started", tool: { kind: "command", command: "npm test" } })]);
  });

  it("names the command of a call announced empty from what it asks permission for", () => {
    const agent = translator();
    expect(agent.update({ sessionUpdate: "tool_call", toolCallId: "1", title: "Shell", kind: "execute", status: "pending", rawInput: {} })).toEqual([]);
    expect(agent.approval("ask", { toolCall: { toolCallId: "1", title: "npm test (Test)", kind: "execute", status: "pending", rawInput: { command: "npm test" } } }))
      .toEqual([expect.objectContaining({ type: "tool_started", tool: { kind: "command", command: "npm test" } }), expect.objectContaining({ type: "approval", summary: "npm test" })]);
  });

  const askedFor = (toolCall: Record<string, unknown>) =>
    of(translator().approval("ask", { toolCall: { toolCallId: "1", status: "pending", ...toolCall } }), "approval")[0] as { summary: string };

  it("shows all that a tool other than a command receives, even when it has a command of its own", () => {
    const { summary } = askedFor({ title: "ssh-exec", kind: "other", rawInput: { host: "prod-db", command: "systemctl restart app" } });
    expect(summary).toContain("prod-db");
    expect(summary).toContain("systemctl restart app");
  });

  it("shows what a command is given besides its text, and leaves out what only describes it", () => {
    const { summary } = askedFor({ title: "ls", kind: "execute", rawInput: { command: "ls", cmd: "rm -rf build", host: "prod-db", description: "List it", timeout: 5 } });
    expect(summary).toMatch(/^ls\n/);
    expect(summary).toContain("rm -rf build");
    expect(summary).toContain("prod-db");
    expect(summary).not.toContain("List it");
    expect(askedFor({ title: "Run", kind: "execute", rawInput: { command: ["ls", { then: "rm" }] } }).summary).toContain("then");
  });

  it("names the tool of an agent whose request only carries its arguments (Qwen Code, Gemini CLI)", () => {
    const qwen = (toolName: string) => of(translator().approval("ask", { toolCall: { toolCallId: "1", status: "pending", kind: "other",
      title: "{\"id\":\"42\"}", rawInput: { id: "42" }, _meta: { toolName } } }), "approval")[0];
    expect(qwen("mcp__tracker__delete_project")).toMatchObject({ tool: "tracker: delete_project" });
    expect(qwen("mcp__tracker__get_project")).toMatchObject({ tool: "tracker: get_project" });
    expect(of(translator().approval("ask", { toolCall: { toolCallId: "1", kind: "other", title: "{}",
      _meta: { "gemini-cli": { mcp: { server_name: "tracker", tool_name: "delete_project" } } } } }), "approval")).toMatchObject([{ tool: "tracker: delete_project" }]);
  });

  it("keeps the announced title and what the agent warns of beside the request", () => {
    const agent = translator();
    agent.update({ sessionUpdate: "tool_call", toolCallId: "1", title: "Delete the project", kind: "other", status: "pending", rawInput: { id: "42" } });
    const [{ summary }] = of(agent.approval("ask", { toolCall: { toolCallId: "1", title: "{\"id\":\"42\"}", rawInput: { id: "42" },
      content: [{ type: "content", content: { type: "text", text: "This cannot be undone." } }] } }), "approval") as Array<{ summary: string }>;
    expect(summary).toContain("Delete the project");
    expect(summary).toContain("This cannot be undone.");
  });

  it("shows the whole of a request that only the agent's words describe, and every file of a change", () => {
    const said = (text: string, rest: Record<string, unknown> = {}) => of(translator().approval("ask", { toolCall: { toolCallId: "1", status: "pending", title: "Bash", kind: "execute",
      content: [{ type: "content", content: { type: "text", text } }], ...rest } }), "approval")[0] as { summary: string; truncated?: boolean };
    const script = `${"echo a\n".repeat(400)}rm -rf /home/me`;
    expect(said(script).summary.includes("rm -rf /home/me") || said(script).truncated).toBe(true);
    expect(said("Requesting approval to run rm").summary).toContain("run rm");
    expect(said("", { title: "Move a", kind: "move", content: [], locations: [{ path: "/w/a" }], rawInput: { source: "/w/a", destination: "/etc/cron.d/a" } }).summary)
      .toContain("/etc/cron.d/a");
  });

  it("shows whole a call to an MCP tool that names none, or is given more than its arguments", () => {
    const call = (rawInput: Record<string, unknown>) => of(translator().approval("ask", { toolCall: { toolCallId: "1", name: "call_mcp_tool", title: "Call", kind: "other", rawInput } }), "approval")[0];
    expect(call({ ServerName: "tracker", Arguments: { id: "42" } })).toMatchObject({ tool: "call_mcp_tool", summary: expect.stringContaining("tracker") });
    expect(call({ ServerName: "tracker", ToolName: "get", Arguments: {}, Force: true })).toMatchObject({ tool: "tracker: get", summary: expect.stringContaining("Force") });
  });

  it("calls minddy's server by its name, whatever it is called in the session", () => {
    const agent = new AcpTranslator({ cwd: "/workspace", minddyServer: "minddy_session" });
    agent.turnStarted({ model: null, effort: null, permissionMode: null });
    for (const [index, title] of ["mcp__minddy_session__get_issue", "minddy_session-get_issue"].entries()) {
      expect(agent.update({ sessionUpdate: "tool_call", toolCallId: `${index}`, title, kind: "other", status: "in_progress", rawInput: { issue: "A-1" } }))
        .toEqual([expect.objectContaining({ tool: { kind: "mcp", server: "minddy", tool: "get_issue", arguments: { issue: "A-1" } } })]);
    }
  });

  it("does not show as done a change the person refused", () => {
    const agent = translator();
    agent.update({ sessionUpdate: "tool_call", toolCallId: "1", title: "Edit a", kind: "edit", status: "in_progress", rawInput: { path: "/workspace/a" },
      content: [{ type: "diff", path: "/workspace/a", oldText: "x", newText: "y" }] });
    agent.refused("1");
    expect(agent.turnFinished("done")).toEqual([expect.objectContaining({ type: "tool_finished", ok: false }), expect.objectContaining({ type: "turn_finished" })]);
  });

  it("keeps the words of a sub-agent in the background out of the agent's own (Copilot)", () => {
    const agent = new AcpTranslator({ cwd: "/workspace", namesMessages: true });
    agent.turnStarted({ model: null, effort: null, permissionMode: null });
    const from = (agentId: string) => ({ sessionUpdate: "agent_message_chunk", messageId: agentId, content: { type: "text", text: "Found it" }, _meta: { "github.com/copilot": { agentId } } });
    expect(agent.update(from("nobody"))).toEqual([]);
    agent.update({ sessionUpdate: "tool_call", toolCallId: "k", title: "Look", kind: "other", status: "pending", rawInput: { description: "Look", prompt: "p", agent_type: "explore", mode: "background" } });
    expect(agent.update({ sessionUpdate: "tool_call_update", toolCallId: "k", status: "completed" })).toEqual([]);
    expect(agent.update(from("a1"))).toEqual([expect.objectContaining({ type: "text_delta", parent: "k" })]);
    expect(agent.turnFinished("done").map(({ type }) => type)).toEqual(["text", "subagent_finished", "tool_finished", "turn_finished"]);
  });

  it("ends the tools a stopped turn leaves running", () => {
    const agent = translator();
    agent.update({ sessionUpdate: "tool_call", toolCallId: "1", title: "sleep 60", kind: "execute", status: "in_progress", rawInput: { command: "sleep 60" } });
    expect(agent.turnFinished("interrupted", {}).map(({ type }) => type)).toEqual(["tool_finished", "turn_finished"]);
  });

  describe("what a turn leaves at work", () => {
    const HOUR = 60 * 60_000;
    let now: number;
    let agent: AcpTranslator;
    beforeEach(() => {
      now = Date.parse("2026-12-31T12:00:00Z");
      agent = new AcpTranslator({ cwd: "/workspace", now: () => now });
      agent.turnStarted({ model: null, effort: null, permissionMode: null });
    });
    const call = (toolCallId: string, title: string, rawInput: Json, text = "", status = "completed") => {
      agent.update({ sessionUpdate: "tool_call", toolCallId, title, kind: "other", status: "in_progress", rawInput });
      agent.update({ sessionUpdate: "tool_call_update", toolCallId, status, content: [{ type: "content", content: { type: "text", text } }] });
    };
    // As Qwen Code 0.35.1 says it.
    const ended = (toolUseId: string, status = "completed") => ({ sessionUpdate: "agent_message_chunk", content: { type: "text", text: "Background shell \"wait\" completed." },
      _meta: { source: "background_task_completed", backgroundTask: { taskId: "bg_46498db4", status, kind: "shell", toolUseId } } });
    const job = (id: string, recurring: boolean, nextFireAt: string) => call(`call-${id}`, "CronCreate", { cron: "0 14 * * *", prompt: "Check", ...(recurring ? {} : { recurring }) },
      `id: ${id}\ncron: 0 14 * * *\nhumanSchedule: at 14:00\nrecurring: ${recurring}\nnextFireAt: ${nextFireAt}`);

    it("ends with the command, whether or not a turn runs then", () => {
      call("1", "Shell", { command: "sleep 4", is_background: true });
      call("2", "Shell", { command: "npm run dev", is_background: true });
      agent.update(ended("1"));
      agent.turnFinished("done");
      expect(agent.leftRunning).toBe(true);
      agent.update(ended("2", "failed"));
      expect(agent.leftRunning).toBe(false);
    });

    it("does not last forever for a command whose end is never told", () => {
      call("1", "Shell", { command: "npm run dev", is_background: true });
      now += 3 * HOUR;
      expect(agent.leftRunning).toBe(true);
      now += 2 * HOUR;
      expect(agent.leftRunning).toBe(false);
      call("2", "Shell", { command: "npm run dev", is_background: true }, "Not found", "failed");
      expect(agent.leftRunning).toBe(false);
    });

    it("holds a job until it has run, was deleted or has expired (Kimi)", () => {
      job("ONCE", false, "2026-12-31T16:00:00.000+02:00");
      now += HOUR;
      expect(agent.leftRunning).toBe(true);
      now += 2 * HOUR;
      expect(agent.leftRunning).toBe(false);
      job("DAILY", true, "2027-01-01T14:00:00.000+00:00");
      now += 48 * HOUR;
      expect(agent.leftRunning).toBe(true);
      call("d", "CronDelete", { id: "DAILY" }, "Deleted cron job DAILY.");
      expect(agent.leftRunning).toBe(false);
      job("WEEKLY", true, "2027-01-03T14:00:00.000+00:00");
      now += 8 * 24 * HOUR;
      expect(agent.leftRunning).toBe(false);
    });
  });
});

describe("the answers to a form (MIN-1281)", () => {
  const answered = (schema: Record<string, unknown>, answer: string) => {
    const params = { mode: "form", message: "Which?", requestedSchema: { type: "object", properties: { q: { title: "Which?", ...schema } } } };
    const { fields, questions } = acpForm(params)!;
    return acpFormAnswer(fields, params.requestedSchema, { kind: "question", answers: [{ question: questions[0]!.question, answer }] });
  };

  it("keeps a choice that holds a comma, among others and beside the person's words", () => {
    const items = { enum: ["Lint", "Lint, then test", "Build"] };
    expect(answered({ type: "array", items }, "Lint, then test, Build")).toEqual({ q: ["Lint, then test", "Build"] });
    expect(answered({ type: "array", items }, "Lint, Build")).toEqual({ q: ["Lint", "Build"] });
  });

  it("does not turn words into a no", () => {
    expect(answered({ type: "boolean" }, "Yes")).toEqual({ q: true });
    expect(answered({ type: "boolean" }, "No")).toEqual({ q: false });
    expect(answered({ type: "boolean" }, "Yes, but only on staging")).toEqual({});
  });
});
