// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import messages from "@/messages/en.json";
import type { PublicReachability } from "@/lib/capabilities";
import { InstanceSetupStep } from "./instance-setup-step";

const state = vi.hoisted(() => ({
  access: "admin" as "admin" | "needsTwoFactor" | "none",
  reachability: "public" as PublicReachability,
  configured: {} as Record<string, boolean>,
  overrides: true,
  git: { optedOut: false, relay: { pinned: false, state: "pending" } },
  write: vi.fn(async (_key: string, _value: string) => {}),
}));

vi.mock("@/lib/use-is-admin", () => ({ useAdminAccess: () => state.access }));
vi.mock("@/lib/use-public-reachability", () => ({ usePublicReachability: () => state.reachability }));
vi.mock("@/lib/runtime-config-provider", () => ({ useOptionalRuntimeConfig: () => ({ capabilities: {} }) }));
vi.mock("@/lib/use-admin-capabilities", () => ({
  useAdminCapabilities: () => ({
    configured: (id: string) => state.configured[id] ?? false,
    instanceOverrides: state.overrides,
  }),
}));
vi.mock("@/components/admin/admin-ai-providers", () => ({ AdminAiProviders: () => null }));
// The relay switch itself is tested with the Git section; here, what it shows.
vi.mock("@/components/admin/admin-git-section", () => ({
  useGitChannel: () => ({ data: state.git }),
  RelaySwitch: ({ git, confirmOff }: { git: { optedOut: boolean }; confirmOff: boolean }) => (
    <button type="button" role="switch" aria-checked={!git.optedOut} data-confirm={String(confirmOff)} />
  ),
}));
vi.mock("@/components/admin/admin-guarded-write", () => ({
  useGuardedWrite: () => ({
    run: async (write: () => Promise<void>) => {
      await write();
      return true;
    },
    reauth: null,
    closeReauth: () => {},
  }),
  ReauthDialog: () => null,
}));
vi.mock("@/components/admin/admin-variables-dashboard", () => ({
  INSTANCE_VARIABLE_ERROR_KEYS: {},
  INSTANCE_VARIABLES_QUERY_KEY: ["admin", "instance-variables"],
  RestartNotice: () => <p>restart</p>,
  writeInstanceVariable: state.write,
  useInstanceVariablesQuery: () => ({
    data: [
      { key: "RESEND_API_KEY", kind: "secret", applies: "live", value: null },
      { key: "INVITATION_EMAIL_FROM", kind: "text", applies: "live", value: "team@example.test" },
      { key: "FEEDBACK_EMAIL_FROM", kind: "text", applies: "live", value: null },
      { key: "EMAIL_PROVIDER", kind: "choice", applies: "live", value: null },
      { key: "GITHUB_APP_ID", kind: "text", applies: "restart", value: null },
    ],
  }),
}));
vi.mock("@/components/admin/admin-instance-status", () => ({ useInstanceOperations: () => ({}) }));

let container: HTMLDivElement;
let root: Root;
let allReady: boolean | null;

async function render() {
  await act(async () => {
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <NextIntlClientProvider locale="en" messages={messages}>
          <TooltipProvider>
            <InstanceSetupStep navigation={(ready) => {
              allReady = ready;
              return null;
            }} />
          </TooltipProvider>
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );
  });
}

const rows = () => [...container.querySelectorAll("li")].map((row) => row.textContent ?? "");
const titles = () => [...container.querySelectorAll("li span.font-medium")].map((title) => title.textContent);
const buttons = () => [...container.querySelectorAll("li button:not([role=switch]):not([aria-label='Learn more'])")].map((button) => button.textContent);
const relay = () => container.querySelector<HTMLButtonElement>("[role=switch]");
const fieldLabels = () => [...container.querySelectorAll("label")].map((label) => label.textContent);

async function click(element: Element | null | undefined) {
  await act(async () => (element as HTMLElement).click());
}

async function type(id: string, value: string) {
  const input = container.querySelector<HTMLInputElement>(`#instance-setup-${id}`)!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  state.access = "admin";
  state.reachability = "public";
  state.configured = {};
  state.overrides = true;
  state.git = { optedOut: false, relay: { pinned: false, state: "pending" } };
  state.write.mockClear();
  allReady = null;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("InstanceSetupStep (MIN-1167)", () => {
  it("lists the AI, Git and email of an instance others reach, Git as the relay switch", async () => {
    await render();
    expect(titles()).toEqual(["AI", "Git", "Email"]);
    expect(buttons()).toEqual(["Set up", "Set up"]);
    expect(relay()?.getAttribute("aria-checked")).toBe("true");
    // The relay's explanation sits behind an info button next to its switch.
    expect(container.querySelector("li button[aria-label='Learn more']")).not.toBeNull();
    expect(rows().some((row) => row.includes("Not set up"))).toBe(false);
    expect(fieldLabels()).toEqual([]);
    expect(allReady).toBe(false);
  });

  it("leaves email out on a local instance", async () => {
    state.reachability = "local";
    await render();
    expect(titles()).toEqual(["AI", "Git"]);
  });

  it("says what already works and lets the tour continue once everything does", async () => {
    state.reachability = "local";
    state.configured = { instanceAi: true, gitlab: true };
    await render();
    expect(rows().every((row) => row.includes("Ready"))).toBe(true);
    expect(buttons()).toEqual(["Change"]);
    expect(allReady).toBe(true);
  });

  it("shows the fields of the instance's own app once the relay is off", async () => {
    state.git = { optedOut: true, relay: { pinned: false, state: "pending" } };
    await render();
    expect(relay()?.getAttribute("aria-checked")).toBe("false");
    expect(fieldLabels()).toContain("GitHub App ID");
    expect(fieldLabels()).toContain("GitLab application ID");

    await type("GITHUB_APP_ID", " 12345 ");
    await click([...container.querySelectorAll("button")].find((button) => button.textContent === "Save"));
    expect(state.write.mock.calls).toEqual([["GITHUB_APP_ID", "12345"]]);
    expect(container.textContent).toContain("restart");
  });

  it("asks before turning off a relay the instance already registered with, not a fresh one", async () => {
    await render();
    expect(relay()?.dataset.confirm).toBe("false");
    state.git = { optedOut: false, relay: { pinned: false, state: "ready" } };
    await render();
    expect(relay()?.dataset.confirm).toBe("true");
  });

  it("sets up email with Resend, writing only the fields filled in", async () => {
    await render();
    await click([...container.querySelectorAll("li")][2].querySelector("button"));
    expect(fieldLabels()).toHaveLength(3);
    expect(container.querySelector<HTMLInputElement>("#instance-setup-INVITATION_EMAIL_FROM")?.placeholder).toBe("team@example.test");
    const save = () => [...container.querySelectorAll("button")].find((button) => button.textContent === "Save");
    expect(save()?.disabled).toBe(true);

    await type("RESEND_API_KEY", "re_test");
    await click(save());
    expect(state.write.mock.calls).toEqual([["RESEND_API_KEY", "re_test"], ["EMAIL_PROVIDER", "resend"]]);
    expect(fieldLabels()).toEqual([]);
  });

  it("only says where Git and email stand when the variables cannot be overridden", async () => {
    state.overrides = false;
    await render();
    expect(buttons()).toEqual(["Set up"]);
    expect(relay()).toBeNull();
    expect(rows()[1]).toContain("Not set up");
    expect(rows()[2]).toContain("Not set up");
  });

  it("asks for two-factor authentication before anything can be changed", async () => {
    state.access = "needsTwoFactor";
    await render();
    expect(buttons()).toEqual([]);
    expect(relay()).toBeNull();
    expect(rows().every((row) => row.includes("Not set up"))).toBe(true);
    expect(container.textContent).toContain("Turn on two-factor authentication");
  });
});
