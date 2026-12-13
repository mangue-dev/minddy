// @vitest-environment jsdom
import { act, type ReactNode, type ComponentProps } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import type { AiKey } from "@/lib/agent-keys-api";
import { ByokConnectPanel } from "./byok-connect-panel";

const h = vi.hoisted(() => ({
  keys: [] as AiKey[], add: vi.fn(), remove: vi.fn(), invalidate: vi.fn(),
  capabilities: { managedAi: { configured: true } } as Record<string, { configured: boolean }>,
}));
vi.mock("@/lib/use-ai-keys-query", () => ({ aiKeysQueryKey: ["keys"], useAiKeysQuery: () => ({ keys: h.keys, loading: false }) }));
vi.mock("@/lib/agent-keys-api", () => ({ addAiKeyApi: h.add, deleteAiKeyApi: h.remove }));
vi.mock("@/lib/runtime-config-provider", () => ({ useRuntimeConfig: () => ({ capabilities: h.capabilities }) }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ invalidateQueries: h.invalidate }) }));
vi.mock("@/components/model-logo", () => ({ ProviderLogo: () => null }));
vi.mock("./settings-ui", () => ({
  SettingsRow: ({ label, control }: { label: ReactNode; control: ReactNode }) => <div>{label}{control}</div>,
  SettingsEmpty: ({ children }: { children: ReactNode }) => <p>{children}</p>,
}));
// Stubs for the UI primitives the component under test renders.
const uiStubs = vi.hoisted(() => {
  let value: Promise<Record<string, unknown>> | undefined;
  return () => (value ??= (async () => {
  const content = ({ children }: { children: ReactNode }) => <>{children}</>;
  return {
    cn: (...values: unknown[]) => values.filter(Boolean).join(" "), toast: { success: vi.fn(), error: vi.fn() },
    Button: ({ variant: _variant, size: _size, ...props }: ComponentProps<"button"> & { variant?: string; size?: string }) => <button {...props} />,
    Input: (props: ComponentProps<"input">) => <input {...props} />, Spinner: () => null,
    Select: ({ value, disabled, onValueChange, children }: { value: string; disabled?: boolean; onValueChange: (value: string) => void; children: ReactNode }) => <select value={value} disabled={disabled} onChange={(event) => onValueChange(event.target.value)}>{children}</select>,
    SelectTrigger: () => null, SelectValue: () => null, SelectLabel: () => null, SelectSeparator: () => null,
    SelectContent: content, SelectGroup: content,
    SelectItem: ({ value, children }: { value: string; children: ReactNode }) => <option value={value}>{children}</option>,
    DropdownMenu: content, DropdownMenuTrigger: content, DropdownMenuContent: content,
    DropdownMenuItem: ({ onSelect, children }: { onSelect: () => void; children: ReactNode }) => <button type="button" role="menuitem" onClick={onSelect}>{children}</button>,
    AlertDialog: ({ open, children }: { open: boolean; children: ReactNode }) => open ? <div>{children}</div> : null,
    AlertDialogAction: content, AlertDialogCancel: content, AlertDialogContent: content,
    AlertDialogDescription: content, AlertDialogFooter: content, AlertDialogHeader: content, AlertDialogTitle: content,
  };
})());
});
vi.mock("sonner", async (importOriginal) => {
  const stubs = await uiStubs();
  return { ...(await importOriginal<Record<string, unknown>>()), toast: stubs.toast };
});
vi.mock("@/components/ui/button", async (importOriginal) => {
  const stubs = await uiStubs();
  return { ...(await importOriginal<Record<string, unknown>>()), Button: stubs.Button };
});
vi.mock("@/components/ui/input", async (importOriginal) => {
  const stubs = await uiStubs();
  return { ...(await importOriginal<Record<string, unknown>>()), Input: stubs.Input };
});
vi.mock("@/components/ui/spinner", async (importOriginal) => {
  const stubs = await uiStubs();
  return { ...(await importOriginal<Record<string, unknown>>()), Spinner: stubs.Spinner };
});
vi.mock("@/components/ui/select", async (importOriginal) => {
  const stubs = await uiStubs();
  return { ...(await importOriginal<Record<string, unknown>>()), Select: stubs.Select, SelectTrigger: stubs.SelectTrigger, SelectValue: stubs.SelectValue, SelectLabel: stubs.SelectLabel, SelectSeparator: stubs.SelectSeparator, SelectContent: stubs.SelectContent, SelectGroup: stubs.SelectGroup, SelectItem: stubs.SelectItem };
});
vi.mock("@/components/ui/dropdown-menu", async (importOriginal) => {
  const stubs = await uiStubs();
  return { ...(await importOriginal<Record<string, unknown>>()), DropdownMenu: stubs.DropdownMenu, DropdownMenuTrigger: stubs.DropdownMenuTrigger, DropdownMenuContent: stubs.DropdownMenuContent, DropdownMenuItem: stubs.DropdownMenuItem };
});
vi.mock("@/components/ui/alert-dialog", async (importOriginal) => {
  const stubs = await uiStubs();
  return { ...(await importOriginal<Record<string, unknown>>()), AlertDialog: stubs.AlertDialog, AlertDialogAction: stubs.AlertDialogAction, AlertDialogCancel: stubs.AlertDialogCancel, AlertDialogContent: stubs.AlertDialogContent, AlertDialogDescription: stubs.AlertDialogDescription, AlertDialogFooter: stubs.AlertDialogFooter, AlertDialogHeader: stubs.AlertDialogHeader, AlertDialogTitle: stubs.AlertDialogTitle };
});
let root: ReturnType<typeof createRoot>;
let host: HTMLDivElement;
beforeEach(() => {
  vi.clearAllMocks(); vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  h.keys = []; h.add.mockResolvedValue(undefined); h.invalidate.mockResolvedValue(undefined);
  h.capabilities = { managedAi: { configured: true } };
  host = document.createElement("div"); document.body.appendChild(host); root = createRoot(host);
});
afterEach(async () => { await act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });
async function render(mode?: "onboarding" | "settings") {
  await act(() => root.render(<NextIntlClientProvider locale="en" messages={messages}><ByokConnectPanel mode={mode} /></NextIntlClientProvider>));
}
async function click(label: string) {
  const button = Array.from(host.querySelectorAll("button")).find((item) => item.textContent === label)!;
  await act(async () => button.click());
}
function key(provider: AiKey["provider"]): AiKey {
  return { id: provider, provider, key_prefix: "fixture-prefix", base_url: null,
    created_at: "2026-10-11", updated_at: "2026-10-11", last_used_at: null, validated_at: "2026-10-11",
    enabled_surfaces: ["assistant"], feature_models: {}, supported_capabilities: ["text"], assigned_capabilities: [] };
}
it("keeps several connected providers visible and offers only unconnected providers for addition", async () => {
  h.keys = [key("openrouter"), key("openai")];
  await render("settings");
  expect(host.textContent).toContain("OpenRouter"); expect(host.textContent).toContain("OpenAI");
  expect(host.querySelector("select")).toBeNull();
  expect(host.textContent).not.toContain(messages.Account.aiProviderMinddyHint);
  // The Add provider menu lists only the providers not connected yet.
  const offered = Array.from(host.querySelectorAll('[role="menuitem"]')).map((item) => item.textContent);
  expect(offered).toContain("Anthropic"); expect(offered).not.toContain("OpenRouter");
  expect(offered).not.toContain("OpenAI"); expect(offered).not.toContain(messages.Account.aiProviderMinddy);
  // Choosing one opens the form with that provider already selected.
  await click("Anthropic");
  expect(host.querySelector<HTMLSelectElement>("select")!.value).toBe("anthropic");
  const choices = Array.from(host.querySelectorAll("option")).map((item) => item.value);
  expect(choices).toContain("anthropic"); expect(choices).not.toContain("openrouter");
  expect(choices).not.toContain("openai"); expect(choices).not.toContain("minddy");
  await click(messages.Common.cancel);
  expect(host.querySelector("select")).toBeNull(); expect(h.remove).not.toHaveBeenCalled();
  expect(host.textContent).toContain("OpenRouter"); expect(host.textContent).toContain("OpenAI");
});
it("adds a provider without replacing or deleting existing connections", async () => {
  h.keys = [key("openrouter"), key("openai")];
  await render("settings"); await click("Google (Gemini)");
  expect(host.querySelector<HTMLSelectElement>("select")!.value).toBe("google");
  const input = host.querySelector<HTMLInputElement>('input[type="password"]')!;
  await act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "fixture-key");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await click(messages.Account.aiKeySave);
  expect(h.add).toHaveBeenCalledWith({ provider: "google", key: "fixture-key", baseUrl: undefined });
  expect(h.remove).not.toHaveBeenCalled(); expect(host.querySelector("select")).toBeNull();
  expect(h.invalidate).toHaveBeenCalledWith({ queryKey: ["numo-preferences"] });
  expect(host.textContent).toContain("OpenRouter"); expect(host.textContent).toContain("OpenAI");
});
it("preserves the onboarding managed-provider choice and initially open connection form", async () => {
  await render();
  expect(host.querySelector<HTMLSelectElement>("select")!.value).toBe("minddy");
  expect(host.querySelector("option[value='minddy']")).not.toBeNull();
  expect(host.querySelector("input[type='password']")).toBeNull();
  expect(host.textContent).not.toContain(messages.Account.aiAddProvider);
});
it("names the shared provider after the instance AI on a self-hosted instance (MIN-860)", async () => {
  h.capabilities = { managedAi: { configured: false }, instanceAi: { configured: true } };
  await render();
  expect(host.querySelector("option[value='minddy']")?.textContent).toBe(messages.Account.aiProviderInstance);
  expect(host.textContent).toContain(messages.Account.aiProviderInstanceHint);
  expect(host.textContent).not.toContain("minddy Cloud");
  await render("settings");
  expect(host.textContent).toContain(messages.Account.aiProviderInstanceIncluded);
  expect(host.textContent).not.toContain("minddy Cloud");
  // The administrator's provider is not the account's to edit or remove (MIN-862).
  const buttons = Array.from(host.querySelectorAll("button")).map((button) => button.textContent);
  expect(buttons).not.toContain(messages.Common.edit);
  expect(buttons).not.toContain(messages.Account.aiKeyRemove);
  expect(host.textContent).not.toContain(messages.Account.aiNoProviderEmpty);
});
it("offers no shared provider on an instance without one", async () => {
  h.capabilities = { managedAi: { configured: false }, instanceAi: { configured: false } };
  await render();
  expect(host.querySelector("option[value='minddy']")).toBeNull();
  await render("settings");
  expect(host.textContent).not.toContain(messages.Account.aiProviderInstance);
  expect(host.textContent).not.toContain(messages.Account.aiProviderMinddy);
});
it("says nothing can run yet above the add action, on an instance without shared AI or key (MIN-862)", async () => {
  h.capabilities = { managedAi: { configured: false }, instanceAi: { configured: false } };
  await render("settings");
  expect(host.textContent).toContain(messages.Account.aiNoProviderEmpty);
  expect(host.textContent).toContain(messages.Account.aiAddProvider);
  await click("Anthropic");
  expect(host.textContent).not.toContain(messages.Account.aiNoProviderEmpty);
  h.keys = [key("anthropic")];
  await render("settings");
  expect(host.textContent).not.toContain(messages.Account.aiNoProviderEmpty);
});
it("shows no empty state on minddy Cloud", async () => {
  await render("settings");
  expect(host.textContent).not.toContain(messages.Account.aiNoProviderEmpty);
});
