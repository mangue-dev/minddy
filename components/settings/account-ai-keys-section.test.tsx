// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import type { AiKey } from "@/lib/agent-keys-api";
import type { AiProviderOption } from "@/lib/ai-provider-options";
import { AccountAiKeysSection } from "./account-ai-keys-section";

const minddy: AiProviderOption = { id: "minddy", label: "minddy Cloud" };
const anthropic: AiProviderOption = { id: "anthropic", label: "Anthropic" };

const h = vi.hoisted(() => ({
  sharedAi: "cloud_plan" as "cloud_plan" | "instance" | null,
  keys: [] as AiKey[],
  // The roles the instance AI runs (MIN-1182); undefined reads as every role.
  sharedAiRoles: undefined as string[] | undefined,
  saveNumo: vi.fn(),
  setRoute: vi.fn(),
  numo: null as null | {
    provider: string | null; default_model: string | null; application_model: string | null; model_locked?: boolean;
    tiers: Record<string, { model: string | null; reasoning_level: string | null; application_model: string | null }>;
    providers: unknown[];
  },
  numoError: null as Error | null,
  routes: {} as Record<string, string | null>,
  options: [] as unknown[],
  saveDecisions: vi.fn(),
  decisions: null as null | {
    instance_engine: "model" | "llm"; engine: "model" | "llm" | null; provider: string | null;
    model: string | null; default_model: string | null; providers: unknown[];
    current_engine?: "model" | "llm"; engines?: Array<"model" | "llm">; shared_engines?: Array<"model" | "llm">;
  },
}));
vi.mock("@/lib/use-shared-ai", () => ({ useSharedAi: () => h.sharedAi }));
// With AI, as these suites assume (MIN-851).
vi.mock("@/lib/use-ai-availability", async () =>
  (await import("@/test/ai-available-mock")).aiAvailableModule);

vi.mock("@/lib/use-ai-decisions-query", () => ({
  useAiDecisionsQuery: () => ({ data: h.decisions ?? undefined, error: null }),
  useSaveAiDecisions: () => ({ mutate: h.saveDecisions }),
}));
vi.mock("@/lib/use-numo-preferences-query", () => ({
  useNumoPreferencesQuery: () => ({ data: h.numo ?? undefined, isPending: false, error: h.numoError }),
  useSaveNumoPreferences: () => ({ mutate: h.saveNumo }),
}));
vi.mock("@/lib/use-ai-routes-query", () => ({
  useAiRoutesQuery: () => ({ data: {
    routes: new Proxy(h.routes, { get: (target, usage: string) => usage in target ? target[usage] : "minddy" }),
    options: new Proxy({}, { get: () => h.options }),
  } }),
  useSetAiRoute: () => ({ mutate: h.setRoute }),
}));
vi.mock("@/components/ai-provider-label", () => ({
  ProviderOptionLabel: ({ option }: { option: { label: string } }) => <span>{option.label}</span>,
}));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ invalidateQueries: vi.fn() }) }));
vi.mock("@/lib/use-ai-keys-query", () => ({ aiKeysQueryKey: ["keys"], useAiKeysQuery: () => ({ keys: h.keys, sharedAiRoles: h.sharedAiRoles, loading: false }) }));
vi.mock("@/lib/agent-keys-api", () => ({ updateAiKeyPreferencesApi: vi.fn() }));
vi.mock("@/components/settings/byok-connect-panel", () => ({ ByokConnectPanel: () => <div>General API credentials</div> }));
vi.mock("@/components/agent/model-combobox", () => ({
  ModelCombobox: ({ scope, value, onChange, disabled, providerChoice, capability }: { scope?: string; value: string; onChange: (value: string) => void; disabled: boolean; providerChoice?: string | null; capability?: string }) => (
    <select aria-label={`Fixture model ${scope}`} data-provider={providerChoice ?? ""} data-capability={capability ?? ""} value={value} disabled={disabled}
      onChange={(event) => onChange(event.target.value)}>
      <option value="">App default</option><option value="provider/model">Specific model</option>
    </select>
  ),
}));
// The language model's picker, as the model and level it hands back.
vi.mock("@/components/settings/llm-model-picker", () => ({
  LlmModelPicker: ({ provider, value, onChange, disabled, ariaLabel }: { provider: string; value: { model: string | null; reasoningLevel: string | null }; onChange: (next: { model: string | null; reasoningLevel: string | null }) => void; disabled?: boolean; ariaLabel: string }) => (
    <select aria-label="Fixture model assistant" data-tier={ariaLabel} data-provider={provider} data-reasoning={value.reasoningLevel ?? ""}
      value={value.model ?? ""} disabled={disabled}
      onChange={(event) => onChange({ model: event.target.value || null, reasoningLevel: event.target.value ? "high" : null })}>
      <option value="">App default</option><option value="provider/model">Specific model</option>
    </select>
  ),
}));
vi.mock("@/components/settings/settings-ui", () => ({
  SettingsGroup: ({ title, children }: { title: string; children: ReactNode }) => <section><h3>{title}</h3>{children}</section>,
  SettingsRow: ({ label, hint, control, children }: { label: ReactNode; hint?: ReactNode; control: ReactNode; children: ReactNode }) => <article>{label}<p>{hint}</p>{control}{children}</article>,
}));
vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@/components/ui/select", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  Select: ({ value, disabled, onValueChange, children }: { value: string; disabled?: boolean; onValueChange: (value: string) => void; children: ReactNode }) => <select aria-label="Fixture provider" value={value} disabled={disabled} onChange={(event) => onValueChange(event.target.value)}>{value === "" && <option value="">No choice yet</option>}{children}</select>,
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: ReactNode }) => <option value={value}>{children}</option>,
}));

let root: ReturnType<typeof createRoot>;
let host: HTMLDivElement;
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  h.sharedAi = "cloud_plan";
  h.keys = [];
  h.sharedAiRoles = undefined;
  const tier = { model: null, reasoning_level: null, application_model: "provider/model" };
  h.numo = {
    provider: "minddy", default_model: null, application_model: "provider/model",
    tiers: { light: tier, standard: tier, complex: tier }, providers: [minddy, anthropic],
  };
  h.numoError = null;
  h.routes = {};
  h.options = [minddy, anthropic];
  h.decisions = { instance_engine: "model", engine: null, provider: "minddy", model: null, default_model: null, providers: [minddy, anthropic] };
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});
async function render() {
  await act(() => root.render(<NextIntlClientProvider locale="en" messages={messages}><AccountAiKeysSection /></NextIntlClientProvider>));
}
const providerSelects = () => [...host.querySelectorAll<HTMLSelectElement>('select[aria-label="Fixture provider"]')];
async function change(select: HTMLSelectElement, value: string) {
  await act(async () => { select.value = value; select.dispatchEvent(new Event("change", { bubbles: true })); });
}

const anthropicKey = (featureModels: Record<string, string> = {}): AiKey => ({
  id: "key-anthropic", provider: "anthropic", key_prefix: "sk-ant", base_url: null,
  created_at: "2026-10-10", updated_at: "2026-10-10", last_used_at: null, validated_at: "2026-10-10",
  enabled_surfaces: [], feature_models: featureModels, supported_capabilities: ["text"], assigned_capabilities: [],
});

it("offers one provider per model role, never one per feature (MIN-954)", async () => {
  await render();
  const text = host.textContent ?? "";
  expect(text).toContain("General API credentials");
  for (const role of [messages.Account.aiRole_llm, messages.Account.aiRole_embedding,
    messages.Account.aiRole_transcription, messages.Account.aiRole_decision]) {
    expect(text).toContain(role);
  }
  for (const usage of ["Conversation titles", "Numo code work"]) expect(text).not.toContain(usage);
  // Language model, embeddings, speech to text, then the decisions' kind and provider (MIN-980).
  expect(providerSelects()).toHaveLength(5);
});

it("moves Numo conversations to another provider and restarts on that provider's default model", async () => {
  h.numo = { ...h.numo!, default_model: "provider/model" };
  await render();
  await change(providerSelects()[0]!, "anthropic");
  expect(h.saveNumo).toHaveBeenCalledWith({ provider: "anthropic", default_model: null, reasoning_level: null });
  expect(h.setRoute).not.toHaveBeenCalled();
});

it("saves one task tier's model and reasoning level for its current provider (MIN-1097)", async () => {
  h.numo = { ...h.numo!, provider: "anthropic" };
  await render();
  const pickers = [...host.querySelectorAll<HTMLSelectElement>('select[aria-label="Fixture model assistant"]')];
  expect(pickers.map((picker) => picker.dataset.tier)).toEqual([
    messages.Account.aiTier_light, messages.Account.aiTier_standard, messages.Account.aiTier_complex,
  ]);
  const complex = pickers[2]!;
  expect(complex.dataset.provider).toBe("anthropic");
  await change(complex, "provider/model");
  expect(h.saveNumo).toHaveBeenCalledWith({
    provider: "anthropic", tier: "complex", default_model: "provider/model", reasoning_level: "high",
  });
});

it("offers no Numo model on minddy Cloud, where the instance sets it (MIN-954)", async () => {
  h.numo = { ...h.numo!, model_locked: true };
  await render();
  expect(host.querySelector('select[aria-label="Fixture model assistant"]')).toBeNull();
  // The provider stays a choice: a personal key brings the model back.
  expect(providerSelects()).toHaveLength(5);
});

it("routes the embedding role alone", async () => {
  await render();
  await change(providerSelects()[1]!, "anthropic");
  expect(h.setRoute).toHaveBeenCalledWith({ usage: "issue_embedding_model", provider: "anthropic" });
  expect(h.saveNumo).not.toHaveBeenCalled();
});

it("shows a key's model under its provider, and none for minddy Cloud", async () => {
  h.keys = [anthropicKey({ transcription_model: "provider/model" })];
  h.routes = { transcription_model: "anthropic" };
  await render();
  const byok = [...host.querySelectorAll<HTMLSelectElement>('select[aria-label="Fixture model byok"]')];
  expect(byok).toHaveLength(1);
  expect(byok[0]!.value).toBe("provider/model");
  expect(byok[0]!.dataset.provider).toBe("anthropic");
});

it("shows a single available provider as text rather than a choice", async () => {
  h.numo = { ...h.numo!, providers: [minddy] };
  h.options = [minddy];
  h.decisions = { ...h.decisions!, providers: [minddy] };
  await render();
  // Only the kind of model for decisions stays a choice.
  expect(providerSelects()).toHaveLength(1);
  expect(host.textContent).toContain("minddy Cloud");
});

it("reports a preference that never loaded, but keeps a loaded one usable after a refresh failure (MIN-722)", async () => {
  h.numoError = new Error("Fixture refresh failure");
  await render();
  expect(host.querySelector('[role="alert"]')).toBeNull();
  expect(host.querySelector<HTMLSelectElement>('select[aria-label="Fixture model assistant"]')!.disabled).toBe(false);
  h.numo = null;
  await render();
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(messages.Account.numoModelLoadError);
});

const decisionEngine = () => providerSelects()[3]!;
const decisionProvider = () => providerSelects()[4]!;

it("picks the kind of model for decisions, the instance's kind following the administrator (MIN-980)", async () => {
  await render();
  expect(decisionEngine().value).toBe("model");
  expect([...decisionEngine().options].map((option) => option.textContent))
    .toEqual(["Decision model (default)", "Language model"]);
  await change(decisionEngine(), "llm");
  expect(h.saveDecisions).toHaveBeenCalledWith({ engine: "llm" });

  h.decisions = { ...h.decisions!, engine: "llm" };
  await render();
  expect(decisionEngine().value).toBe("llm");
  await change(decisionEngine(), "model");
  // Choosing the instance's kind clears the account's own choice.
  expect(h.saveDecisions).toHaveBeenLastCalledWith({ engine: null });
});

it("follows an instance that decides with a language model (MIN-980)", async () => {
  h.decisions = { ...h.decisions!, instance_engine: "llm" };
  await render();
  expect(decisionEngine().value).toBe("llm");
  expect(decisionEngine().selectedOptions[0]!.textContent).toBe("Language model (default)");
});

it("routes decisions to one of the providers that can answer them (MIN-980)", async () => {
  const openrouter: AiProviderOption = { id: "openrouter", label: "OpenRouter" };
  h.decisions = { ...h.decisions!, providers: [minddy, openrouter] };
  await render();
  expect(decisionProvider().value).toBe("minddy");
  expect([...decisionProvider().options].map((option) => option.value)).toEqual(["minddy", "openrouter"]);
  await change(decisionProvider(), "openrouter");
  expect(h.saveDecisions).toHaveBeenCalledWith({ provider: "openrouter" });
});

it("lists a key's decision models, or its language models once the switch is on (MIN-980)", async () => {
  h.decisions = { ...h.decisions!, provider: "openrouter", model: "typesafe/jev-1.13", default_model: "typesafe/jev-1.13" };
  await render();
  let pickers = [...host.querySelectorAll<HTMLSelectElement>('select[aria-label="Fixture model byok"]')];
  expect(pickers).toHaveLength(1);
  expect(pickers[0]!.dataset.capability).toBe("decision");
  expect(pickers[0]!.dataset.provider).toBe("openrouter");
  await change(pickers[0]!, "");
  expect(h.saveDecisions).toHaveBeenCalledWith({ model: null });

  h.decisions = { ...h.decisions!, engine: "llm", model: null };
  await render();
  pickers = [...host.querySelectorAll<HTMLSelectElement>('select[aria-label="Fixture model byok"]')];
  expect(pickers[0]!.dataset.capability).toBe("text");
});

it("offers no decision model on minddy Cloud, where the instance sets it (MIN-980)", async () => {
  h.decisions = { ...h.decisions!, provider: "minddy" };
  await render();
  expect(host.querySelector('select[aria-label="Fixture model byok"]')).toBeNull();
});

describe("on an instance whose AI runs the language model only (MIN-1182, MIN-1183)", () => {
  const instanceAi: AiProviderOption = { id: "minddy", label: "Instance AI" };
  const openai: AiProviderOption = { id: "openai", label: "OpenAI" };
  beforeEach(() => {
    h.sharedAi = "instance";
    h.sharedAiRoles = ["llm"];
    h.routes = { issue_embedding_model: null, transcription_model: null };
    h.options = [openai];
    h.decisions = {
      instance_engine: "llm", engine: null, current_engine: "llm", engines: ["llm"], shared_engines: ["llm"],
      provider: "minddy", model: null, default_model: null, providers: [instanceAi],
    };
  });

  it("says the instance does not run embeddings or speech to text, and offers the account's own providers", async () => {
    await render();
    const notice = messages.Account.aiRoleNotOnInstance;
    expect((host.textContent ?? "").split(notice)).toHaveLength(3);
    expect([...providerSelects()[1]!.options].map((option) => option.value)).toContain("openai");
    await change(providerSelects()[1]!, "openai");
    expect(h.setRoute).toHaveBeenCalledWith({ usage: "issue_embedding_model", provider: "openai" });
  });

  it("drops the notice once the account routes its own key to the role", async () => {
    h.routes = { issue_embedding_model: "openai", transcription_model: "openai" };
    await render();
    expect(host.textContent).not.toContain(messages.Account.aiRoleNotOnInstance);
  });

  it("shows the language model as the only kind for decisions, with nothing to choose", async () => {
    await render();
    const text = host.textContent ?? "";
    expect(text).toContain("Language model (default)");
    expect(text).not.toContain("Decision model");
    expect(providerSelects().some((select) => [...select.options].some((option) => option.value === "llm"))).toBe(false);
  });

  it("offers the decision model again once the account's own OpenRouter key answers it", async () => {
    h.decisions = { ...h.decisions!, engines: ["model", "llm"] };
    await render();
    const engine = providerSelects().find((select) => [...select.options].some((option) => option.value === "model"));
    expect([...engine!.options].map((option) => option.value)).toEqual(["model", "llm"]);
    expect(engine!.value).toBe("llm");
  });
});

describe("on a self-hosted instance without instance AI (MIN-862)", () => {
  const anthropicOnly = () => {
    h.sharedAi = null;
    h.keys = [anthropicKey()];
    h.numo = { ...h.numo!, provider: "anthropic", providers: [anthropic] };
    // Anthropic serves neither embeddings nor speech to text.
    h.routes = { issue_embedding_model: null, transcription_model: null };
    h.options = [];
    h.decisions = { ...h.decisions!, provider: null, providers: [] };
  };

  it("shows no model choice at all while no provider is connected", async () => {
    h.sharedAi = null;
    await render();
    expect(host.textContent).toContain("General API credentials");
    expect(host.textContent).not.toContain(messages.Account.aiUsagesTitle);
    expect(host.textContent).not.toContain("minddy Cloud");
    expect(providerSelects()).toHaveLength(0);
    expect(host.querySelector('select[aria-label^="Fixture model"]')).toBeNull();
  });

  it("keeps the models hidden while the only key is unconfirmed", async () => {
    h.sharedAi = null;
    h.keys = [{ ...anthropicKey(), validated_at: null }];
    await render();
    expect(host.textContent).not.toContain(messages.Account.aiUsagesTitle);
  });

  it("offers only the connected key, and no provider where it cannot serve", async () => {
    anthropicOnly();
    await render();
    const text = host.textContent ?? "";
    expect(text).toContain(messages.Account.aiUsagesTitle);
    expect(text).toContain("Anthropic");
    expect(text).not.toContain("minddy Cloud");
    // Embeddings and speech to text say they have no provider rather than inventing one.
    expect(text.split(messages.Account.aiProviderNone)).toHaveLength(4);
    // Only the kind of model for decisions is a choice; the key's tiers are shown.
    expect(providerSelects()).toHaveLength(1);
    expect(host.querySelectorAll('select[aria-label="Fixture model assistant"]')).toHaveLength(3);
  });

  it("asks for a provider rather than showing one the account never chose", async () => {
    const openai: AiProviderOption = { id: "openai", label: "OpenAI" };
    anthropicOnly();
    h.options = [anthropic, openai];
    await render();
    const embedding = providerSelects()[0]!;
    expect(embedding.value).toBe("");
    expect([...embedding.options].map((option) => option.value)).toEqual(["", "anthropic", "openai"]);
    await change(embedding, "openai");
    expect(h.setRoute).toHaveBeenCalledWith({ usage: "issue_embedding_model", provider: "openai" });
  });

  it("shows no model picker for a language model without a provider", async () => {
    anthropicOnly();
    h.numo = { ...h.numo!, provider: null, providers: [anthropic, { id: "openai", label: "OpenAI" }] };
    await render();
    expect(providerSelects()[0]!.value).toBe("");
    expect(host.querySelector('select[aria-label="Fixture model assistant"]')).toBeNull();
  });
});

it("offers the instance AI with personal keys on a self-hosted instance (MIN-862)", async () => {
  const instance: AiProviderOption = { id: "minddy", label: "Instance AI" };
  h.sharedAi = "instance";
  h.numo = { ...h.numo!, model_locked: true, providers: [instance, anthropic] };
  h.options = [instance, anthropic];
  await render();
  expect(host.textContent).toContain(messages.Account.aiUsagesTitle);
  expect([...providerSelects()[0]!.options].map((option) => option.textContent)).toEqual(["Instance AI", "Anthropic"]);
});
