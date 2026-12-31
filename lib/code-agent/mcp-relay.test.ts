import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { openMcpRelay, type CodeMcpRelay } from "./engine/mcp-relay";

/** What minddy received. */
let received: Array<{ method?: string; headers: http.IncomingHttpHeaders; body: string }>;
let minddy: http.Server;
let relay: CodeMcpRelay;

beforeEach(async () => {
  received = [];
  minddy = http.createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => { body += chunk; });
    request.on("end", () => {
      received.push({ method: request.method, headers: request.headers, body });
      if (body === "redirect") return void response.writeHead(307, { location: "https://elsewhere.example/" }).end();
      response.writeHead(200, { "content-type": "text/event-stream", "mcp-session-id": "s1", "set-cookie": "a=b", "x-internal": "1" });
      response.write("data: one\n\n");
      if (request.method !== "GET") response.end();
    });
  });
  await new Promise<void>((resolve) => minddy.listen(0, "127.0.0.1", resolve));
  relay = await openMcpRelay({ url: `http://127.0.0.1:${(minddy.address() as AddressInfo).port}/api/mcp`, token: "the-person-own-token" });
});
afterEach(() => {
  relay.close();
  minddy.close();
  minddy.closeAllConnections();
});

/** `fetch` sets some headers by itself, `Host` among them. */
function call(headers: Record<string, string>, { method = "POST", path = "/mcp", body = "{}" } = {}): Promise<number> {
  return new Promise((resolve, reject) => {
    const request = http.request(new URL(path, relay.server.url), { method, headers }, (response) => {
      response.resume();
      resolve(response.statusCode ?? 0);
    });
    request.on("error", reject);
    request.end(method === "GET" ? undefined : body);
  });
}

describe("minddy's MCP server behind a session's own token (MIN-1281)", () => {
  it("gives the agent an address and a token that are not the person's, and puts theirs on the way", async () => {
    expect(relay.server.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/mcp$/);
    expect(relay.server.token).not.toContain("the-person-own-token");
    const response = await fetch(relay.server.url, { method: "POST", body: "{\"id\":1}",
      headers: { authorization: `Bearer ${relay.server.token}`, "content-type": "application/json", "mcp-session-id": "s1", cookie: "secret=1", "x-other": "1" } });
    expect(await response.text()).toBe("data: one\n\n");
    expect(response.headers.get("mcp-session-id")).toBe("s1");
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.get("x-internal")).toBeNull();
    expect(received).toEqual([expect.objectContaining({ method: "POST", body: "{\"id\":1}" })]);
    expect(received[0]!.headers).toMatchObject({ authorization: "Bearer the-person-own-token", "content-type": "application/json", "mcp-session-id": "s1" });
    expect(received[0]!.headers).not.toHaveProperty("cookie");
    expect(received[0]!.headers).not.toHaveProperty("x-other");
  });

  it("answers nobody else: no token, a wrong one, a web page, another host name, path or method", async () => {
    const authorization = `Bearer ${relay.server.token}`;
    expect(await call({})).toBe(401);
    expect(await call({ authorization: "Bearer the-person-own-token" })).toBe(401);
    expect(await call({ authorization: `${authorization}x` })).toBe(401);
    expect(await call({ authorization, origin: "https://page.example" })).toBe(403);
    expect(await call({ authorization, host: "page.example" })).toBe(403);
    expect(await call({ authorization }, { path: "/api/account" })).toBe(404);
    expect(await call({ authorization }, { path: "/mcp?a=1" })).toBe(404);
    expect(await call({ authorization }, { method: "PUT" })).toBe(405);
    expect(received).toEqual([]);
  });

  it("passes an open event stream on as it comes, and never follows a redirect with the token", async () => {
    const authorization = `Bearer ${relay.server.token}`;
    const stream = await fetch(relay.server.url, { headers: { authorization } });
    const reader = stream.body!.getReader();
    expect(new TextDecoder().decode((await reader.read()).value)).toBe("data: one\n\n");
    await reader.cancel();
    expect(await call({ authorization }, { body: "redirect" })).toBe(502);
  });

  it("opens nothing once the session is over", async () => {
    relay.close();
    await expect(call({ authorization: `Bearer ${relay.server.token}` })).rejects.toThrow();
  });
});
