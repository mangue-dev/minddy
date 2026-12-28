import { randomBytes } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EncryptedStore } from "./encryption/store";

const state = vi.hoisted(() => ({
  store: null as EncryptedStore | null,
  rows: [] as Record<string, unknown>[],
  background: [] as Promise<unknown>[],
  embedded: [] as string[],
}));
vi.mock("server-only", () => ({}));
vi.mock("./after-safe", () => ({ afterOrNow: (work: () => Promise<void>) => { state.background.push(work()); } }));
vi.mock("./ai-consent", () => ({ aiDeclinedInBackground: async () => false }));
vi.mock("./usage", () => ({ ownerHasUsageBudget: async () => true }));
vi.mock("./ai-usage", () => ({ recordAiUsage: async () => {}, newRunId: () => "run", parseOpenRouterUsage: () => ({}) }));
vi.mock("./ai-runtime", () => ({
  resolveAiRuntime: async () => ({ apiKey: "k", mode: "platform", provider: "openrouter",
    baseUrl: "https://openrouter.ai/api/v1", model: "perplexity/pplx-embed-v1-4b" }),
}));
vi.mock("./ai-provider-request", () => ({
  fetchAiProvider: async (_provider: string, _url: string, init: RequestInit) => {
    const { input } = JSON.parse(String(init.body)) as { input: string[] };
    state.embedded.push(...input);
    const embedding = [1, ...Array<number>(1535).fill(0)];
    return new Response(JSON.stringify({ data: input.map((_, index) => ({ index, embedding })) }), { status: 200 });
  },
}));
vi.mock("./encryption/registry", () => ({ getEncryptedStore: () => state.store }));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({
  rpc: async (_name: string, args: { p_id: string; p_updates: Record<string, unknown> }) => {
    const row = state.rows.find((item) => item.id === args.p_id);
    return { data: row ? Object.assign(row, args.p_updates) : null, error: null };
  },
  from: (table: string) => {
  const filters: Array<(row: Record<string, unknown>) => boolean> = [];
  let start = 0, end = 999;
  const query = {
    select: () => query,
    eq(column: string, value: unknown) { filters.push((row: Record<string, unknown>) => row[column] === value); return query; },
    neq(column: string, value: unknown) { filters.push((row: Record<string, unknown>) => row[column] !== value); return query; },
    in(column: string, values: unknown[]) { filters.push((row: Record<string, unknown>) => values.includes(row[column])); return query; },
    async maybeSingle() {
      if (table === "projects") return { data: { owner_id: "owner-1" }, error: null };
      return { data: state.rows.find((row) => filters.every((filter) => filter(row))) ?? null, error: null };
    },
    is(column: string, value: unknown) { filters.push((row: Record<string, unknown>) => row[column] === value); return query; },
    order: () => query,
    range(from: number, to: number) { start = from; end = to; return query; },
    then(resolve: (value: unknown) => unknown) {
      return Promise.resolve({ data: state.rows.filter((row) => filters.every((filter) => filter(row)))
        .slice(start, end + 1), error: null }).then(resolve);
    },
  };
  return query;
} }) }));

import { encodeFeedbackPost } from "./feedback-post-store";
import { matchFeedbackPosts } from "./embeddings";

const VERSION = "openrouter:perplexity/pplx-embed-v1-4b:1536";

beforeEach(() => {
  vi.stubEnv("MINDDY_CONTENT_ENCRYPTION_ENABLED", "true");
  const key = randomBytes(32);
  state.store = new EncryptedStore({ current: async () => ({ version: 1, bytes: Buffer.from(key) }),
    byVersion: async (_scope, version) => ({ version, bytes: Buffer.from(key) }) });
  state.rows = [];
  state.background = [];
  state.embedded = [];
});
afterEach(() => vi.unstubAllEnvs());

it("searches all encrypted feedback pages and filters private rows before decryption", async () => {
  for (let index = 0; index < 202; index++) {
    const best = index === 201;
    const privateRow = index === 200;
    state.rows.push(await encodeFeedbackPost({ id: `post-${String(index).padStart(3, "0")}`,
      project_id: "project-1", title: `Private title ${index}`, body: "Sensitive body",
      submitted_title: `Private title ${index}`, submitted_body: "Sensitive body",
      translated_title: null, translated_body: null, moderation_reason: null,
      embedding: best || privateRow ? "[1,0,0]" : "[0,1,0]",
      is_public: !privateRow, review_state: "published", status: "open",
      vote_count: 0, issue_id: null, merged_into_id: null, deleted_at: null,
      embedding_version: VERSION }));
  }
  const results = await matchFeedbackPosts({ projectId: "project-1", embedding: { vector: [1, 0, 0], version: VERSION },
    publicOnly: true, limit: 1 });
  expect(results).toMatchObject([{ id: "post-201", similarity: 1 }]);
  expect(JSON.stringify(results)).not.toContain("post-200");
});

describe("posts embedded by another model", () => {
  const search = { projectId: "project-1", limit: 5,
    embedding: { vector: [1, ...Array<number>(1535).fill(0)], version: VERSION } };
  const post = (id: string, version: string | null) => encodeFeedbackPost({ id, project_id: "project-1",
    title: "Edited by the team", body: "", submitted_title: `Submitted ${id}`, submitted_body: "Details",
    translated_title: null, translated_body: null, moderation_reason: null,
    embedding: JSON.stringify(search.embedding.vector), embedding_version: version,
    is_public: true, review_state: "published", status: "open", vote_count: 0, issue_id: null,
    merged_into_id: null, deleted_at: null, encryption_revision: 0 });

  beforeEach(async () => {
    state.rows = [await post("current", VERSION), await post("unknown", null),
      await post("former", "openrouter:openai/text-embedding-3-small:1536")];
  });

  it("are left out of the answer, then recomputed after it from the submitted text", async () => {
    expect((await matchFeedbackPosts(search)).map((match) => match.id)).toEqual(["current"]);
    await Promise.all(state.background);
    expect(state.embedded.sort()).toEqual(["Submitted former\n\nDetails", "Submitted unknown\n\nDetails"]);
    expect((await matchFeedbackPosts(search)).map((match) => match.id)).toEqual(["current", "former", "unknown"]);
    expect(state.background).toHaveLength(1);
  });

  it("are recomputed before the answer when the caller acts on it once", async () => {
    const matches = await matchFeedbackPosts({ ...search, refresh: "await" });
    expect(matches.map((match) => match.id)).toEqual(["current", "former", "unknown"]);
    expect(state.background).toHaveLength(0);
  });
});

it("keeps one embedding size per batch and drops malformed vectors", async () => {
  const { keepVectors } = await import("./embeddings");
  expect(keepVectors(3, [
    { index: 0, embedding: [1, 2] },
    { index: 1, embedding: [1, 2, 3] },
    { index: 2, embedding: [1, Number.NaN] },
  ], "any")).toEqual([[1, 2], null, null]);
  expect(keepVectors(2, [{ embedding: [1, 2] }, { embedding: [1, 2, 3] }], 3)).toEqual([null, [1, 2, 3]]);
});
