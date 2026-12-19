// @vitest-environment jsdom
import { act, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import type { User } from "@supabase/supabase-js";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { AccountEmailSection } from "./account-email-section";

const h = vi.hoisted(() => ({
  productEmailEnabled: true,
  refreshUser: vi.fn(),
  updateUserMetadata: vi.fn(),
  setUser: null as null | ((user: User) => void),
  initialUser: null as null | User,
}));

vi.mock("@/lib/runtime-config-provider", () => ({
  useRuntimeConfig: () => ({ productEmailEnabled: h.productEmailEnabled }),
}));
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => {
    const [user, setUser] = useState(h.initialUser);
    h.setUser = setUser;
    return { user, refreshUser: h.refreshUser, updateUserMetadata: h.updateUserMetadata };
  },
}));
vi.mock("@/components/settings/settings-ui", () => ({
  SettingsGroup: ({ title, children }: { title: string; children: ReactNode }) => <section><h2>{title}</h2>{children}</section>,
  SettingsRow: ({ label, control }: { label: ReactNode; control: ReactNode }) => <article>{label}{control}</article>,
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

const account = (metadata: Record<string, unknown>) => ({ id: "user-1", user_metadata: metadata }) as unknown as User;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  h.productEmailEnabled = true;
  h.initialUser = account({});
  h.refreshUser.mockReset().mockResolvedValue(undefined);
  h.updateUserMetadata.mockReset().mockResolvedValue(undefined);
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const render = async () => {
  await act(async () => {
    root.render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AccountEmailSection />
      </NextIntlClientProvider>,
    );
  });
};
const checked = (category: string) =>
  container.querySelector(`#email-${category}`)?.getAttribute("aria-checked");

it("reads the account afresh, so a list turned off by an unsubscribe link shows as off", async () => {
  await render();
  expect(h.refreshUser).toHaveBeenCalledTimes(1);
  expect(checked("onboarding")).toBe("true");

  // The refreshed account carries the choice the unsubscribe link wrote.
  await act(async () => h.setUser?.(account({ email_onboarding: false })));
  expect(checked("onboarding")).toBe("false");
  expect(checked("alerts")).toBe("true");
  expect(checked("announcements")).toBe("true");
});

it("renders nothing and reads nothing when the instance sends no product email", async () => {
  h.productEmailEnabled = false;
  await render();
  expect(container.querySelector("section")).toBeNull();
  expect(h.refreshUser).not.toHaveBeenCalled();
});
