import assert from "node:assert/strict";
import test from "node:test";

import {
  gatewayAddress,
  heartbeatInterval,
  FATAL_CLOSE_CODES,
  createGatewayClient,
  forwardEvent,
  gatewayIntents,
  mentionEvent,
} from "../deploy/self-hosted/discord-gateway.mjs";
import { DISCORD_COMMANDS, registerDiscordCommands } from "./discord-register-commands.mjs";

const BOT = "111111111111111111";
const message = (overrides = {}) => ({
  id: "555555555555555555",
  type: 0,
  guild_id: "222222222222222222",
  channel_id: "333333333333333333",
  author: { id: "666666666666666666", username: "camille" },
  content: `<@${BOT}> what is left?`,
  mentions: [{ id: BOT }],
  ...overrides,
});

test("a person mentioning the bot in a server is forwarded with ids and text only", () => {
  assert.deepEqual(mentionEvent(message(), BOT), {
    bot_user_id: BOT,
    message_id: "555555555555555555",
    guild_id: "222222222222222222",
    channel_id: "333333333333333333",
    author_id: "666666666666666666",
    content: `<@${BOT}> what is left?`,
    replied_to: null,
  });
});

test("messages that are not a person's mention in a server are dropped", () => {
  assert.equal(mentionEvent(message({ mentions: [{ id: "9" }] }), BOT), null);
  assert.equal(mentionEvent(message({ guild_id: undefined }), BOT), null);
  assert.equal(mentionEvent(message({ author: { id: "7", bot: true } }), BOT), null);
  assert.equal(mentionEvent(message({ webhook_id: "8" }), BOT), null);
  assert.equal(mentionEvent(message({ type: 7 }), BOT), null);
  assert.equal(mentionEvent(message(), null), null);
});

test("a reply carries the text of the message it answers", () => {
  const event = mentionEvent(
    message({
      type: 19,
      referenced_message: { content: "Sprint ends Friday.", author: { username: "numo" } },
    }),
    BOT,
  );
  assert.deepEqual(event.replied_to, { author: "numo", content: "Sprint ends Friday." });
});

test("only Discord's own secure gateway hosts are opened", () => {
  assert.equal(gatewayAddress("wss://gateway.discord.gg/"), "wss://gateway.discord.gg");
  assert.equal(gatewayAddress("wss://evil.test"), null);
  assert.equal(gatewayAddress("ws://gateway.discord.gg"), null);
  assert.equal(gatewayAddress("wss://discord.gg.evil.test"), null);
  assert.equal(gatewayAddress("wss://gateway-us-east1-b.discord.gg"), "wss://gateway-us-east1-b.discord.gg");
  assert.equal(gatewayAddress("wss://a.b.discord.gg"), null);
  assert.equal(gatewayAddress("wss://gateway.discord.gg:8443"), null);
  assert.equal(gatewayAddress("wss://gateway.discord.gg/path"), null);
  assert.equal(gatewayAddress(undefined), null);
});

test("the heartbeat interval stays within sane bounds", () => {
  assert.equal(heartbeatInterval(41_250), 41_250);
  assert.equal(heartbeatInterval(0), 1000);
  assert.equal(heartbeatInterval(1e12), 300_000);
  assert.equal(heartbeatInterval("soon"), 41_250);
});

test("the privileged Message Content intent is requested only on demand", () => {
  assert.equal(gatewayIntents({}), 512);
  assert.equal(gatewayIntents({ DISCORD_GATEWAY_MESSAGE_CONTENT: "1" }), 512 | 32768);
});

class FakeSocket {
  static last = null;
  constructor(url) {
    this.url = url;
    this.sent = [];
    this.listeners = {};
    FakeSocket.last = this;
  }
  addEventListener(type, listener) { this.listeners[type] = listener; }
  send(data) { this.sent.push(JSON.parse(data)); }
  close(code) { this.closed = code; }
  receive(payload) { this.listeners.message({ data: JSON.stringify(payload) }); }
}

async function connectedClient(overrides = {}) {
  const mentions = [];
  const exits = [];
  const client = createGatewayClient({
    token: "bot-token",
    intents: 512,
    onMention: async (event) => mentions.push(event),
    WebSocketImpl: FakeSocket,
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ url: "wss://gateway.discord.gg" }) }),
    exit: (code) => exits.push(code),
    ...overrides,
  });
  await client.connect();
  return { socket: FakeSocket.last, mentions, exits };
}

test("the client identifies with its intents, then forwards mentions once ready", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const { socket, mentions } = await connectedClient();
  assert.equal(socket.url, "wss://gateway.discord.gg/?v=10&encoding=json");
  socket.receive({ op: 10, d: { heartbeat_interval: 41_250 } });
  assert.equal(socket.sent[0].op, 2);
  assert.equal(socket.sent[0].d.intents, 512);
  assert.equal(socket.sent[0].d.token, "bot-token");

  socket.receive({ op: 0, t: "READY", s: 1, d: { session_id: "s", resume_gateway_url: "wss://gateway-us-east1-b.discord.gg", user: { id: BOT } } });
  socket.receive({ op: 0, t: "MESSAGE_CREATE", s: 2, d: message() });
  socket.receive({ op: 0, t: "MESSAGE_CREATE", s: 3, d: message({ mentions: [] }) });
  assert.equal(mentions.length, 1);

  // Discord asks for a beat: it carries the last sequence number.
  socket.receive({ op: 1 });
  assert.deepEqual(socket.sent.at(-1), { op: 1, d: 3 });
});

test("a dropped connection resumes the session instead of identifying again", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const { socket } = await connectedClient();
  socket.receive({ op: 10, d: { heartbeat_interval: 41_250 } });
  socket.receive({ op: 0, t: "READY", s: 4, d: { session_id: "session", resume_gateway_url: "wss://gateway-us-east1-b.discord.gg", user: { id: BOT } } });
  socket.listeners.close({ code: 1006 });
  t.mock.timers.tick(61_000);
  await new Promise((resolve) => setImmediate(resolve));
  const resumed = FakeSocket.last;
  assert.notEqual(resumed, socket);
  assert.equal(resumed.url, "wss://gateway-us-east1-b.discord.gg/?v=10&encoding=json");
  resumed.receive({ op: 10, d: { heartbeat_interval: 41_250 } });
  assert.deepEqual(resumed.sent[0], { op: 6, d: { token: "bot-token", session_id: "session", seq: 4 } });
});

test("a refusal Discord documents as final stops the process instead of reconnecting", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  for (const code of FATAL_CLOSE_CODES) {
    const { socket, exits } = await connectedClient();
    socket.listeners.close({ code });
    assert.deepEqual(exits, [1], `close code ${code}`);
  }
});

test("forwarding retries an outage, not a refusal, and signs each attempt", async () => {
  const calls = [];
  const statuses = [503, 202];
  const status = await forwardEvent(
    { message_id: "1" },
    {
      url: "http://minddy.test/api/discord/events",
      secret: "test-discord-gateway-secret-32-chars",
      wait: async () => {},
      fetchImpl: async (url, init) => {
        calls.push(init.headers);
        return { status: statuses.shift() };
      },
    },
  );
  assert.equal(status, 202);
  assert.equal(calls.length, 2);
  assert.match(calls[0]["X-Minddy-Signature"], /^[0-9a-f]{64}$/);

  let refused = 0;
  const final = await forwardEvent(
    { message_id: "1" },
    {
      url: "http://minddy.test/api/discord/events",
      secret: "test-discord-gateway-secret-32-chars",
      wait: async () => {},
      fetchImpl: async () => { refused += 1; return { status: 401 }; },
    },
  );
  assert.equal(final, 401);
  assert.equal(refused, 1);
});

test("/numo is registered as a server command with one required text option", async () => {
  const [numo] = DISCORD_COMMANDS;
  assert.equal(numo.name, "numo");
  assert.deepEqual(numo.contexts, [0]);
  assert.deepEqual(numo.integration_types, [0]);
  assert.deepEqual(numo.options.map(({ name, type, required }) => ({ name, type, required })), [
    { name: "message", type: 3, required: true },
  ]);
  for (const text of [numo.description, ...Object.values(numo.description_localizations)]) {
    assert.ok(text.length <= 100, text);
  }

  const requests = [];
  await registerDiscordCommands({
    applicationId: "111111111111111111",
    token: "bot-token",
    fetchImpl: async (url, init) => { requests.push({ url, init }); return { ok: true, status: 200 }; },
  });
  assert.equal(requests[0].url, "https://discord.com/api/v10/applications/111111111111111111/commands");
  assert.equal(requests[0].init.method, "PUT");
  await assert.rejects(
    registerDiscordCommands({ applicationId: "1", token: "t", fetchImpl: async () => ({ ok: false, status: 401 }) }),
  );
});
