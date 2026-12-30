import { describe, expect, it } from "vitest";

import type { CodeEventInput } from "./events";
import type { OpenCodeResponse, OpenCodeTransport } from "./opencode-protocol";
import {
  loadOpenCodeV2Capabilities, OpenCodeV2Client, opencodeConfigContent, opencodeV2FormAnswer, opencodeV2Path, opencodeV2Version,
} from "./opencode-v2-protocol";

const CWD = "/work/repo";
const LOCATION = `location%5Bdirectory%5D=${encodeURIComponent(CWD)}`;
const SESSION = "ses_main";

interface Sent {
  method: string;
  path: string;
  body?: unknown;
}

type Route = OpenCodeResponse | ((body: unknown, path: string) => OpenCodeResponse);

/** A v2 server that answers by `METHOD path` (without the query), 404 otherwise. */
function fakeServer(routes: Record<string, Route> = {}) {
  const sent: Sent[] = [];
  const all: Record<string, Route> = {
    "GET /api/mcp": { status: 200, body: { location: { directory: CWD }, data: [{ name: "spike", status: { status: "connected" } }] } },
    "POST /api/session": { status: 200, body: { data: { id: SESSION, location: { directory: CWD } } } },
    [`POST /api/session/${SESSION}/prompt`]: { status: 200, body: { data: { id: "msg_1", type: "user" } } },
    [`POST /api/session/${SESSION}/model`]: { status: 204, body: null },
    [`POST /api/session/${SESSION}/interrupt`]: { status: 200, body: { interrupted: true } },
    "GET /api/model/default": { status: 200, body: { data: { id: "big-pickle", providerID: "opencode" } } },
    "GET /api/session": { status: 200, body: { data: [], cursor: {} } },
    ...routes,
  };
  const transport: OpenCodeTransport = {
    async request(method, fullPath, body) {
      sent.push({ method, path: fullPath, ...(body === undefined ? {} : { body }) });
      const route = all[`${method} ${fullPath.split("?")[0]}`];
      if (!route) return { status: 404, body: { _tag: "NotFound", message: "Not found" } };
      return typeof route === "function" ? route(body, fullPath) : route;
    },
  };
  return { transport, sent };
}

function setup(routes?: Record<string, Route>) {
  const server = fakeServer(routes);
  const events: CodeEventInput[] = [];
  let ids = 0;
  const client = new OpenCodeV2Client({ transport: server.transport, cwd: CWD, emit: (event) => events.push(event),
    newId: () => `turn-${++ids}`, version: "2.6.1", delayMs: 0 });
  const stream = (type: string, data: Record<string, unknown>) => {
    client.feedSseLine(`data: ${JSON.stringify({ type, data: { sessionID: SESSION, ...data } })}`);
    client.feedSseLine("");
  };
  return { client, events, sent: server.sent, stream };
}

const routeOf = (request: Sent) => `${request.method} ${request.path.split("?")[0]}`;

describe("opencodeV2Version", () => {
  it("reads the version of a v2 server, and none from OpenCode 1's web page", async () => {
    const v2 = fakeServer({ "GET /api/info": { status: 200, body: { version: "2.6.1", pid: 1 } } });
    await expect(opencodeV2Version(v2.transport)).resolves.toBe("2.6.1");
    const v1 = fakeServer({ "GET /api/info": { status: 200, body: "<!doctype html>" } });
    await expect(opencodeV2Version(v1.transport)).resolves.toBeNull();
    await expect(opencodeV2Version(fakeServer().transport)).resolves.toBeNull();
  });
});

describe("loadOpenCodeV2Capabilities", () => {
  it("asks again while a server that just started has no model yet", async () => {
    let calls = 0;
    const server = fakeServer({
      "GET /api/model": () => ({ status: 200, body: { data: ++calls < 3 ? [] : [{ id: "m", providerID: "p", name: "M" }] } }),
      "GET /api/provider": { status: 200, body: { data: [{ id: "p", name: "Provider" }] } },
      "GET /api/model/default": { status: 200, body: { data: { id: "m", providerID: "p" } } },
    });
    const capabilities = await loadOpenCodeV2Capabilities(server.transport, CWD, { delayMs: 0 });
    expect(calls).toBe(3);
    expect(capabilities.models).toEqual([{ id: "p/m", label: "M", efforts: [], provider: { id: "p", label: "Provider" } }]);
    expect(capabilities.defaultModel).toBe("p/m");
    expect(server.sent.every((request) => request.path.endsWith(`?${LOCATION}`))).toBe(true);
  });

  it("offers /compact, then the commands and skills the server lists (MIN-1205)", async () => {
    const server = fakeServer({
      "GET /api/model": { status: 200, body: { data: [{ id: "m", providerID: "p", name: "M" }] } },
      "GET /api/command": { status: 200, body: { location: { directory: CWD }, data: [{ name: "say", description: "say a word" }] } },
      // As OpenCode 2.6 lists its built-in skills.
      "GET /api/skill": { status: 200, body: { location: { directory: CWD }, data: [
        { id: "report", name: "Report", description: "Use when the user wants to report an opencode issue or bug.",
          path: "/skills/report/SKILL.md", content: "" },
      ] } },
    });
    const capabilities = await loadOpenCodeV2Capabilities(server.transport, CWD, { delayMs: 0 });
    expect(capabilities.commands?.map((command) => command.name)).toEqual(["compact", "say", "report"]);
    expect(server.sent.every((request) => request.path.endsWith(`?${LOCATION}`))).toBe(true);
  });

  it("waits for the repository's skills, which a server that just started finds in the background (MIN-1205)", async () => {
    // As OpenCode 2.6 answered in a repository with `.agents/skills/repo-agents`: none, its own, then all.
    const readings = [[], ["opencode", "report"], ["opencode", "report", "repo-agents"], ["opencode", "report", "repo-agents"]];
    let read = 0;
    const server = fakeServer({
      "GET /api/model": { status: 200, body: { data: [{ id: "m", providerID: "p", name: "M" }] } },
      "GET /api/skill": () => ({ status: 200, body: { data: readings[Math.min(read++, readings.length - 1)]
        .map((id) => ({ id, name: id, path: `/skills/${id}/SKILL.md`, content: "" })) } }),
    });
    const capabilities = await loadOpenCodeV2Capabilities(server.transport, CWD, { delayMs: 0 });
    expect(read).toBe(4);
    expect(capabilities.commands?.map((command) => command.name)).toEqual(["compact", "opencode", "report", "repo-agents"]);
  });

  it("says why when the server refuses", async () => {
    const server = fakeServer({ "GET /api/model": { status: 503, body: { _tag: "Unavailable", message: "loading" } } });
    await expect(loadOpenCodeV2Capabilities(server.transport, CWD)).rejects.toThrow("OpenCode did not list its models: loading");
  });
});

describe("OpenCodeV2Client", () => {
  it("attaches what minddy tells the agent to the session as its own instruction entry (MIN-1205)", async () => {
    const entry = `PUT /api/experimental/session/${SESSION}/instructions/entries/minddy`;
    const start = async (routes: Record<string, Route>) => {
      const server = fakeServer(routes);
      const client = new OpenCodeV2Client({ transport: server.transport, cwd: CWD, emit: () => {},
        version: "2.6.1", delayMs: 0, instructions: "You are running inside minddy." });
      return { id: await client.start(null), sent: server.sent };
    };
    const given = await start({ [entry]: { status: 204, body: null } });
    expect(given.sent.find((request) => routeOf(request) === entry)?.body)
      .toEqual({ value: "You are running inside minddy." });
    // A server without the endpoint still runs the session.
    await expect(start({})).resolves.toMatchObject({ id: SESSION });
    const plain = setup();
    await plain.client.start(null);
    expect(plain.sent.some((request) => request.path.includes("/instructions/"))).toBe(false);
  });

  it("opens a new session in the folder and reports its id with the server's version", async () => {
    const { client, events, sent } = setup();
    await expect(client.start(null)).resolves.toBe(SESSION);
    expect(sent).toEqual([
      { method: "GET", path: opencodeV2Path("/api/mcp", CWD) },
      { method: "POST", path: "/api/session", body: { location: { directory: CWD } } },
    ]);
    expect(events).toEqual([{ type: "session", nativeSessionId: SESSION, cliVersion: "2.6.1" }]);
  });

  it("adds minddy's MCP server for the folder once it connects, and says when it does not", async () => {
    const mcp = { url: "https://minddy.example/api/mcp", token: "mdyat_test" };
    const connect = async (statuses: Array<Record<string, unknown>>, connected: Map<string, string>) => {
      let read = 0;
      const server = fakeServer({
        "PUT /api/experimental/mcp/minddy": { status: 204, body: null },
        "GET /api/mcp": () => ({ status: 200, body: { data: [{ name: "minddy", status: statuses[Math.min(read++, statuses.length - 1)] }] } }),
      });
      const events: CodeEventInput[] = [];
      await new OpenCodeV2Client({ transport: server.transport, cwd: CWD, emit: (event) => events.push(event), connected, delayMs: 0 })
        .start(null, mcp);
      return { added: server.sent.filter((request) => request.method === "PUT"), events };
    };
    const connected = new Map<string, string>();
    const failed = await connect([{ status: "pending" }, { status: "failed", error: "HTTP 401" }], connected);
    expect(failed.events[0]).toEqual({ type: "error", code: "mcp_unavailable",
      message: "OpenCode could not connect to minddy: HTTP 401" });
    const joined = await connect([{ status: "pending" }, { status: "connected" }], connected);
    expect(joined.added).toEqual([{ method: "PUT", path: opencodeV2Path("/api/experimental/mcp/minddy", CWD), body: {
      config: { type: "remote", url: mcp.url, oauth: false, headers: { Authorization: "Bearer mdyat_test" } } } }]);
    expect(joined.events.some((event) => event.type === "error")).toBe(false);
    expect((await connect([{ status: "connected" }], connected)).added).toEqual([]);
  });

  it("attaches the files sent with a message by their file URL (MIN-1203)", async () => {
    const { client, sent } = setup();
    await client.start(null);
    await client.send("Look", { model: null, effort: null }, [{ path: "/data/s1/shot.png", name: "shot.png", mime: "image/png", data: new Uint8Array([104, 105]) }]);
    expect(sent.at(-1)).toEqual({ method: "POST", path: `/api/session/${SESSION}/prompt`,
      body: { text: "Look", files: [{ uri: "file:///data/s1/shot.png", name: "shot.png" }] } });
  });

  it("switches the session's rules for a mode it declared, and reports the mode each turn runs in", async () => {
    const { client, events, sent, stream } = setup({
      [`PATCH /api/session/${SESSION}`]: { status: 204, body: null },
    });
    await client.start(null);
    await client.send("hello", { model: null, effort: null, permissionMode: "ask" });
    expect(sent.filter(({ method, path }) => method !== "GET" && path !== "/api/session")).toEqual([
      { method: "PATCH", path: `/api/session/${SESSION}`,
        body: { permissions: [{ action: "*", resource: "*", effect: "ask" }] } },
      { method: "POST", path: `/api/session/${SESSION}/prompt`, body: { text: "hello" } },
    ]);
    expect(events.at(-1)).toMatchObject({ type: "turn_started", permissionMode: "ask" });

    // The same mode again, a mode OpenCode does not declare, or none: the rules stay.
    for (const permissionMode of ["ask", "bypassPermissions", null]) {
      stream("session.execution.succeeded", {});
      const before = sent.length;
      await client.send("again", { model: null, effort: null, permissionMode });
      expect(sent.slice(before).map(routeOf)).toEqual([`POST /api/session/${SESSION}/prompt`]);
    }

    stream("session.execution.succeeded", {});
    await client.send("back", { model: null, effort: null, permissionMode: "auto" });
    expect(sent.filter(({ method }) => method === "PATCH").at(-1)).toEqual(
      { method: "PATCH", path: `/api/session/${SESSION}`, body: { permissions: [] } });
    expect(events.at(-1)).toMatchObject({ type: "turn_started", permissionMode: "auto" });
  });

  it("switches the rules of a running turn, without starting another (MIN-1317)", async () => {
    const { client, sent } = setup({ [`PATCH /api/session/${SESSION}`]: { status: 204, body: null } });
    await client.start(null);
    await client.send("hello", { model: null, effort: null, permissionMode: "ask" });
    const before = sent.length;
    expect(client.turnActive).toBe(true);
    expect(await client.setPermissionMode("full-access")).toBe(true);
    expect(sent.slice(before).filter(({ method }) => method !== "GET")).toEqual([{ method: "PATCH", path: `/api/session/${SESSION}`,
      body: { permissions: [{ action: "*", resource: "*", effect: "allow" }] } }]);
    expect(client.translator.currentPermissionMode).toBe("full-access");
  });

  it("switches every sub-agent with it, finished ones and their own included (MIN-1317)", async () => {
    const done = { status: 204, body: null };
    // ses_old finished before the app started: only OpenCode's list knows it, over two pages.
    const pages: Record<string, unknown> = {
      [`parentID=${SESSION}&limit=100`]: { data: [{ id: "ses_child" }], cursor: { next: "p2" } },
      "cursor=p2&limit=100": { data: [{ id: "ses_old" }], cursor: {} },
      "parentID=ses_old&limit=100": { data: [{ id: "ses_nested" }], cursor: {} },
    };
    const { client, events, sent, stream } = setup({
      "GET /api/session": (_body, path) => ({ status: 200, body: pages[path.split("?")[1]!] ?? { data: [], cursor: {} } }),
      [`PATCH /api/session/${SESSION}`]: done, "PATCH /api/session/ses_child": done, "PATCH /api/session/ses_old": done,
      "PATCH /api/session/ses_nested": { status: 404, body: { _tag: "NotFound", message: "no such session" } },
    });
    await client.start(null);
    await client.send("hello", { model: null, effort: null, permissionMode: "full-access" });
    stream("session.created", { sessionID: "ses_child", parentID: SESSION, agent: "general" });
    stream("session.execution.started", { sessionID: "ses_child" });
    stream("session.execution.succeeded", { sessionID: "ses_child" });
    const before = sent.length;
    expect(await client.setPermissionMode("ask")).toBe(true);
    const patched = sent.slice(before).filter(({ method }) => method === "PATCH");
    expect(patched.map(routeOf)).toEqual([`PATCH /api/session/${SESSION}`,
      "PATCH /api/session/ses_child", "PATCH /api/session/ses_old", "PATCH /api/session/ses_nested"]);
    expect(patched.every((request) => JSON.stringify(request.body).includes('"ask"'))).toBe(true);
    expect(events.filter((event) => event.type === "error")).toEqual([]);
  });

  it("says when a sub-agent may have kept its permissions, and tries again on the same pick (MIN-1317)", async () => {
    let busy = true;
    const { client, events, sent } = setup({ [`PATCH /api/session/${SESSION}`]: { status: 204, body: null },
      "GET /api/session": (_body, path) => ({ status: 200,
        body: { data: path.includes(`parentID=${SESSION}`) ? [{ id: "ses_child" }] : [], cursor: {} } }),
      "PATCH /api/session/ses_child": () => (busy ? { status: 500, body: { _tag: "Failure", message: "busy" } } : { status: 204, body: null }) });
    await client.start(null);
    expect(await client.setPermissionMode("ask")).toBe(true);
    expect(events.filter((event) => event.type === "error")).toEqual([{ type: "error",
      message: "A sub-agent may keep its previous permissions. OpenCode did not take the permission mode: busy" }]);
    busy = false;
    let before = sent.length;
    expect(await client.setPermissionMode("ask")).toBe(true);
    expect(sent.slice(before).map(routeOf)).toContain("PATCH /api/session/ses_child");
    before = sent.length;
    expect(await client.setPermissionMode("ask")).toBe(true);
    expect(sent).toHaveLength(before);
  });

  it("says why OpenCode refused a mode, and runs no turn under other rules (MIN-1275)", async () => {
    const { client, events, sent } = setup({
      [`PATCH /api/session/${SESSION}`]: { status: 400, body: { _tag: "BadRequest", message: "invalid ruleset" } },
    });
    await client.start(null);
    await client.send("hello", { model: null, effort: null, permissionMode: "full-access" }, [], "sent");
    expect(events.slice(-2)).toEqual([
      { type: "error", message: "OpenCode did not take the permission mode: invalid ruleset" }, { type: "message_failed", messageId: "sent" },
    ]);
    expect(sent.map(routeOf)).not.toContain(`POST /api/session/${SESSION}/prompt`);
  });

  it("reads the mode of a resumed session from its rules", async () => {
    const { client, events, sent } = setup({ "GET /api/session/ses_old": { status: 200, body: { data: {
      id: "ses_old", permissions: [{ action: "*", resource: "*", effect: "allow" }] } } } });
    await client.start("ses_old");
    await client.send("hello", { model: null, effort: null, permissionMode: "full-access" });
    expect(events.find((event) => event.type === "turn_started")).toMatchObject({ permissionMode: "full-access" });
    expect(sent.some((request) => request.method === "PATCH")).toBe(false);
  });

  it("resumes a saved session that still exists, and opens a new one otherwise", async () => {
    const resumed = setup({ "GET /api/session/ses_old": { status: 200, body: { data: { id: "ses_old" } } } });
    await resumed.client.start("ses_old");
    expect(resumed.sent.map(routeOf)).toEqual(["GET /api/mcp", "GET /api/session/ses_old"]);

    const gone = setup();
    await expect(gone.client.start("ses_old")).resolves.toBe(SESSION);
    expect(gone.events[0]).toMatchObject({ type: "error", code: "resume_failed" });
    expect(routeOf(gone.sent.at(-1)!)).toBe("POST /api/session");
  });

  it("starts a side chat from a copy of a session, and refuses when it cannot be copied (MIN-1279)", async () => {
    const copied = setup({ "POST /api/session/ses_main/fork": { status: 200, body: { data: { id: "ses_copy" } } } });
    await expect(copied.client.start(null, null, "ses_main")).resolves.toBe("ses_copy");
    expect(copied.sent.map(routeOf)).not.toContain("POST /api/session");

    const gone = setup({ "POST /api/session/ses_main/fork": { status: 404, body: {} } });
    await expect(gone.client.start(null, null, "ses_main")).rejects.toThrow("OpenCode could not copy the session");
  });

  it("gives the session its model and variant when they change, then sends the message", async () => {
    const { client, events, sent } = setup();
    await client.start(null);
    await client.send("hello", { model: "openrouter/z-ai/glm-5", effort: "high" });
    expect(sent.slice(-2)).toEqual([
      { method: "POST", path: `/api/session/${SESSION}/model`,
        body: { model: { id: "z-ai/glm-5", providerID: "openrouter", variant: "high" } } },
      { method: "POST", path: `/api/session/${SESSION}/prompt`, body: { text: "hello" } },
    ]);
    expect(events.at(-1)).toEqual({ type: "turn_started", turnId: "turn-1", model: "openrouter/z-ai/glm-5", effort: "high",
      permissionMode: "auto" });

    stream("session.execution.succeeded", {});
    const before = sent.length;
    await client.send("again", { model: "openrouter/z-ai/glm-5", effort: "high" });
    expect(sent.slice(before).map(routeOf)).toEqual([`POST /api/session/${SESSION}/prompt`]);

    // Back to OpenCode's default model.
    stream("session.execution.succeeded", {});
    await client.send("default", { model: null, effort: null });
    expect(sent.slice(-3).map((request) => [routeOf(request), request.body])).toEqual([
      ["GET /api/model/default", undefined],
      [`POST /api/session/${SESSION}/model`, { model: { id: "big-pickle", providerID: "opencode" } }],
      [`POST /api/session/${SESSION}/prompt`, { text: "default" }],
    ]);

    function stream(type: string, data: Record<string, unknown>) {
      client.feedSseLine(`data: ${JSON.stringify({ type, data: { sessionID: SESSION, ...data } })}`);
      client.feedSseLine("");
    }
  });

  it("sends nothing but the message on a new session with no model chosen", async () => {
    const { client, sent } = setup();
    await client.start(null);
    await client.send("hello", { model: null, effort: null });
    expect(routeOf(sent.at(-1)!)).toBe(`POST /api/session/${SESSION}/prompt`);
    expect(sent.some((request) => request.path.includes("/model"))).toBe(false);
  });

  it("ends the turn with the reason when OpenCode refuses the model or the message", async () => {
    const refused = setup({ [`POST /api/session/${SESSION}/model`]: { status: 400, body: { message: "Unknown model" } } });
    await refused.client.start(null);
    await refused.client.send("hello", { model: "p/nope", effort: null }, [], "sent");
    expect(refused.events.slice(-3)).toEqual([
      { type: "error", message: "OpenCode did not take the model: Unknown model" },
      { type: "turn_finished", turnId: "turn-1", reason: "error", error: "OpenCode did not take the model: Unknown model" },
      { type: "message_failed", messageId: "sent" },
    ]);
    expect(refused.sent.some((request) => request.path.endsWith("/prompt"))).toBe(false);
  });

  it("stops the root and its sub-agents, and ends the turn when nothing was running", async () => {
    const { client, events, sent, stream } = setup({
      [`POST /api/session/${SESSION}/interrupt`]: { status: 200, body: { interrupted: false } },
      "POST /api/session/ses_child/interrupt": { status: 200, body: { interrupted: true } },
    });
    await client.start(null);
    await client.send("go", { model: null, effort: null });
    stream("session.created", { sessionID: "ses_child", parentID: SESSION, agent: "general" });
    stream("session.execution.started", { sessionID: "ses_child" });
    stream("session.execution.succeeded", {});
    expect(client.turnActive).toBe(true);
    await client.interrupt();
    expect(sent.slice(-2).map(routeOf)).toEqual([
      "POST /api/session/ses_child/interrupt", `POST /api/session/${SESSION}/interrupt`]);
    expect(events.at(-1)).toEqual({ type: "turn_finished", turnId: "turn-1", reason: "interrupted" });
    expect(client.turnActive).toBe(false);
  });

  it("stops a finished sub-agent that was given more work (MIN-1320)", async () => {
    const { client, events, sent, stream } = setup({
      [`POST /api/session/${SESSION}/interrupt`]: { status: 200, body: { interrupted: false } },
      "POST /api/session/ses_child/interrupt": { status: 200, body: { interrupted: true } },
    });
    await client.start(null);
    await client.send("go", { model: null, effort: null });
    stream("session.created", { sessionID: "ses_child", parentID: SESSION, agent: "general" });
    stream("session.execution.started", { sessionID: "ses_child" });
    stream("session.execution.succeeded", { sessionID: "ses_child" });
    // The run alone says so, without the tool call that asked for it.
    stream("session.execution.started", { sessionID: "ses_child" });
    stream("session.execution.succeeded", {});
    expect(client.turnActive).toBe(true);
    await client.interrupt();
    expect(sent.slice(-2).map(routeOf)).toEqual([
      "POST /api/session/ses_child/interrupt", `POST /api/session/${SESSION}/interrupt`]);
    expect(events.slice(-2)).toEqual([
      { type: "subagent_finished", subagentId: "ses_child", status: "interrupted" },
      { type: "turn_finished", turnId: "turn-1", reason: "interrupted" }]);
  });

  it("answers a sub-agent's request in the sub-agent's own session (MIN-1317)", async () => {
    const { client, events, sent, stream } = setup({
      "POST /api/session/ses_child/permission/per_2/reply": { status: 204, body: null },
    });
    await client.start(null);
    await client.send("hello", { model: null, effort: null });
    stream("session.created", { sessionID: "ses_child", parentID: SESSION, agent: "general" });
    stream("permission.asked", { sessionID: "ses_child", id: "per_2", action: "shell", resources: ["ls"] });
    await client.respond("per_2", { kind: "approval", decision: "allow" });
    expect(routeOf(sent.at(-1)!)).toBe("POST /api/session/ses_child/permission/per_2/reply");
    expect(events.some((event) => event.type === "error")).toBe(false);
  });

  it("answers approvals, fills forms with option values, and dismisses an empty one", async () => {
    const { client, sent, stream } = setup({
      [`POST /api/session/${SESSION}/permission/per_1/reply`]: { status: 204, body: null },
      [`POST /api/session/${SESSION}/form/frm_1/reply`]: { status: 204, body: null },
      [`DELETE /api/session/${SESSION}/form/frm_1`]: { status: 204, body: null },
    });
    await client.start(null);
    await client.respond("per_1", { kind: "approval", decision: "deny" });
    expect(sent.at(-1)!.body).toEqual({ decision: "reject" });

    stream("form.created", { form: { id: "frm_1", sessionID: SESSION, title: "Questions", fields: [
      { key: "q0", type: "string", title: "Color", description: "Which color?", custom: true,
        options: [{ value: "red", label: "Red" }, { value: "blue", label: "Blue" }] },
    ] } });
    await client.respond("frm_1", { kind: "question", answers: [{ question: "Which color?", answer: "Blue" }] });
    expect(sent.at(-1)).toEqual({ method: "POST", path: `/api/session/${SESSION}/form/frm_1/reply`,
      body: { answer: { q0: "blue" } } });
    await client.respond("frm_1", { kind: "question", answers: [{ question: "Which color?", answer: " " }] });
    expect(routeOf(sent.at(-1)!)).toBe(`DELETE /api/session/${SESSION}/form/frm_1`);
  });
});

describe("OpenCodeV2Client \"/\" commands (MIN-1205)", () => {
  const LISTS = {
    "GET /api/command": { status: 200, body: { data: [{ name: "say", description: "say a word" }] } },
    "GET /api/skill": { status: 200, body: { data: [{ id: "report", name: "Report", path: "/s/SKILL.md", content: "" }] } },
    [`POST /api/session/${SESSION}/compact`]: { status: 200, body: { data: { id: "msg_2", type: "compaction" } } },
    [`POST /api/session/${SESSION}/command`]: { status: 204, body: null },
  };
  const lastPost = (sent: Sent[]) => sent.filter((request) => request.method === "POST").at(-1);

  it("compacts, runs a listed command, hands a skill over with the message, and sends anything else", async () => {
    const { client, sent, stream } = setup(LISTS);
    await client.start(null);
    const turn = async (text: string) => {
      await client.send(text, { model: null, effort: null });
      const posted = lastPost(sent);
      stream("session.execution.succeeded", {});
      return posted;
    };
    expect(await turn("/compact")).toEqual({ method: "POST", path: `/api/session/${SESSION}/compact`, body: {} });
    expect(await turn("/say banana")).toEqual({ method: "POST", path: `/api/session/${SESSION}/command`,
      body: { name: "say", text: "banana" } });
    expect(await turn("/report the crash")).toEqual({ method: "POST", path: `/api/session/${SESSION}/prompt`,
      body: { text: "/report the crash", skills: [{ id: "report" }] } });
    expect(await turn("/unknown thing")).toEqual({ method: "POST", path: `/api/session/${SESSION}/prompt`,
      body: { text: "/unknown thing" } });
  });
});

describe("opencodeV2FormAnswer", () => {
  const fields = [
    { key: "q0", question: "Color?", multiple: false, options: [{ label: "Red", value: "red" }] },
    { key: "q1", question: "Fruits?", multiple: true, options: [{ label: "Apple", value: "apple" }, { label: "Plum", value: "plum" }] },
  ];

  it("turns labels into values, keeps free text, and splits a multiple choice", () => {
    expect(opencodeV2FormAnswer(fields, [{ question: "Color?", answer: "Green" }, { question: "Fruits?", answer: "Apple, Plum" }]))
      .toEqual({ q0: "Green", q1: ["apple", "plum"] });
    expect(opencodeV2FormAnswer(fields, [{ question: "x", answer: "Red" }, { question: "y", answer: "Apple, kiwi" }]))
      .toEqual({ q0: "red", q1: ["Apple, kiwi"] });
    expect(opencodeV2FormAnswer(null, [{ question: "Color?", answer: "Red" }])).toEqual({});
  });
});

describe("opencodeConfigContent (MIN-1205)", () => {
  it("turns the task list on, inside the person's own config", () => {
    expect(JSON.parse(opencodeConfigContent(undefined)!)).toEqual({ experimental: { todo: true } });
    expect(JSON.parse(opencodeConfigContent('{"model":"a/b","experimental":{"artifacts":true}}')!))
      .toEqual({ model: "a/b", experimental: { artifacts: true, todo: true } });
  });

  it("keeps a setting of theirs, and content it cannot read as it is", () => {
    for (const own of ['{"experimental":{"todo":false}}', "{ // comment\n }", "[1]", '{"experimental":true}']) {
      expect(opencodeConfigContent(own)).toBe(own);
    }
  });

  it("adds a plugin after theirs, whatever they chose for the task list (MIN-1283)", () => {
    expect(JSON.parse(opencodeConfigContent(undefined, "file:///p.mjs")!))
      .toEqual({ experimental: { todo: true }, plugin: ["file:///p.mjs"] });
    expect(JSON.parse(opencodeConfigContent('{"plugin":["theirs"],"experimental":{"todo":false}}', "file:///p.mjs")!))
      .toEqual({ experimental: { todo: false }, plugin: ["theirs", "file:///p.mjs"] });
  });
});

describe("a command left in the background (MIN-1334)", () => {
  const run = (h: ReturnType<typeof setup>, id: string, shellID: string) => {
    h.stream("session.tool.input.started", { id, name: "shell", assistantMessageID: "m" });
    h.stream("session.tool.called", { id, assistantMessageID: "m", input: { command: id, background: true } });
    h.stream("session.tool.success", { id, assistantMessageID: "m", content: [], metadata: { status: "running", shellID } });
  };
  const states = (events: CodeEventInput[]) => events.flatMap((event) => event.type === "background_command" ? [[event.toolId, event.state]] : []);

  it("stops the shell behind the call, and says how each one ends", async () => {
    const h = setup({ "DELETE /api/shell/sh_1": { status: 204, body: null } });
    await h.client.start(null);
    for (const [id, shell] of [["dev", "sh_1"], ["test", "sh_2"], ["lint", "sh_3"]]) run(h, id, shell);
    expect(await h.client.stopCommand("dev")).toBe(true);
    expect(h.sent.at(-1)).toEqual({ method: "DELETE", path: `/api/shell/sh_1?${LOCATION}` });
    h.stream("shell.exited", { id: "sh_1", status: "killed" });
    h.stream("shell.deleted", { id: "sh_1" });
    h.stream("shell.exited", { id: "sh_2", status: "exited", exit: 0 });
    h.stream("shell.exited", { id: "sh_3", status: "exited", exit: 2 });
    h.stream("shell.exited", { id: "sh_of_another_conversation", status: "exited", exit: 0 });
    expect(states(h.events).slice(3)).toEqual([["dev", "interrupted"], ["test", "done"], ["lint", "error"]]);
    expect(await h.client.stopCommand("dev")).toBe(false);
  });

  it("ends them with the conversation, since the server outlives it", async () => {
    const h = setup({ "DELETE /api/shell/sh_1": { status: 204, body: null } });
    await h.client.start(null);
    run(h, "dev", "sh_1");
    await h.client.close();
    expect(routeOf(h.sent.at(-1)!)).toBe("DELETE /api/shell/sh_1");
  });
});

describe("a message sent while a command runs (MIN-1406)", () => {
  const read = (events: CodeEventInput[]) => events.flatMap((event) => (event.type === "message_read" ? [event.messageId] : []));

  it("is read once it leaves OpenCode's inbox, whichever of the stream and the answer comes first", async () => {
    let inbox = 0;
    const h = setup({ [`POST /api/session/${SESSION}/prompt`]: () => {
      inbox += 1;
      // The stream is ahead of the answer for the first one.
      if (inbox === 1) h.stream("session.inbox.delivered", { inboxID: "msg_1" });
      return { status: 200, body: { data: { id: `msg_${inbox}`, type: "user" } } };
    } });
    await h.client.start(null);
    await h.client.send("Test", { model: null, effort: null }, [], "first");
    expect(read(h.events)).toEqual(["first"]);
    await h.client.send("Faster", { model: null, effort: null }, [], "second");
    h.stream("session.inbox.delivered", { inboxID: "msg_synthetic" });
    expect(read(h.events)).toEqual(["first"]);
    h.stream("session.inbox.delivered", { inboxID: "msg_2" });
    expect(read(h.events)).toEqual(["first", "second"]);
  });

  it("asks OpenCode to move the command, and says when it cannot", async () => {
    const h = setup({ [`POST /api/session/${SESSION}/background`]: { status: 204, body: null } });
    await h.client.start(null);
    expect(await h.client.backgroundCalls()).toBe(true);
    const older = setup();
    await older.client.start(null);
    await expect(older.client.backgroundCalls()).rejects.toThrow("Not found");
  });
});
