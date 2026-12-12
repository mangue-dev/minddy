// @vitest-environment jsdom
import React, { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SelfHostingInstallWizard } from "@/components/marketing/self-hosting-install-wizard";
import en from "@/messages/en.json";
import { selfHostingRelease } from "@/lib/self-hosting-release";
import { DocumentationHelpContext } from "@/components/documentation/documentation-help-context";

vi.mock("@hugeicons/react", () => ({ HugeiconsIcon: () => null }));
vi.mock("@/components/icon", () => ({ AppIcon: () => null }));
vi.mock("@/components/actor-avatars", () => ({ McpAvatar: () => null }));
vi.mock("@/components/marketing/copy-button", () => ({
  CopyButton: ({ text }: { text: string }) => createElement("button", { "data-copy": text }, "Copy"),
}));
vi.mock("@/components/ui/popover", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  Popover: ({ children }: { children: React.ReactNode }) => children,
  PopoverTrigger: ({ children }: { children: React.ReactNode }) => children,
  PopoverContent: () => null,
}));
vi.mock("@/components/ui/accordion", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  Accordion: ({ children }: { children: React.ReactNode }) => children,
  AccordionItem: ({ children }: { children: React.ReactNode }) => children,
  AccordionTrigger: ({ children }: { children: React.ReactNode }) => children,
  AccordionContent: ({ children }: { children: React.ReactNode }) => children,
}));

const copy = en.SelfHostingInstall;
let host: HTMLDivElement;
let root: Root;
const setWizard = vi.fn();

beforeEach(() => {
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  window.scrollTo = vi.fn();
  window.matchMedia = vi.fn().mockReturnValue({ matches: true });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  setWizard.mockClear();
  act(() => root.render(createElement(DocumentationHelpContext.Provider, { value: {
    open: false, setOpen: vi.fn(), setArticle: vi.fn(), setWizard,
  } }, createElement(SelfHostingInstallWizard, {
    copy,
    links: { guide: "https://example.test/install", download: "https://example.test/download", operations: "https://example.test/operations", encryption: "https://example.test/docs/workspace-encryption", localInstallation: "https://example.test/docs/install-locally", serverInstallation: "https://example.test/docs/install-a-server", mcpAccess: "https://example.test/docs/minddy-mcp#network-access" },
    guidePath: "/self-hosting",
    emailTemplates: { confirmSignup: { subject: "Confirm", body: "Confirm" }, resetPassword: { subject: "Reset", body: "Reset" } },
    repositoryUrl: "https://github.com/mangue-dev/minddy", releaseTag: selfHostingRelease.tag, siteUrl: "https://example.test",
  }))));
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

function clickCard(title: string) {
  const heading = [...host.querySelectorAll("h3")].find((item) => item.textContent === title);
  const button = heading?.closest("button");
  expect(button, title).toBeTruthy();
  act(() => button!.click());
}

function next() {
  const button = host.querySelectorAll<HTMLButtonElement>("button");
  const last = button[button.length - 1];
  expect(last.disabled, host.querySelector("h1")?.textContent ?? "stage").toBe(false);
  act(() => last.click());
}

function reach(title: string) {
  for (let index = 0; index < 20 && host.querySelector("h1")?.textContent !== title; index++) {
    // Populate the server address and administrator inputs at their real stage.
    for (const input of host.querySelectorAll<HTMLInputElement>("input")) {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      act(() => {
        set.call(input, input.type === "email" ? "ops@example.test" : "192.168.1.50");
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    }
    next();
  }
  expect(host.querySelector("h1")?.textContent).toBe(title);
}

function choose(method: "agent" | "manual", full = false) {
  reach(copy.routeTitle);
  clickCard(copy.teamTitle);
  reach(copy.encryptionReleaseTitle);
  expect(host.textContent).toContain(selfHostingRelease.tag);
  expect(host.textContent).toContain(copy.encryptionReleaseKeyNote);
  expect(host.querySelector(`a[href="https://example.test/docs/workspace-encryption"]`)).toBeTruthy();
  reach(copy.migrateTitle);
  clickCard(copy.migrateNo);
  if (full) {
    reach(copy.backendTitle);
    clickCard(copy.fullTitle);
  }
  reach(copy.methodTitle);
  clickCard(method === "agent" ? copy.methodAgentTitle : copy.methodManualTitle);
}

function copiedText() {
  return [...host.querySelectorAll("[data-copy]")].map((item) => item.getAttribute("data-copy")).join("\n");
}

describe("published self-hosting installation capabilities", () => {
  it("keeps help on the current step when navigating forward and back, without form values", () => {
    expect(setWizard).toHaveBeenLastCalledWith(expect.objectContaining({ stepId: "desktop-app", path: null }));
    choose("manual", true);
    reach(copy.installerTitle);
    expect(setWizard).toHaveBeenLastCalledWith({ stepId: "team-installer", path: "team", method: "manual", serverAccess: "private", supabaseMode: "full", migrate: false });
    expect(JSON.stringify(setWizard.mock.calls)).not.toMatch(/192\.168|ops@example/);
    const back = [...host.querySelectorAll("button")].find(button => button.textContent === copy.backLabel)!;
    act(() => back.click());
    expect(setWizard).toHaveBeenLastCalledWith(expect.objectContaining({ stepId: "team-prepare" }));
  });
  it("installs a local instance from the desktop app, without commands or a sign-up", () => {
    reach(copy.routeTitle);
    clickCard(copy.localTitle);
    reach(copy.migrateTitle);
    clickCard(copy.migrateNo);
    reach(copy.localAppTitle);
    expect(setWizard).toHaveBeenLastCalledWith(expect.objectContaining({ stepId: "local-app", path: "local", method: null }));
    for (const step of [copy.localAppStepOpen, copy.localAppStepInstall, copy.localAppStepWait, copy.localAppStepOpened]) {
      expect(host.textContent).toContain(step);
    }
    expect(host.querySelector(`a[href="https://example.test/docs/install-locally#launch"]`)).toBeTruthy();
    expect(copiedText()).toBe("");
    reach(copy.verifyLocalTitle);
    expect(host.textContent).not.toContain(copy.desktopServerAddressLabel);
    expect(copiedText()).toBe("");
    reach(copy.doneLocalTitle);
    const titles = [...host.querySelectorAll("h1")].map((heading) => heading.textContent);
    expect(titles).not.toContain(copy.methodTitle);
  });
  for (const path of ["team", "full"] as const) {
    it(`${path} manual install is one signed command with the wizard's answers`, () => {
      choose("manual", path === "full");
      reach(copy.prepareTitle);
      expect(host.textContent).not.toMatch(/pnpm|Supabase CLI|psql/);
      reach(copy.installerTitle);
      const command = copiedText();
      expect(command).not.toContain("--encryption");
      expect(command).not.toContain("MINDDY_CONTENT_ENCRYPTION_ENABLED=");
      expect(command).not.toMatch(/git clone|pnpm|self-host:install/);
      expect(command).toContain("curl -fsSL https://example.test/install.sh | sudo sh -s --");
      expect(command).toContain(`--mode ${path === "full" ? "full" : "managed"}`);
      expect(command).toContain("--app-url http://192.168.1.50");
      expect(command).toContain("--admin-email ops@example.test");
      expect(command).toContain(`sudo MINDDY_VERSION=${selfHostingRelease.tag} sh install.sh`);
      reach(copy.verifyTeamTitle);
      expect(copiedText()).toBe("sudo minddyctl doctor");
    });
    it(`${path} assistant prompt names the exact release and its encryption choice`, () => {
      choose("agent", path === "full");
      reach(copy.agentTitle);
      const prompt = copiedText();
      expect(prompt).not.toContain("MINDDY_CONTENT_ENCRYPTION_ENABLED=");
      expect(prompt).toContain(`Exact release: ${selfHostingRelease.tag}`);
      expect(prompt).not.toContain("candidate");
      expect(prompt).toContain("--encryption disabled");
      expect(prompt).toContain("MINDDY_DATA_ROOT_KEY");
      expect(prompt).toContain("https://example.test/docs/workspace-encryption");
      expect(prompt).toContain(`--mode ${path === "full" ? "full" : "managed"}`);
      expect(prompt.indexOf("verify-blob")).toBeLessThan(prompt.indexOf(`sudo MINDDY_VERSION=${selfHostingRelease.tag} sh install.sh`));
      expect(prompt).toContain("sudo minddyctl doctor");
      expect(prompt).not.toMatch(/MINDDY_[A-Z_]+_(?:VERSION|RELEASE|PREPARATION|COMMAND)\b/);
      expect(prompt).not.toContain("MINDDY_ENCRYPTION_SETUP");
    });
  }
});
