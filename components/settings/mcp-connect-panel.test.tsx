// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { McpConnectPanel } from "./mcp-connect-panel";

const h = vi.hoisted(() => ({
  grants: [] as { agent: string | null; client_id: string }[],
  poll: vi.fn(),
  appUrl: null as string | null,
}));
vi.mock("@/lib/runtime-config-provider", () => ({
  useOptionalRuntimeConfig: () => (h.appUrl ? { appUrl: h.appUrl } : null),
}));
vi.mock("@/lib/use-oauth-grants-query", () => ({
  useOAuthGrantsQuery: (options: { refetchInterval?: number | false }) => {
    h.poll(options.refetchInterval);
    return { grants: h.grants, loading: false };
  },
}));
vi.mock("@/components/mcp-agent-logo", () => ({ McpAgentLogo: () => null }));
// Steps swap at once: the exit animation of `mode="wait"` never ends in jsdom.
vi.mock("framer-motion", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  AnimatePresence: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/ui/tooltip", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  Tooltip: ({ children }: { children: ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ children }: { children: ReactNode }) => <>{children}</>,
  TooltipContent: () => null,
}));

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  h.grants = [];
  h.appUrl = null;
  h.poll.mockReset();
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const heading = () => document.body.querySelector('[role="dialog"] form h2')?.textContent;
const render = (onConnected = vi.fn()) =>
  act(async () => root.render(
    <NextIntlClientProvider locale="en" messages={messages}><McpConnectPanel onConnected={onConnected} /></NextIntlClientProvider>,
  ));
const cta = () => document.body.querySelector<HTMLButtonElement>("[data-wizard-cta]")!;

it("installs, then waits for the agent's sign-in while polling the grants", async () => {
  await render();
  const claude = [...host.querySelectorAll("button")].find((item) => item.textContent === "Claude Code")!;
  await act(async () => claude.click());
  expect(heading()).toBe("Add minddy to Claude Code");
  // The prompt comes first and carries the same setup as the manual steps.
  const writeText = vi.fn(async () => {});
  vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
  const button = (label: string) => [...document.body.querySelectorAll("button")].find((item) => item.textContent === label)!;
  await act(async () => button(messages.Account.copyAgentPrompt).click());
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining("claude mcp add --scope user"));
  expect(document.body.textContent).not.toContain("claude mcp add --scope user");
  await act(async () => button(messages.Account.manualSetup).click());
  expect(document.body.textContent).toContain("claude mcp add --scope user");
  expect(h.poll).toHaveBeenLastCalledWith(false);

  await act(async () => cta().click());
  expect(heading()).toBe(messages.Account.mcpAuthorizeTitle);
  expect(h.poll).toHaveBeenLastCalledWith(3000);
  // Without a grant, the button does not claim the connection.
  expect(cta().textContent).toContain(messages.Account.mcpWizardDone);
});

it("says the agent is connected once its grant appears", async () => {
  const onConnected = vi.fn();
  // The access minddy's desktop app gave the CLIs it runs connects no agent.
  h.grants = [{ agent: "claude", client_id: "mdyc_code_abc" }];
  await render(onConnected);
  h.grants = [{ agent: "claude", client_id: "mdyc_abc" }];
  const claude = [...host.querySelectorAll("button")].find((item) => item.textContent === "Claude Code")!;
  await act(async () => claude.click());
  await act(async () => cta().click());
  expect(heading()).toBe("Claude Code is connected");
  expect(cta().textContent).toContain(messages.Account.mcpDialogDone);
  await act(async () => cta().click());
  expect(onConnected).toHaveBeenCalled();
});

const openManualSetup = async (label: string) => {
  const item = [...host.querySelectorAll("button")].find((button) => button.textContent === label)!;
  await act(async () => item.click());
  const manual = [...document.body.querySelectorAll("button")].find((button) => button.textContent === messages.Account.manualSetup)!;
  await act(async () => manual.click());
};

it("gives Claude Desktop a connector URL on a server instance", async () => {
  h.appUrl = "https://tickets.example.com";
  await render();
  expect(host.textContent).not.toContain(messages.Account.mcpLocalInstanceNote);
  await openManualSetup("Claude Desktop");
  expect(document.body.textContent).toContain(messages.Account.mcpHintConnector);
  expect(document.body.textContent).not.toContain("mcp-remote");
});

it("gives Claude Desktop the local bridge, on the configured origin, on a loopback instance", async () => {
  // The page is open on 127.0.0.1 while the OAuth metadata names localhost:
  // the setup must carry the configured origin (MIN-859).
  h.appUrl = "http://localhost:6463";
  vi.stubGlobal("location", { ...window.location, origin: "http://127.0.0.1:6463" });
  await render();
  expect(host.textContent).toContain(messages.Account.mcpLocalInstanceNote);
  await openManualSetup("Claude Desktop");
  expect(document.body.textContent).toContain(messages.Account.mcpHintClaudeDesktopLocal);
  const code = document.body.querySelector('[role="dialog"] code')?.textContent ?? "";
  expect(JSON.parse(code)).toEqual({
    mcpServers: { minddy: { command: "npx", args: ["-y", "mcp-remote", "http://localhost:6463/api/mcp"] } },
  });
});
