import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import type { CodeEventInput } from "./events";
import {
  loadOpenCodeCapabilities, OpenCodeClient, opencodeAnswers, type OpenCodeResponse, type OpenCodeTransport,
} from "./opencode-protocol";

const CWD = "/work/repo";
const DIR = `directory=${encodeURIComponent(CWD)}`;
const SESSION = "ses_main";

interface Sent {
  method: string;
  path: string;
  body?: unknown;
}

/** A server that answers by `METHOD path` (without the query), 404 otherwise. */
function fakeServer(routes: Record<string, OpenCodeResponse | ((body: unknown) => OpenCodeResponse)> = {}) {
  const sent: Sent[] = [];
  const all: Record<string, OpenCodeResponse | ((body: unknown) => OpenCodeResponse)> = {
    "GET /mcp": { status: 200, body: { spike: { status: "connected" } } },
    "POST /session": { status: 200, body: { id: SESSION, version: "1.18.30" } },
    [`POST /session/${SESSION}/prompt_async`]: { status: 204, body: null },
    [`POST /session/${SESSION}/abort`]: { status: 200, body: true },
    ...routes,
  };
  const transport: OpenCodeTransport = {
    async request(method, fullPath, body) {
      sent.push({ method, path: fullPath, ...(body === undefined ? {} : { body }) });
      const route = all[`${method} ${fullPath.split("?")[0]}`];
      if (!route) return { status: 404, body: { name: "NotFoundError", data: { message: "Not found" } } };
      return typeof route === "function" ? route(body) : route;
    },
  };
  return { transport, sent };
}

function setup(routes?: Parameters<typeof fakeServer>[0]) {
  const server = fakeServer(routes);
  const events: CodeEventInput[] = [];
  let ids = 0;
  const client = new OpenCodeClient({ transport: server.transport, cwd: CWD, emit: (event) => events.push(event),
    newId: () => `turn-${++ids}` });
  const stream = (event: unknown) => {
    client.feedSseLine(`data: ${JSON.stringify(event)}`);
    client.feedSseLine("");
  };
  return { client, events, sent: server.sent, stream };
}

describe("OpenCodeClient", () => {
  it("opens a new session scoped to the folder and reports its id", async () => {
    const { client, events, sent } = setup();
    await expect(client.start(null)).resolves.toBe(SESSION);
    expect(sent).toEqual([
      { method: "GET", path: `/mcp?${DIR}` },
      { method: "POST", path: `/session?${DIR}`, body: {} },
    ]);
    expect(events).toEqual([{ type: "session", nativeSessionId: SESSION, cliVersion: "1.18.30" }]);
  });

  it("adds minddy's MCP server for the folder once, and says when it does not connect", async () => {
    const mcp = { url: "https://minddy.example/api/mcp", token: "mdyat_test" };
    const connect = async (status: OpenCodeResponse, connected: Map<string, string>) => {
      const server = fakeServer({ "POST /mcp": status });
      const events: CodeEventInput[] = [];
      await new OpenCodeClient({ transport: server.transport, cwd: CWD, emit: (event) => events.push(event), connected })
        .start(null, mcp);
      return { added: server.sent.filter((request) => request.method === "POST" && request.path.startsWith("/mcp")), events };
    };
    const connected = new Map<string, string>();
    const failed = await connect({ status: 200, body: { minddy: { status: "failed", error: "HTTP 401" } } }, connected);
    expect(failed.events[0]).toEqual({ type: "error", code: "mcp_unavailable",
      message: "OpenCode could not connect to minddy: HTTP 401" });
    const ok = { status: 200, body: { minddy: { status: "connected" } } };
    expect((await connect(ok, connected)).added).toEqual([{ method: "POST", path: `/mcp?${DIR}`, body: { name: "minddy",
      config: { type: "remote", url: mcp.url, enabled: true, oauth: false, headers: { Authorization: "Bearer mdyat_test" } } } }]);
    expect((await connect(ok, connected)).added).toEqual([]);
  });

  it("resumes a saved session that still exists, and opens a new one otherwise", async () => {
    const resumed = setup({ "GET /session/ses_old": { status: 200, body: { id: "ses_old", version: "1.18.30" } } });
    await resumed.client.start("ses_old");
    expect(resumed.sent.map((request) => `${request.method} ${request.path.split("?")[0]}`))
      .toEqual(["GET /mcp", "GET /session/ses_old"]);
    expect(resumed.events).toEqual([{ type: "session", nativeSessionId: "ses_old", cliVersion: "1.18.30" }]);

    const gone = setup();
    await expect(gone.client.start("ses_old")).resolves.toBe(SESSION);
    expect(gone.sent.at(-1)).toMatchObject({ method: "POST", path: `/session?${DIR}` });
  });

  it("starts a side chat from a copy of a session, and refuses when it cannot be copied (MIN-1279)", async () => {
    const copied = setup({ "POST /session/ses_main/fork": { status: 200, body: { id: "ses_copy" } } });
    await expect(copied.client.start(null, null, "ses_main")).resolves.toBe("ses_copy");
    expect(copied.sent.some((request) => request.method === "POST" && request.path.split("?")[0] === "/session")).toBe(false);

    const gone = setup({ "POST /session/ses_main/fork": { status: 404, body: { data: { message: "gone" } } } });
    await expect(gone.client.start(null, null, "ses_main")).rejects.toThrow("OpenCode could not copy the session: gone");
  });

  it("fails to start when OpenCode cannot create a session", async () => {
    const { client } = setup({ "POST /session": { status: 500, body: { data: { message: "boom" } } } });
    await expect(client.start(null)).rejects.toThrow("OpenCode could not create a session: boom");
  });

  it("sends the chosen model and variant with every message, and nothing when none is chosen", async () => {
    const { client, events, sent } = setup();
    await client.start(null);
    await client.send("hello", { model: "openrouter/z-ai/glm-5", effort: "high" });
    expect(sent.at(-1)).toEqual({ method: "POST", path: `/session/${SESSION}/prompt_async?${DIR}`, body: {
      parts: [{ type: "text", text: "hello" }],
      model: { providerID: "openrouter", modelID: "z-ai/glm-5" },
      variant: "high",
    } });
    expect(events.at(-1)).toEqual({ type: "turn_started", turnId: "turn-1", model: "openrouter/z-ai/glm-5", effort: "high" });

    const fresh = setup();
    await fresh.client.start(null);
    await fresh.client.send("hello", { model: null, effort: null });
    expect(fresh.sent.at(-1)!.body).toEqual({ parts: [{ type: "text", text: "hello" }] });
    expect(fresh.events.at(-1)).toEqual({ type: "turn_started", turnId: "turn-1", model: null, effort: null });
  });

  it("attaches the files sent with a message as file parts (MIN-1203)", async () => {
    const { client, sent } = setup();
    await client.start(null);
    await client.send("Look", { model: null, effort: null }, [{ path: "/data/s1/shot.png", name: "shot.png", mime: "image/png", data: new Uint8Array([104, 105]) }]);
    expect(sent.at(-1)!.body).toEqual({ parts: [
      { type: "text", text: "Look" },
      { type: "file", mime: "image/png", filename: "shot.png", url: "file:///data/s1/shot.png" },
    ] });
  });

  it("sends what minddy tells the agent as each message's system prompt (MIN-1205)", async () => {
    const server = fakeServer();
    const client = new OpenCodeClient({ transport: server.transport, cwd: CWD, emit: () => {},
      instructions: "You are running inside minddy." });
    await client.start(null);
    await client.send("hello", { model: null, effort: null });
    expect(server.sent.at(-1)!.body).toEqual({ parts: [{ type: "text", text: "hello" }],
      system: "You are running inside minddy." });
  });

  it("ends the turn with the reason when OpenCode refuses the message", async () => {
    const { client, events } = setup({
      [`POST /session/${SESSION}/prompt_async`]: { status: 400, body: { data: { message: "Unknown agent" } } },
    });
    await client.start(null);
    await client.send("hello", { model: null, effort: null }, [], "sent");
    expect(events.slice(-3)).toEqual([
      { type: "error", message: "OpenCode did not take the message: Unknown agent" },
      { type: "turn_finished", turnId: "turn-1", reason: "error", error: "OpenCode did not take the message: Unknown agent" },
      { type: "message_failed", messageId: "sent" },
    ]);
    expect(client.turnActive).toBe(false);
  });

  describe("\"/\" commands (MIN-1205)", () => {
    const COMMANDS = { "GET /command": { status: 200, body: [{ name: "review", description: "review changes" }] } };
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

    it("summarizes the session for /compact, with the turn's model or the configured one", async () => {
      const { client, events, sent, stream } = setup({
        ...COMMANDS, [`POST /session/${SESSION}/summarize`]: { status: 200, body: true },
        "GET /config": { status: 200, body: { model: "opencode/big-pickle" } },
      });
      await client.start(null);
      await client.send("/compact", { model: "openrouter/z-ai/glm-5.4", effort: null });
      expect(sent.at(-1)).toMatchObject({ method: "POST", path: `/session/${SESSION}/summarize?${DIR}`,
        body: { providerID: "openrouter", modelID: "z-ai/glm-5.4", auto: false } });
      expect(events.at(-1)).toMatchObject({ type: "turn_started", turnId: "turn-1" });
      stream({ type: "session.status", properties: { sessionID: SESSION, status: { type: "busy" } } });
      stream({ type: "session.idle", properties: { sessionID: SESSION } });
      expect(events.at(-1)).toMatchObject({ type: "turn_finished", turnId: "turn-1" });

      await client.send("/compact", { model: null, effort: null });
      expect(sent.at(-1)).toMatchObject({ path: `/session/${SESSION}/summarize?${DIR}`,
        body: { providerID: "opencode", modelID: "big-pickle" } });
    });

    it("runs a command OpenCode lists, and sends any other \"/\" text as a message", async () => {
      const { client, sent, stream } = setup({ ...COMMANDS, [`POST /session/${SESSION}/command`]: { status: 200, body: {} } });
      await client.start(null);
      await client.send("/review the last commit", { model: "opencode/big-pickle", effort: "high" });
      expect(sent.at(-1)).toMatchObject({ method: "POST", path: `/session/${SESSION}/command?${DIR}`,
        body: { command: "review", arguments: "the last commit", model: "opencode/big-pickle", variant: "high" } });
      stream({ type: "session.status", properties: { sessionID: SESSION, status: { type: "busy" } } });
      stream({ type: "session.idle", properties: { sessionID: SESSION } });
      await client.send("/usr/bin is missing", { model: null, effort: null });
      expect(sent.at(-1)).toMatchObject({ path: `/session/${SESSION}/prompt_async?${DIR}`,
        body: { parts: [{ type: "text", text: "/usr/bin is missing" }] } });
    });

    it("ends the turn when OpenCode refuses the command, not when the call outlasts its timeout", async () => {
      const refused = setup({ ...COMMANDS,
        [`POST /session/${SESSION}/command`]: { status: 500, body: { data: { message: "Unexpected server error" } } } });
      await refused.client.start(null);
      await refused.client.send("/review", { model: null, effort: null });
      await flush();
      expect(refused.events.at(-1)).toMatchObject({ type: "turn_finished", reason: "error",
        error: "OpenCode did not run the command: Unexpected server error" });

      const slow = setup({ ...COMMANDS, [`POST /session/${SESSION}/command`]: () => {
        throw Object.assign(new Error("The operation timed out."), { name: "TimeoutError" });
      } });
      await slow.client.start(null);
      await slow.client.send("/review", { model: null, effort: null });
      await flush();
      expect(slow.events.at(-1)).toMatchObject({ type: "turn_started" });
      expect(slow.client.turnActive).toBe(true);
    });
  });

  it("runs a turn from the event stream to its end, then starts the next one", async () => {
    const { client, events, stream } = setup();
    await client.start(null);
    await client.send("hi", { model: null, effort: null });
    stream({ type: "session.status", properties: { sessionID: SESSION, status: { type: "busy" } } });
    stream({ type: "message.updated", properties: { info: { id: "msg_1", role: "assistant", sessionID: SESSION } } });
    stream({ type: "message.part.updated", properties: { part: { id: "prt_1", messageID: "msg_1", sessionID: SESSION,
      type: "text", text: "pong", time: { start: 1, end: 2 } } } });
    stream({ type: "session.idle", properties: { sessionID: SESSION } });
    expect(events.slice(-2)).toEqual([
      { type: "text", messageId: "prt_1", text: "pong" },
      { type: "turn_finished", turnId: "turn-1", reason: "done" },
    ]);
    await client.send("again", { model: null, effort: null });
    expect(events.at(-1)).toMatchObject({ type: "turn_started", turnId: "turn-2" });
  });

  it("interrupts the session and ends the turn as interrupted", async () => {
    const { client, events, sent, stream } = setup();
    await client.start(null);
    await client.send("long job", { model: null, effort: null });
    await client.interrupt();
    expect(sent.at(-1)).toEqual({ method: "POST", path: `/session/${SESSION}/abort?${DIR}` });
    stream({ type: "session.error", properties: { sessionID: SESSION,
      error: { name: "MessageAbortedError", data: { message: "Aborted" } } } });
    expect(events.at(-1)).toEqual({ type: "turn_finished", turnId: "turn-1", reason: "interrupted" });
  });

  it("answers approvals once or rejects them", async () => {
    const { client, sent } = setup({
      "POST /permission/per_1/reply": { status: 200, body: true },
      "POST /permission/per_2/reply": { status: 200, body: true },
    });
    await client.start(null);
    await client.respond("per_1", { kind: "approval", decision: "allow" });
    await client.respond("per_2", { kind: "approval", decision: "deny" });
    expect(sent.slice(-2)).toEqual([
      { method: "POST", path: `/permission/per_1/reply?${DIR}`, body: { reply: "once" } },
      { method: "POST", path: `/permission/per_2/reply?${DIR}`, body: { reply: "reject" } },
    ]);
  });

  it("answers a question with option labels, in the order OpenCode asked", async () => {
    const { client, events, sent, stream } = setup({
      "POST /question/que_1/reply": { status: 200, body: true },
      "POST /question/que_2/reject": { status: 200, body: true },
    });
    await client.start(null);
    stream({ type: "question.asked", properties: { id: "que_1", sessionID: SESSION, questions: [
      { question: "Name?", header: "Name", options: [{ label: "subtract", description: "" }, { label: "minus", description: "" }] },
      { question: "Targets?", header: "Targets", multiple: true,
        options: [{ label: "web", description: "" }, { label: "desktop", description: "" }] },
    ] } });
    expect(events.at(-1)).toMatchObject({ type: "question", requestId: "que_1" });
    await client.respond("que_1", { kind: "question", answers: [
      { question: "Targets?", answer: "web, desktop" },
      { question: "Name?", answer: "minus" },
    ] });
    expect(sent.at(-1)).toEqual({ method: "POST", path: `/question/que_1/reply?${DIR}`,
      body: { answers: [["minus"], ["web", "desktop"]] } });

    await client.respond("que_2", { kind: "question", answers: [] });
    expect(sent.at(-1)).toEqual({ method: "POST", path: `/question/que_2/reject?${DIR}` });
  });

  it("reports an answer OpenCode no longer expects", async () => {
    const { client, events } = setup();
    await client.start(null);
    await client.respond("per_gone", { kind: "approval", decision: "allow" });
    expect(events.at(-1)).toEqual({ type: "error", message: "OpenCode did not take the answer: Not found" });
  });

  it("reads multi-line SSE data and skips what is not JSON", async () => {
    const { client, events } = setup();
    await client.start(null);
    client.feedSseLine("data: not json");
    client.feedSseLine("");
    client.feedSseLine(`data: {"type":"question.asked","properties":{"id":"que_9","sessionID":"${SESSION}",`);
    client.feedSseLine(`data: "questions":[{"question":"Ok?","header":"","options":[]}]}}`);
    client.feedSseLine("");
    expect(events.at(-1)).toMatchObject({ type: "question", requestId: "que_9" });
  });
});

describe("opencodeAnswers", () => {
  const asked = [{ question: "Pick", labels: ["a", "b, c"], multiple: true }];

  it("keeps a free answer and a label containing a comma whole", () => {
    expect(opencodeAnswers(asked, [{ question: "Pick", answer: "b, c" }])).toEqual([["b, c"]]);
    expect(opencodeAnswers(asked, [{ question: "Pick", answer: "something else" }])).toEqual([["something else"]]);
  });

  it("falls back to the answers' order when the question is unknown", () => {
    expect(opencodeAnswers(null, [{ question: "x", answer: "yes" }, { question: "y", answer: " " }])).toEqual([["yes"], []]);
  });
});

describe("loadOpenCodeCapabilities", () => {
  it("lists the providers' models and the configured default model, scoped to the folder", async () => {
    const lines = readFileSync(path.join(__dirname, "fixtures", "opencode", "models.jsonl"), "utf8").trim().split("\n")
      .map((line) => JSON.parse(line));
    const providers = lines.find((line) => line.data?.body?.providers).data.body;
    const { transport, sent } = fakeServer({
      "GET /config/providers": { status: 200, body: providers },
      "GET /config": { status: 200, body: { model: "opencode/big-pickle", mcp: { x: { headers: { Authorization: "secret" } } } } },
      // As OpenCode 1.18 lists them: its own, then the person's commands and skills.
      "GET /command": { status: 200, body: [
        { name: "init", description: "guided AGENTS.md setup", source: "command", hints: ["$ARGUMENTS"] },
        { name: "review", description: "review changes [commit|branch|pr], defaults to uncommitted", source: "command" },
        { name: "say", description: "say a word\nsecond line", source: "command" },
        { name: "pdf", description: "Use this skill whenever the user wants to do anything with PDF files.", source: "skill" },
      ] },
    });
    const capabilities = await loadOpenCodeCapabilities(transport, CWD);
    expect(sent.map((request) => request.path)).toEqual([`/config/providers?${DIR}`, `/config?${DIR}`, `/command?${DIR}`]);
    expect(capabilities.defaultModel).toBe("opencode/big-pickle");
    expect(capabilities.commands?.map((command) => command.name)).toEqual(["compact", "init", "review", "say", "pdf"]);
    expect(capabilities.commands?.find((command) => command.name === "say")?.description).toBe("say a word");
    expect(capabilities.models.length).toBeGreaterThan(30);
    expect(JSON.stringify(capabilities)).not.toContain("secret");
  });

  it("fails when the server does not list its providers", async () => {
    const { transport } = fakeServer({ "GET /config/providers": { status: 500, body: null } });
    await expect(loadOpenCodeCapabilities(transport, CWD)).rejects.toThrow("OpenCode did not list its models (HTTP 500)");
  });
});

describe("a message sent while OpenCode 1 works (MIN-1406)", () => {
  it("is read once OpenCode answers it, with those before it", async () => {
    const { client, events, stream } = setup();
    await client.start(null);
    const turn = { model: null, effort: null };
    const message = (info: Record<string, unknown>) =>
      stream({ type: "message.updated", properties: { info: { sessionID: SESSION, ...info } } });
    const user = (id: string, text: string) => {
      message({ id, role: "user" });
      stream({ type: "message.part.updated", properties: { part: { id: `p-${id}`, messageID: id, sessionID: SESSION, type: "text", text } } });
    };
    const read = () => events.flatMap((event) => (event.type === "message_read" ? [event.messageId] : []));
    await client.send("Go on", turn, [], "first");
    user("msg_1", "Go on");
    message({ id: "msg_2", role: "assistant", parentID: "msg_1" });
    expect(read()).toEqual(["first"]);
    // The same words twice are two messages.
    await client.send("Go on", turn, [], "second");
    user("msg_1", "Go on");
    user("msg_3", "Go on");
    await client.send("Faster", turn, [], "third");
    user("msg_4", "Faster");
    message({ id: "msg_2", role: "assistant", parentID: "msg_1" });
    expect(read()).toEqual(["first"]);
    message({ id: "msg_5", role: "assistant", parentID: "msg_4" });
    expect(read()).toEqual(["first", "second", "third"]);
  });
});
