import { describe, expect, it, vi } from "vitest";

import { CodeMcpAccess } from "@/lib/code-agent/engine/mcp-session";

const ORIGIN = "http://localhost:6463";
const DEVICE = "cccccccc-0000-4000-8000-000000000001";
const token = (name: string) => `mdyat_${name.padEnd(43, "0")}`;

function setup(...answers: Array<{ status: number; body: unknown } | Error>) {
  const post = vi.fn(async (_url: string, _body: unknown) => {
    const answer = answers.shift();
    if (!answer || answer instanceof Error) throw answer ?? new Error("Unexpected request");
    return answer;
  });
  return { post, access: new CodeMcpAccess({ deviceId: () => DEVICE, post }) };
}

const issued = (value: string | null) => ({ status: 200, body: { token: value, expiresIn: 2_592_000 } });

describe("CodeMcpAccess", () => {
  it("asks the selected server for a token and points the CLI at that server", async () => {
    const { access, post } = setup(issued(token("a")));
    expect(await access.server(ORIGIN, "codex")).toEqual({ url: `${ORIGIN}/api/mcp`, token: token("a") });
    expect(post).toHaveBeenCalledWith(`${ORIGIN}/api/code-sessions/mcp-token`,
      { cli: "codex", deviceId: DEVICE, held: null });
  });

  it("keeps the token its running sessions use, and takes a new one when the server replaces it", async () => {
    const { access, post } = setup(issued(token("a")), issued(null), issued(token("b")));
    // Two conversations started together must not replace each other's token.
    const both = await Promise.all([access.server(ORIGIN, "claude"), access.server(ORIGIN, "claude")]);
    expect(both.map((server) => server?.token)).toEqual([token("a"), token("a")]);
    expect(post.mock.calls.map(([, body]) => (body as { held: string | null }).held)).toEqual([null, token("a")]);
    expect((await access.server(ORIGIN, "claude"))?.token).toBe(token("b"));
  });

  it("holds one token per server and CLI", async () => {
    const { access, post } = setup(issued(token("a")), issued(token("b")), issued(token("c")));
    await access.server(ORIGIN, "claude");
    await access.server(ORIGIN, "codex");
    await access.server("https://minddy.example", "claude");
    expect(post.mock.calls.every(([, body]) => (body as { held: string | null }).held === null)).toBe(true);
  });

  it("asks for a teammate's token by session, held apart from the owner's and per project (MIN-1215)", async () => {
    const { access, post } = setup(issued(token("own")), issued(token("mate")), issued(null), issued(token("other")));
    const teammate = (sessionId: string, projectId: string) => ({ sessionId, userId: "mate", projectId });
    await access.server(ORIGIN, "claude");
    expect((await access.server(ORIGIN, "claude", teammate("s1", "p1")))?.token).toBe(token("mate"));
    // Another conversation of the same teammate there shares that token.
    await access.server(ORIGIN, "claude", teammate("s2", "p1"));
    await access.server(ORIGIN, "claude", teammate("s3", "p2"));
    expect(post.mock.calls.map(([, body]) => body)).toEqual([
      { cli: "claude", deviceId: DEVICE, held: null },
      { cli: "claude", deviceId: DEVICE, held: null, sessionId: "s1" },
      { cli: "claude", deviceId: DEVICE, held: token("mate"), sessionId: "s2" },
      { cli: "claude", deviceId: DEVICE, held: null, sessionId: "s3" },
    ]);
  });

  it("lets the session start without minddy when no token can be had", async () => {
    const { access } = setup(new Error("offline"), { status: 401, body: { error: "Unauthorized" } }, issued("nonsense"),
      issued(null), issued(token("a")));
    for (let attempt = 0; attempt < 4; attempt++) expect(await access.server(ORIGIN, "claude")).toBeNull();
    expect((await access.server(ORIGIN, "claude"))?.token).toBe(token("a"));
  });
});
