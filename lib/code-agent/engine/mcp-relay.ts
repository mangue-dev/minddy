import { randomBytes, timingSafeEqual } from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebReadableStream } from "node:stream/web";

import type { CodeMcpServer } from "@/lib/code-agent/mcp-server";

/**
 * minddy's MCP server as an ACP agent reaches it (MIN-1281): through this
 * program, on the machine's loopback, with a token made for one session. An
 * agent saves what it is given with the conversation (Antigravity writes it in
 * clear in its database), so it never gets the person's own token: what it
 * keeps opens nothing once the session is over.
 */

export interface CodeMcpRelay {
  server: CodeMcpServer;
  close(): void;
}

/** What MCP over HTTP needs of each side. Everything else stays where it is, cookies and addresses first. */
const REQUEST_HEADERS = ["accept", "content-type", "last-event-id", "mcp-protocol-version", "mcp-session-id"];
const RESPONSE_HEADERS = ["cache-control", "content-type", "mcp-protocol-version", "mcp-session-id", "retry-after"];
const METHODS = new Set(["DELETE", "GET", "POST"]);
const PATH = "/mcp";

export async function openMcpRelay(target: CodeMcpServer): Promise<CodeMcpRelay> {
  const token = randomBytes(32).toString("base64url");
  const expected = Buffer.from(`Bearer ${token}`);
  const authorized = (value: string | undefined) => {
    const given = Buffer.from(value ?? "");
    return given.length === expected.length && timingSafeEqual(given, expected);
  };
  let host = "";

  const relay = async (request: http.IncomingMessage, response: http.ServerResponse) => {
    const refuse = (status: number) => response.writeHead(status).end();
    // A web page names its origin, or reaches this address under another name.
    if (request.headers.origin !== undefined || request.headers.host !== host) return refuse(403);
    if (!authorized(request.headers.authorization)) return refuse(401);
    if (request.url !== PATH) return refuse(404);
    if (!METHODS.has(request.method ?? "")) return refuse(405);
    const headers = new Headers({ authorization: `Bearer ${target.token}` });
    for (const name of REQUEST_HEADERS) {
      const value = request.headers[name];
      if (typeof value === "string") headers.set(name, value);
    }
    const aborted = new AbortController();
    response.once("close", () => aborted.abort());
    const answer = await fetch(target.url, {
      method: request.method,
      headers,
      redirect: "error",
      signal: aborted.signal,
      ...(request.method === "POST" ? { body: Readable.toWeb(request) as unknown as BodyInit, duplex: "half" } : {}),
    } as RequestInit);
    response.writeHead(answer.status, Object.fromEntries(RESPONSE_HEADERS.flatMap((name) => {
      const value = answer.headers.get(name);
      return value === null ? [] : [[name, value]];
    })));
    // An event stream may stay silent for long: its opening is said at once.
    response.flushHeaders();
    if (answer.body) await pipeline(Readable.fromWeb(answer.body as WebReadableStream), response);
    else response.end();
  };

  const server = http.createServer((request, response) => {
    void relay(request, response).catch(() => {
      if (response.headersSent) response.destroy();
      else response.writeHead(502).end();
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  // Never what keeps the program running.
  server.unref();
  host = `127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    server: { url: `http://${host}${PATH}`, token },
    close() {
      server.close();
      server.closeAllConnections();
    },
  };
}
