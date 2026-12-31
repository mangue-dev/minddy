// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import messages from "@/messages/en.json";

const h = vi.hoisted(() => ({
  addAgent: vi.fn(), refresh: vi.fn(async () => {}), error: vi.fn(), success: vi.fn(), statuses: [] as unknown[],
}));
vi.mock("sonner", () => ({ toast: { error: h.error, success: h.success, info: vi.fn() } }));
vi.mock("@/lib/code-agent/use-code-desktop", () => ({
  useCodeClis: () => ({
    bridge: { addAgent: h.addAgent, accounts: { add: vi.fn(), rename: vi.fn(), remove: vi.fn() }, login: vi.fn() },
    statuses: h.statuses, checking: false, refresh: h.refresh,
  }),
}));

import { AccountCodeAgentsSection } from "./account-code-agents-section";

let host: HTMLDivElement;
let root: Root;
const button = (name: string) => [...document.querySelectorAll<HTMLButtonElement>("button")].find((item) => item.textContent === name);
const field = (label: string) => {
  const found = [...document.querySelectorAll("label")].find((item) => item.textContent === label)!;
  return document.getElementById(found.htmlFor) as HTMLInputElement;
};
async function type(label: string, value: string) {
  await act(async () => {
    const input = field(label);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
const click = (name: string) => act(async () => button(name)!.click());

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  h.statuses = [
    { cli: "antigravity", installed: true, version: "1.6.7", signedIn: true },
    { cli: "acp", installed: true, version: null, signedIn: null, accounts: [{ id: "aaaaaaaaaaaa", name: "Gone", signedIn: false, command: "gone --acp" }] },
  ];
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}><TooltipProvider><AccountCodeAgentsSection /></TooltipProvider></NextIntlClientProvider>,
  ));
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("adding an agent by its command (MIN-1281)", () => {
  it("shows each added agent with its command, and no sign-in minddy could not start", () => {
    expect(host.textContent).toContain("Antigravity");
    expect(host.textContent).toContain("gone --acp");
    expect(host.textContent).toContain("Program not found");
    expect(button("Sign in")).toBeUndefined();
  });

  it("sends the arguments parted, and closes once the agent is added", async () => {
    h.addAgent.mockResolvedValueOnce({ status: "cancelled" }).mockResolvedValueOnce({ status: "added", accountId: "bbbbbbbbbbbb" });
    await click("Add an agent");
    expect(button("Continue")!.disabled).toBe(true);
    await type("Agent name", " Mine ");
    await type("Command", "qwen");
    await type("Arguments (optional)", "--acp --model 'big one'");
    await click("Continue");
    expect(h.addAgent).toHaveBeenCalledWith({ name: "Mine", agent: { command: "qwen", args: ["--acp", "--model", "big one"] } });
    // Declined in the app's own dialog: what was typed stays.
    expect(field("Command").value).toBe("qwen");
    await click("Continue");
    expect(h.success).toHaveBeenCalledWith("Mine added");
    expect(h.refresh).toHaveBeenCalledOnce();
    expect(button("Continue")).toBeUndefined();
  });

  it("asks for nothing when the command cannot be one, and says when its program is missing", async () => {
    await click("Add an agent");
    await type("Agent name", "Mine");
    await type("Command", "./here");
    await click("Continue");
    await type("Command", "qwen");
    await type("Arguments (optional)", "'open");
    await click("Continue");
    expect(h.addAgent).not.toHaveBeenCalled();
    expect(h.error).toHaveBeenCalledTimes(2);
    h.addAgent.mockResolvedValueOnce({ status: "failed", reason: "not_found" });
    await type("Arguments (optional)", "--acp");
    await click("Continue");
    expect(h.error).toHaveBeenLastCalledWith("qwen was not found on this computer.");
    expect(button("Continue")).toBeDefined();
  });
});
