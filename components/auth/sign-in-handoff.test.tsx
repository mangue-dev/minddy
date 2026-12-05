// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { SIGN_IN_HANDOFF_CHECK_MS, beginSignInHandoff, endSignInHandoff, signInHandoffPending } from "@/lib/sign-in-handoff";
import { SignInHandoff } from "./sign-in-handoff";

let host: HTMLDivElement;
let root: Root;

async function render() {
  await act(async () => {
    root.render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <SignInHandoff />
      </NextIntlClientProvider>,
    );
  });
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  endSignInHandoff();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("SignInHandoff", () => {
  it("draws nothing on a load that follows no sign-in", async () => {
    await render();
    expect(host.querySelector("[role=status]")).toBeNull();
  });

  it("keeps the mark after a sign-in until the page shows its content", async () => {
    const pending = document.createElement("div");
    pending.setAttribute("data-pending-content", "");
    document.body.append(pending);
    beginSignInHandoff();
    await render();
    expect(host.querySelector("[role=status]")?.textContent).toBe(messages.Auth.redirecting);

    await act(async () => vi.advanceTimersByTime(SIGN_IN_HANDOFF_CHECK_MS * 5));
    expect(host.querySelector("[role=status]")).not.toBeNull();

    pending.remove();
    await act(async () => vi.advanceTimersByTime(SIGN_IN_HANDOFF_CHECK_MS * 2));
    expect(signInHandoffPending()).toBe(false);
    await act(async () => vi.advanceTimersByTime(300));
    expect(host.querySelector("[role=status]")).toBeNull();
  });
});
