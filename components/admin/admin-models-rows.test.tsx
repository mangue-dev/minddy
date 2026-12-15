// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextIntlClientProvider } from "next-intl";
import messages from "@/messages/en.json";

const patch = vi.hoisted(() => vi.fn<(key: string, value: string) => Promise<void>>());
vi.mock("@hugeicons/react", () => ({ HugeiconsIcon: () => null }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/components/model-logo", () => ({ ProviderLogo: () => null }));
vi.mock("@/components/settings/settings-ui", () => ({
  SettingsRow: ({ label, hint, control }: { label: React.ReactNode; hint: React.ReactNode; control: React.ReactNode }) => (
    <div data-row>{label}<p data-hint>{hint}</p>{control}</div>
  ),
}));
// The Radix select, as a native one: its options and its change.
vi.mock("@/components/ui/select", () => {
  const Ctx = React.createContext<{ value: string; onValueChange: (value: string) => void; label?: string }>({
    value: "",
    onValueChange: () => {},
  });
  return {
    Select: ({ value, onValueChange, children }: { value: string; onValueChange: (value: string) => void; children: React.ReactNode }) => (
      <Ctx.Provider value={{ value, onValueChange }}>{children}</Ctx.Provider>
    ),
    SelectTrigger: () => null,
    SelectValue: () => null,
    SelectContent: ({ children }: { children: React.ReactNode }) => {
      const ctx = React.useContext(Ctx);
      return (
        <select aria-label="provider" value={ctx.value} onChange={(event) => ctx.onValueChange(event.target.value)}>
          {children}
        </select>
      );
    },
    SelectItem: ({ value, disabled }: { value: string; disabled?: boolean }) => (
      <option value={value} disabled={disabled}>{value}</option>
    ),
  };
});
vi.mock("@/components/admin/admin-models-shared", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/admin/admin-models-shared")>()),
  patchConfig: patch,
}));

import { ConfigRow, RoleProviderRow } from "./admin-models-rows";
import { roleDefaultModel, roleProviderState } from "./admin-models-shared";
import { getAiConfigField, type AiConfigField } from "@/lib/ai-model-config";

const field = (key: string): AiConfigField => {
  const found = getAiConfigField(key);
  if (!found) throw new Error(key);
  return found;
};
const tiers = ["llm_model_light", "llm_model_standard", "llm_model_complex"].map(field);

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  patch.mockReset().mockResolvedValue(undefined);
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function render(node: React.ReactNode) {
  act(() => {
    root.render(<NextIntlClientProvider locale="en" messages={messages}>{node}</NextIntlClientProvider>);
  });
}

describe("roleProviderState (MIN-852)", () => {
  it("offers only the providers that serve the role", () => {
    const state = roleProviderState("issue_embedding_model", {}, ["anthropic", "openai"]);
    expect(state).toMatchObject({ serving: ["openai"], listed: "openai", unavailable: false });
  });

  it("does not read a saved model as OpenRouter's on an instance without OpenRouter (MIN-1180)", () => {
    const values = { llm_model_light: "deepseek/deepseek-v4-flash" };
    expect(roleProviderState("llm_model_light", values, ["anthropic"]))
      .toMatchObject({ chosen: "anthropic", listed: "anthropic", unavailable: false, savedModelApplies: false });
    // With OpenRouter configured, the historical reading stays.
    expect(roleProviderState("llm_model_light", values, ["openrouter", "anthropic"]))
      .toMatchObject({ chosen: "openrouter", unavailable: false, savedModelApplies: true });
    expect(roleProviderState("llm_model_light", { ...values, llm_provider: "anthropic" }, ["anthropic"]))
      .toMatchObject({ chosen: "anthropic", savedModelApplies: true });
  });

  it("runs a role whose provider left on the default one", () => {
    const state = roleProviderState("llm_model_light", { llm_provider: "google" }, ["anthropic"]);
    expect(state).toMatchObject({ chosen: "google", listed: "anthropic", unavailable: true });
  });
});

describe("RoleProviderRow (MIN-852)", () => {
  it("moves the three language-model tiers together and clears their models", async () => {
    const saved: Record<string, string> = {};
    render(
      <RoleProviderRow
        modelFields={tiers}
        roleLabel="Language models"
        values={{ llm_provider: "openrouter", llm_model_standard: "openai/gpt-5.5" }}
        providers={["openrouter", "anthropic"]}
        onSaved={(key, value) => { saved[key] = value; }}
      />,
    );
    const select = container.querySelector("select") as HTMLSelectElement;
    expect([...select.options].map((option) => option.value)).toEqual(["openrouter", "anthropic"]);

    await act(async () => {
      select.value = "anthropic";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(patch.mock.calls).toEqual([["llm_provider", "anthropic"], ["llm_model_standard", ""]]);
    expect(saved).toEqual({ llm_provider: "anthropic", llm_model_standard: "" });
  });

  it("says what to add when no provider of the instance serves the role", () => {
    render(
      <RoleProviderRow
        modelFields={[field("issue_embedding_model")]}
        roleLabel="Embeddings"
        values={{}}
        providers={["anthropic"]}
        onSaved={() => {}}
      />,
    );
    expect(container.querySelector("select")).toBeNull();
    expect(container.textContent).toContain(messages.Admin.aiProviders.roleUnserved);
  });
});

describe("decision engine row (MIN-1183)", () => {
  const engine = field("decision_engine");

  it("locks the language model when no provider of the instance runs a decision model", () => {
    render(<ConfigRow field={engine} values={{}} providers={["anthropic"]} onSaved={() => {}} />);
    const toggle = container.querySelector<HTMLButtonElement>("#cfg-decision_engine");
    expect(toggle?.getAttribute("aria-checked")).toBe("true");
    expect(toggle?.disabled).toBe(true);
    expect(container.querySelector("[data-hint]")?.textContent).toBe(messages.Admin.decisionModelUnserved);
  });

  it("leaves the choice to the administrator once OpenRouter is configured", () => {
    render(<ConfigRow field={engine} values={{}} providers={["anthropic", "openrouter"]} onSaved={() => {}} />);
    const toggle = container.querySelector<HTMLButtonElement>("#cfg-decision_engine");
    expect(toggle?.getAttribute("aria-checked")).toBe("false");
    expect(toggle?.disabled).toBe(false);
  });
});

describe("roleDefaultModel (MIN-1184)", () => {
  const light = field("llm_model_light");
  const recommended = {
    llm_model_light: "openai/gpt-5.5-mini",
    byok_default_anthropic_llm_model_light: "claude-haiku-5-5",
  };

  it("shows what minddy Cloud recommends for a role left at its default", () => {
    expect(roleDefaultModel(light, "openrouter", {}, recommended)).toEqual({ model: "openai/gpt-5.5-mini", recommended: true });
    expect(roleDefaultModel(light, "anthropic", {}, recommended)).toEqual({ model: "claude-haiku-5-5", recommended: true });
  });

  it("keeps the administrator's provider default and the built-in one otherwise", () => {
    expect(roleDefaultModel(light, "anthropic", { byok_default_anthropic_llm_model_light: "claude-sonnet-5-5" }, recommended))
      .toEqual({ model: "claude-sonnet-5-5", recommended: false });
    expect(roleDefaultModel(light, "openrouter", {})).toEqual({ model: light.fallback, recommended: false });
  });
});
