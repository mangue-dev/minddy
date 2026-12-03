// Discord Gateway listener (MIN-948).
//
// A message that mentions the bot reaches an application only over Discord's
// Gateway, a WebSocket the application keeps open. The web application runs
// as short-lived requests, so this small always-on process holds the
// connection for it. It decides nothing: it keeps the messages of a server
// that mention the bot and were written by a person, and forwards each one,
// signed, to the web application, which resolves the author's minddy account,
// the project and its access.
//
// It needs Node.js 22 or later (built-in WebSocket) and no dependency.
//
//   DISCORD_BOT_TOKEN                the bot token of the Discord application
//   DISCORD_GATEWAY_SECRET           shared with the web application (32+ chars)
//   MINDDY_DISCORD_EVENTS_URL        default http://minddy:3000/api/discord/events
//   DISCORD_GATEWAY_MESSAGE_CONTENT  "1" adds the privileged Message Content
//                                    intent, which must then be enabled in the
//                                    Discord developer portal
import { createHmac } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const API = "https://discord.com/api/v10";
const GUILD_MESSAGES = 1 << 9;
const MESSAGE_CONTENT = 1 << 15;
/** A written message, or a reply to one. System messages are ignored. */
const USER_MESSAGE_TYPES = new Set([0, 19]);
/**
 * Close codes Discord documents as final: a wrong token, sharding or version
 * settings, or an intent the application may not use. Reconnecting would
 * repeat the refusal and spend the daily Identify allowance.
 */
export const FATAL_CLOSE_CODES = new Set([4004, 4010, 4011, 4012, 4013, 4014]);
const MAX_BACKOFF_MS = 60_000;

const GATEWAY_HOST = /^wss:\/\/([a-z0-9-]{1,63})\.discord\.gg(?::443)?\/?$/;

/**
 * A Gateway address the listener may open. Discord names one host under
 * `discord.gg` (`gateway`, or a regional one for resuming); only that host
 * label is taken from the value and the rest of the address is fixed here,
 * so the bot token is only ever sent to Discord.
 */
export function gatewayAddress(value) {
  const label = GATEWAY_HOST.exec(typeof value === "string" ? value : "")?.[1];
  return label ? `wss://${encodeURIComponent(label)}.discord.gg` : null;
}

const DEFAULT_HEARTBEAT_MS = 41_250;
const MIN_HEARTBEAT_MS = 1000;
const MAX_HEARTBEAT_MS = 300_000;

/** Discord's heartbeat interval, kept between one second and five minutes. */
export function heartbeatInterval(value) {
  const interval = Number(value);
  if (!Number.isFinite(interval)) return DEFAULT_HEARTBEAT_MS;
  if (interval < MIN_HEARTBEAT_MS) return MIN_HEARTBEAT_MS;
  if (interval > MAX_HEARTBEAT_MS) return MAX_HEARTBEAT_MS;
  return interval;
}

const FORWARD_ATTEMPTS = 3;

/** Discord delivers a mention's text without the privileged intent. */
export function gatewayIntents(env = process.env) {
  return env.DISCORD_GATEWAY_MESSAGE_CONTENT === "1"
    ? GUILD_MESSAGES | MESSAGE_CONTENT
    : GUILD_MESSAGES;
}

/**
 * The event to forward for a MESSAGE_CREATE payload, or null when the
 * message is not a person mentioning the bot in a server.
 */
export function mentionEvent(message, botUserId) {
  if (!message || !botUserId) return null;
  if (!message.guild_id || message.webhook_id) return null;
  if (!message.author?.id || message.author.bot) return null;
  if (!USER_MESSAGE_TYPES.has(message.type ?? 0)) return null;
  const mentioned = Array.isArray(message.mentions) &&
    message.mentions.some((user) => user?.id === botUserId);
  if (!mentioned) return null;
  const replied = message.referenced_message;
  return {
    bot_user_id: botUserId,
    message_id: message.id,
    guild_id: message.guild_id,
    channel_id: message.channel_id,
    author_id: message.author.id,
    content: typeof message.content === "string" ? message.content : "",
    replied_to: replied && typeof replied.content === "string" && replied.content
      ? {
          author: replied.author?.global_name ?? replied.author?.username ?? null,
          content: replied.content,
        }
      : null,
  };
}

/** Headers that prove to the web application the event comes from here. */
export function signEvent(body, secret, timestamp = Date.now()) {
  return {
    "Content-Type": "application/json",
    "X-Minddy-Timestamp": String(timestamp),
    "X-Minddy-Signature": createHmac("sha256", secret)
      .update(`${timestamp}.${body}`)
      .digest("hex"),
  };
}

export async function forwardEvent(event, { url, secret, fetchImpl = fetch, wait = sleep }) {
  const body = JSON.stringify(event);
  for (let attempt = 1; attempt <= FORWARD_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetchImpl(url, {
        method: "POST",
        // Signed per attempt: the web application refuses an old timestamp.
        headers: signEvent(body, secret),
        body,
        signal: AbortSignal.timeout(10_000),
      });
      // A refusal (4xx) would be refused again; only an outage is retried.
      if (response.status < 500) return response.status;
    } catch {
      // Network error: retried below.
    }
    if (attempt < FORWARD_ATTEMPTS) await wait(attempt * 1000);
  }
  return null;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const log = (line) => console.log(`${new Date().toISOString()} discord-gateway ${line}`);

/**
 * Holds one Gateway session: Identify, heartbeat, Resume after a dropped
 * connection, and a fresh Identify when Discord invalidates the session.
 */
export function createGatewayClient({
  token,
  intents,
  onMention,
  WebSocketImpl = WebSocket,
  fetchImpl = fetch,
  exit = (code) => process.exit(code),
}) {
  let socket = null;
  let heartbeat = null;
  let firstBeat = null;
  let acknowledged = true;
  let sequence = null;
  let sessionId = null;
  let resumeUrl = null;
  let botUserId = null;
  let failures = 0;

  const send = (op, d) => socket?.send(JSON.stringify({ op, d }));
  const stopHeartbeat = () => {
    clearTimeout(firstBeat);
    clearInterval(heartbeat);
  };
  const beat = () => {
    if (!acknowledged) {
      // No acknowledgement since the last beat: the connection is dead. A
      // code other than 1000 keeps the session resumable.
      socket?.close(4000);
      return;
    }
    acknowledged = false;
    send(1, sequence);
  };

  async function gatewayUrl() {
    const response = await fetchImpl(`${API}/gateway/bot`, {
      headers: { Authorization: `Bot ${token}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 401) {
      log("Discord refused the bot token; stopping.");
      exit(1);
      return null;
    }
    if (!response.ok) throw new Error(`gateway lookup ${response.status}`);
    const address = gatewayAddress((await response.json()).url);
    if (!address) throw new Error("gateway lookup returned an unexpected address");
    return address;
  }

  function reconnect() {
    stopHeartbeat();
    failures += 1;
    const delay = Math.min(MAX_BACKOFF_MS, 1000 * 2 ** Math.min(failures, 6));
    setTimeout(() => void connect(), delay * (0.5 + Math.random() / 2));
  }

  function handle(payload) {
    if (payload.s != null) sequence = payload.s;
    switch (payload.op) {
      case 10: {
        const interval = heartbeatInterval(payload.d.heartbeat_interval);
        acknowledged = true;
        stopHeartbeat();
        firstBeat = setTimeout(() => {
          beat();
          heartbeat = setInterval(beat, interval);
        }, interval * Math.random());
        if (sessionId) send(6, { token, session_id: sessionId, seq: sequence });
        else {
          send(2, {
            token,
            intents,
            properties: { os: process.platform, browser: "minddy", device: "minddy" },
          });
        }
        break;
      }
      case 11:
        acknowledged = true;
        break;
      case 1:
        send(1, sequence);
        break;
      case 7:
        socket?.close(4000);
        break;
      case 9:
        // `d: false`: the session is gone, Identify again on a new connection.
        if (!payload.d) {
          sessionId = null;
          resumeUrl = null;
          sequence = null;
        }
        socket?.close(4000);
        break;
      case 0:
        if (payload.t === "READY") {
          sessionId = payload.d.session_id;
          resumeUrl = gatewayAddress(payload.d.resume_gateway_url);
          botUserId = payload.d.user?.id ?? null;
          failures = 0;
          log("ready");
        } else if (payload.t === "RESUMED") {
          failures = 0;
          log("resumed");
        } else if (payload.t === "MESSAGE_CREATE") {
          const event = mentionEvent(payload.d, botUserId);
          if (event) void onMention(event);
        }
        break;
      default:
        break;
    }
  }

  async function connect() {
    let base;
    try {
      base = (sessionId && resumeUrl) || (await gatewayUrl());
    } catch {
      log("Discord is unreachable; retrying.");
      reconnect();
      return;
    }
    if (!base) return;
    socket = new WebSocketImpl(`${base}/?v=10&encoding=json`);
    socket.addEventListener("message", (message) => {
      try {
        handle(JSON.parse(String(message.data)));
      } catch {
        log("unreadable gateway payload ignored");
      }
    });
    socket.addEventListener("close", (closed) => {
      stopHeartbeat();
      if (FATAL_CLOSE_CODES.has(closed.code)) {
        log(
          closed.code === 4014
            ? "Discord refused an intent: enable Message Content in the developer portal, or unset DISCORD_GATEWAY_MESSAGE_CONTENT. Stopping."
            : `Discord closed the connection for good (code ${closed.code}); stopping.`,
        );
        exit(1);
        return;
      }
      reconnect();
    });
    // An error is always followed by a close event, which reconnects.
    socket.addEventListener("error", () => undefined);
  }

  return { connect, handle };
}

function main() {
  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  const secret = process.env.DISCORD_GATEWAY_SECRET?.trim();
  const url = process.env.MINDDY_DISCORD_EVENTS_URL ?? "http://minddy:3000/api/discord/events";
  if (!token) throw new Error("DISCORD_BOT_TOKEN is required.");
  if (!secret || secret.length < 32) {
    throw new Error("DISCORD_GATEWAY_SECRET must contain at least 32 characters.");
  }
  const client = createGatewayClient({
    token,
    intents: gatewayIntents(),
    onMention: async (event) => {
      const status = await forwardEvent(event, { url, secret });
      // Ids only: the text of a message never reaches the logs.
      log(`mention ${event.message_id} forwarded: ${status ?? "unreachable"}`);
    },
  });
  void client.connect();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
