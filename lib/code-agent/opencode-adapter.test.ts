import { describe, expect, it, vi } from "vitest";

import { opencodeAdapter } from "@/lib/code-agent/engine/opencode";

describe("OpenCode adapter", () => {
  it("refuses a teammate's conversation before starting a server, which would share the owner's MCP servers (MIN-1215)", async () => {
    const emit = vi.fn();
    await expect(opencodeAdapter.start({ cwd: "/repo", resumeId: null, filesDir: null, model: null, effort: null,
      mcp: null, mcpAlone: true, instructions: null, emit, ended: () => {} })).rejects.toThrow(/another member/);
    expect(emit).not.toHaveBeenCalled();
  });
});
