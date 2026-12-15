// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAiAvailability } from "@/lib/use-ai-availability";
import { aiKeysQueryKey } from "@/lib/use-ai-keys-query";

const state = vi.hoisted(() => ({
  edition: "self-hosted" as "self-hosted" | "cloud",
}));

vi.mock("@/lib/auth-context", () => ({
  useAuthOptional: () => ({ user: { id: "user-1" }, loading: false }),
}));
// The page was served before any shared AI was configured.
vi.mock("@/lib/runtime-config-provider", () => ({
  useOptionalRuntimeConfig: () => ({ edition: state.edition, capabilities: {} }),
}));
vi.mock("@/lib/agent-keys-api", () => ({ fetchAiKeysApi: vi.fn() }));

let container: HTMLDivElement;
let root: Root;
let latest: ReturnType<typeof useAiAvailability> | null;

function Harness() {
  latest = useAiAvailability();
  return null;
}

function render(sharedAi: boolean, sharedAiRoles?: string[]) {
  const client = new QueryClient();
  client.setQueryData(aiKeysQueryKey, { keys: [], shared_ai: sharedAi, shared_ai_roles: sharedAiRoles });
  act(() => root.render(createElement(QueryClientProvider, { client }, createElement(Harness))));
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  state.edition = "self-hosted";
  latest = null;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("useAiAvailability", () => {
  it("picks up an instance AI connected after the page loaded (MIN-1167)", () => {
    render(true);
    expect(latest!.source).toBe("instance");
    expect(latest!.runs("llm")).toBe(true);
  });

  it("runs only the roles the instance AI's providers serve (MIN-1182)", () => {
    // Anthropic alone: Numo, no dictation, no search by meaning.
    render(true, ["llm"]);
    expect(latest!.runs("llm")).toBe(true);
    expect(latest!.runs("transcription")).toBe(false);
    expect(latest!.runs("embedding")).toBe(false);
  });

  it("runs every role once the instance AI has a provider for each (MIN-1182)", () => {
    render(true, ["llm", "embedding", "transcription"]);
    expect(latest!.runs("transcription")).toBe(true);
    expect(latest!.runs("embedding")).toBe(true);
  });

  it("has no AI while no shared AI serves the account", () => {
    render(false);
    expect(latest!.source).toBe("none");
    expect(latest!.runs("llm")).toBe(false);
  });

  it("never reads an instance AI on minddy Cloud", () => {
    state.edition = "cloud";
    render(true);
    expect(latest!.source).toBe("none");
  });
});
