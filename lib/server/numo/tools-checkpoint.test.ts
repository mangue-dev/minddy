import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { EncryptedStore } from "@/lib/server/encryption/store";

vi.mock("server-only", () => ({}));
const material = Buffer.alloc(32, 97);
vi.mock("@/lib/server/encryption/registry", () => ({
  getEncryptedStore: () => new EncryptedStore({
    current: async () => ({ version: 2, bytes: Buffer.from(material) }),
    byVersion: async (_scope: unknown, version: number) => ({ version, bytes: Buffer.from(material) }),
  }),
}));

import { sealToolRound } from "./conversation-content";
import { decodeNumoCheckpoint } from "./tool-content";

// Protection on: the tool-content scope row exists.
const service = {
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: true }, error: null }) }) }) }),
} as unknown as SupabaseClient;

const round = {
  assistantContent: "Checking.",
  assistantReasoning: null,
  pendingToolCalls: [{ id: "call-1", type: "function" as const, function: { name: "get_issue", arguments: "{}" } }],
  roundCount: 2,
  completionRepairs: 1,
};

describe("the tools checkpoint of a new round (MIN-1119)", () => {
  async function sealed(extra: { outputTokenBase?: number }) {
    const result = await sealToolRound(service, {
      userId: "user", turnId: "turn", messageId: "message", round: { ...round, ...extra },
    });
    return decodeNumoCheckpoint("user", "turn", result!.checkpoint as never);
  }

  it("keeps the output ceiling a truncated reply raised, so a resumed turn does not hit it again", async () => {
    expect(await sealed({ outputTokenBase: 8192 })).toMatchObject({
      phase: "tools", roundCount: 2, completionRepairs: 1, outputTokenBase: 8192,
    });
  });

  it("leaves the default ceiling out of the checkpoint", async () => {
    expect(await sealed({})).not.toHaveProperty("outputTokenBase");
  });
});
