// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { AskUserQuestion } from "@/lib/ask-user";
import messages from "@/messages/en.json";
import { AskUserCard } from "./ask-user-card";

vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: null }), useAuthOptional: () => ({ user: null }) }));

const option = (label: string, recommended = false) => ({ label, description: `About ${label}`, recommended });
const theme: AskUserQuestion = {
  question: "Where is the theme saved?",
  header: "Theme",
  multiSelect: false,
  options: [option("Account", true), option("Device")],
};
const screens: AskUserQuestion = {
  question: "Which screens?",
  header: "Screens",
  multiSelect: true,
  options: [option("Home"), option("Pages"), option("Code")],
};
const open: AskUserQuestion = { question: "What is it called?", header: "", multiSelect: false, options: [] };

let host: HTMLDivElement;
let root: Root;
const onAnswer = vi.fn<(text: string) => boolean | Promise<boolean>>();
const onSkip = vi.fn<() => boolean | Promise<boolean>>();

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  onAnswer.mockReset().mockReturnValue(true);
  onSkip.mockReset().mockReturnValue(true);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const render = (...questions: AskUserQuestion[]) =>
  act(async () => root.render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <TooltipProvider>
        <AskUserCard questions={questions} onAnswer={onAnswer} onSkip={onSkip} />
      </TooltipProvider>
    </NextIntlClientProvider>,
  ));

const button = (name: string) =>
  [...host.querySelectorAll("button")].find((node) => (node.getAttribute("aria-label") ?? node.textContent) === name);
const spins = (name: string) => button(name)!.querySelector("[role=status]") !== null;
const press = (name: string) => act(async () => button(name)!.click());
const choice = (label: string) =>
  [...host.querySelectorAll("label")].find((node) => node.textContent?.startsWith(label))!.querySelector("input")!;
const choose = (label: string) => act(async () => choice(label).click());
const field = () => host.querySelector<HTMLInputElement>("input[type=text]")!;
const type = (text: string) => act(async () => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field(), text);
  field().dispatchEvent(new Event("input", { bubbles: true }));
});
const enter = (target: Element, init: KeyboardEventInit = {}) => act(async () => {
  target.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, ...init }));
});

describe("AskUserCard", () => {
  it("only selects on a click, and sends from the button", async () => {
    await render(theme);
    expect(button("Send")!.disabled).toBe(true);
    await choose("Account");
    await choose("Device");
    expect(choice("Account").checked).toBe(false);
    expect(onAnswer).not.toHaveBeenCalled();
    await press("Send");
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("Device");
    expect(button("Send")!.disabled).toBe(true);
  });

  it("replaces a single choice with the person's own words, and back", async () => {
    await render(theme);
    await choose("Account");
    await type("In a cookie");
    expect(choice("Account").checked).toBe(false);
    await choose("Device");
    expect(field().value).toBe("");
    await type("In a cookie");
    await press("Send");
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("In a cookie");
  });

  it("joins several choices and the person's own words", async () => {
    await render(screens);
    await choose("Home");
    await choose("Pages");
    await choose("Code");
    await choose("Pages");
    await type("Settings");
    await press("Send");
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("Home, Code, Settings");
  });

  it("takes a question without options as a free answer", async () => {
    await render(open);
    expect(host.querySelectorAll("label")).toHaveLength(0);
    await type("  Aurora ");
    await press("Send");
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("Aurora");
  });

  it("goes through the questions and sends every answer at once", async () => {
    await render(theme, screens);
    expect(host.textContent).toContain("1 of 2");
    expect(button("Next")!.disabled).toBe(true);
    await choose("Account");
    expect(host.textContent).toContain(theme.question);
    await press("Next");
    expect(host.textContent).toContain(screens.question);
    expect(document.activeElement).toBe(choice("Home"));
    await choose("Home");
    await press("Previous question");
    expect(choice("Account").checked).toBe(true);
    await press("Send");
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(`${theme.question} → Account\n${screens.question} → Home`);
  });

  it("returns to a question left behind before it sends", async () => {
    await render(theme, screens);
    await press("Next question");
    await choose("Home");
    await press("Next");
    expect(host.textContent).toContain(theme.question);
    await choose("Device");
    await press("Send");
    expect(onAnswer).toHaveBeenCalledOnce();
  });

  it("follows the send shortcut, but not an Enter that ends an IME composition", async () => {
    await render(theme);
    await enter(field(), { metaKey: true });
    expect(onAnswer).not.toHaveBeenCalled();
    await type("東京");
    await enter(field(), { metaKey: true, isComposing: true });
    expect(onAnswer).not.toHaveBeenCalled();
    await enter(field(), { metaKey: true });
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("東京");
  });

  it("skips once, without an answer", async () => {
    await render(theme);
    await choose("Account");
    await press("Skip");
    expect(onSkip).toHaveBeenCalledOnce();
    expect(button("Skip")!.disabled).toBe(true);
    expect(spins("Skip")).toBe(true);
    expect(spins("Send")).toBe(false);
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("spins on Send while the answer is on its way, and still once it is accepted (MIN-1347)", async () => {
    const answer = Promise.withResolvers<boolean>();
    onAnswer.mockReturnValue(answer.promise);
    await render(theme);
    await choose("Device");
    expect(spins("Send")).toBe(false);
    await press("Send");
    expect(spins("Send")).toBe(true);
    expect(button("Skip")!.disabled).toBe(true);
    // The card leaves with the question, not with the promise.
    await act(async () => answer.resolve(true));
    expect(spins("Send")).toBe(true);
    expect(button("Send")!.disabled).toBe(true);
  });

  it.each([
    ["is refused", () => Promise.resolve(false)],
    ["throws", () => Promise.reject(new Error("offline"))],
  ])("takes the same answer again when sending it %s (MIN-1347)", async (_case, send) => {
    onAnswer.mockImplementationOnce(send);
    await render(theme);
    await choose("Device");
    await press("Send");
    expect(spins("Send")).toBe(false);
    expect(choice("Device").checked).toBe(true);
    await press("Send");
    expect(onAnswer).toHaveBeenCalledTimes(2);
  });
});
