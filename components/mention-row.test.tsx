// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { MentionHoverProvider } from "@/components/mention-hover";
import { MentionLinksProvider, type MentionLinks } from "@/components/mention-links";
import { TooltipProvider } from "@/components/ui/tooltip";
import { mentionsSettled, primeMentionLabel, resetMentionResolution } from "@/lib/mention-resolution";
import { MentionRow } from "./mention-row";

const ID = "9f1c2a3b-0000-4000-8000-000000000001";
let root: Root;
let host: HTMLElement;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  resetMentionResolution();
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const show = (type: "issue" | "pull_request" | "page", links: Partial<MentionLinks> = {}) => act(async () => root.render(
  <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
    <MentionLinksProvider value={{ href: () => null, issueStatus: () => null, navigate: () => {}, ...links }}>
      <MentionRow type={type} id={ID} />
    </MentionLinksProvider>
  </NextIntlClientProvider>,
));

it("shows an issue's title before its identifier, and opens it in the app", async () => {
  const navigate = vi.fn();
  await show("issue", {
    label: () => "MIN-42", issueTitle: () => "Fix the login", issueStatus: () => "todo",
    href: () => "/projects/min?issue=MIN-42", navigate,
  });
  const link = host.querySelector("a")!;
  expect(link.textContent).toBe("Fix the login");
  expect(host.textContent).toBe("Fix the loginMIN-42");
  await act(async () => link.click());
  expect(navigate).toHaveBeenCalledWith("issue", ID);
});

it.each([["#12", "#12 Fix login"], ["!12", "!12 Fix login"]])("splits a pull request's label: %s", async (reference, label) => {
  // A primed pull request still asks the server for its state: unanswered, that request would replace the label.
  const fetch = vi.fn(async () => Response.json({ mentions: [{ type: "pull_request", id: ID, label, prState: "open" }] }));
  vi.stubGlobal("fetch", fetch);
  primeMentionLabel("pull_request", ID, label);
  await show("pull_request");
  expect(host.textContent).toBe(`Fix login${reference}`);
  await act(mentionsSettled);
  expect(fetch).toHaveBeenCalledOnce();
  expect(host.textContent).toBe(`Fix login${reference}`);
});

it("names nothing the reader cannot see", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ mentions: [{ type: "page", id: ID, label: null }] })));
  await show("page");
  await vi.waitFor(async () => {
    await act(async () => {});
    expect(host.textContent).toBe(messages.Common.mentionUnavailable);
  });
  expect(host.querySelector("a")).toBeNull();
});

it("leaves the whole title to the hover card where there is one", async () => {
  const links = { href: () => null, issueStatus: () => null, navigate: () => {}, label: () => "MIN-42", issueTitle: () => "Fix the login" };
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
      <TooltipProvider>
        <MentionHoverProvider card={({ children }) => <div data-hover-card>{children}</div>}>
          <MentionLinksProvider value={links}><MentionRow type="issue" id={ID} /></MentionLinksProvider>
        </MentionHoverProvider>
      </TooltipProvider>
    </NextIntlClientProvider>,
  ));
  expect(host.querySelector("[data-hover-card]")?.textContent).toBe("Fix the login");
  expect(host.querySelector("[data-slot=tooltip-trigger]")).toBeNull();
});
