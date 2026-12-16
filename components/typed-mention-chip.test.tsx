// @vitest-environment jsdom
//
// A typed mention renders what the reader may see (MIN-734, MIN-872): the
// target's current label, or a neutral pill — never a label stored with it.
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Markdown } from "@/components/markdown";
import { MentionLinksProvider, type MentionLinks } from "@/components/mention-links";
import { primeMentionLabel, resetMentionResolution } from "@/lib/mention-resolution";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key, useLocale: () => "en" }));
vi.mock("@/lib/pr-endpoint-context", () => ({ usePrEndpoint: () => null }));
vi.mock("@/components/mention-chip", () => ({
  NUMO_MENTION_ID: "__numo__",
  MentionChip: ({ type, label, title, hoverCard, icon, database, prState }: {
    type: string; label: string; title?: string | null; hoverCard?: unknown; icon?: string | null; database?: boolean;
    prState?: string | null;
  }) => createElement("span", {
    "data-title": title ?? undefined,
    "data-pr-state": prState ?? undefined,
    "data-chip": type,
    "data-hover-card": hoverCard ? JSON.stringify(hoverCard) : undefined,
    "data-icon": icon ?? undefined,
    "data-database": database ? "" : undefined,
  }, label),
}));

const ISSUE = "9f1c2a3b-0000-4000-8000-000000000001";
const PAGE = "9f1c2a3b-0000-4000-8000-000000000002";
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
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const links = (labels: Record<string, string>): MentionLinks => ({
  href: () => null,
  issueStatus: () => null,
  navigate: () => {},
  label: (type, id) => labels[`${type}:${id}`] ?? null,
});

async function render(markdown: string, value: MentionLinks | null) {
  await act(async () => {
    root.render(createElement(MentionLinksProvider, { value, children: createElement(Markdown, { children: markdown }) }));
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
}

it("shows the current label from the sources on screen", async () => {
  await render(`Fix [@MIN-1](mention:issue/${ISSUE})`, links({ [`issue:${ISSUE}`]: "MIN-42" }));
  expect(host.querySelector("[data-chip=issue]")?.textContent).toBe("MIN-42");
  expect(host.textContent).not.toContain("MIN-1");
});

it("gives an issue pill the title the sources hold, after its identifier", async () => {
  await render(`Fix [@MIN-1](mention:issue/${ISSUE})`, {
    ...links({ [`issue:${ISSUE}`]: "MIN-42" }),
    issueTitle: (id) => (id === ISSUE ? "Fix the login redirect" : null),
  });
  const chip = host.querySelector<HTMLElement>("[data-chip=issue]");
  expect(chip?.textContent).toBe("MIN-42");
  expect(chip?.dataset.title).toBe("Fix the login redirect");
});

it("offers the hover card of a target the reader sees, read in the surface's project (MIN-879)", async () => {
  const project = "11111111-1111-4111-8111-111111111111";
  await render(`Fix [@](mention:issue/${ISSUE})`, { ...links({ [`issue:${ISSUE}`]: "MIN-42" }), projectId: project });
  expect(host.querySelector("[data-chip=issue]")?.getAttribute("data-hover-card")).toBe(JSON.stringify({ project }));
});

it("shows a page's emoji, or the database glyph, as the server resolves it (MIN-879)", async () => {
  const database = "9f1c2a3b-0000-4000-8000-000000000003";
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ mentions: [
    { type: "page", id: PAGE, label: "Spec", icon: "📘", database: false },
    { type: "page", id: database, label: "Releases", icon: null, database: true },
  ] }))));
  // Named by the surface's sources, the pills still ask for their figure.
  await render(`[@](mention:page/${PAGE}) [@](mention:page/${database})`,
    links({ [`page:${PAGE}`]: "Spec", [`page:${database}`]: "Releases" }));
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
  const [page, table] = host.querySelectorAll("[data-chip=page]");
  expect(page.getAttribute("data-icon")).toBe("📘");
  expect(page.hasAttribute("data-database")).toBe(false);
  expect(table.hasAttribute("data-database")).toBe(true);
});

it("shows a neutral pill when the server says the reader may not see the target", async () => {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({
    mentions: [{ type: "page", id: PAGE, label: null }],
  })));
  vi.stubGlobal("fetch", fetchMock);
  await render(`See [@Secret roadmap](mention:page/${PAGE})`, links({}));
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
  expect(fetchMock).toHaveBeenCalledOnce();
  expect(host.querySelector("[data-chip=unavailable]")?.textContent).toBe("mentionUnavailable");
  // Nor a hover card: there is nothing more to say about it.
  expect(host.querySelector("[data-chip=unavailable]")?.hasAttribute("data-hover-card")).toBe(false);
  expect(host.textContent).not.toContain("Secret roadmap");
});

it("shows a mention just picked from the menu at once, without asking the server", async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  const member = "5ad9b962-93e7-4a7c-a44b-f4925484ba93";
  primeMentionLabel("member", member, "Jean Dupont");
  await render(`Ask [@Jean Dupont](mention:member/${member})`, links({}));
  expect(host.querySelector("[data-chip=member]")?.textContent).toBe("Jean Dupont");
  expect(fetchMock).not.toHaveBeenCalled();
});

it("colors a pull request pill by the state the server resolves, even when the sources name it (MIN-906)", async () => {
  const pr = "9f1c2a3b-0000-4000-8000-000000000004";
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ mentions: [
    { type: "pull_request", id: pr, label: "#12 Fix login", prState: "merged" },
  ] }))));
  await render(`[@](mention:pull_request/${pr})`, links({ [`pull_request:${pr}`]: "#12 Fix login" }));
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
  expect(host.querySelector("[data-chip=pull_request]")?.getAttribute("data-pr-state")).toBe("merged");
});

it("shows a pull request just picked at once, and still asks the server for its state (MIN-906)", async () => {
  const pr = "9f1c2a3b-0000-4000-8000-000000000005";
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({ mentions: [
    { type: "pull_request", id: pr, label: "#13", prState: "open" },
  ] })));
  vi.stubGlobal("fetch", fetchMock);
  primeMentionLabel("pull_request", pr, "#13");
  await render(`[@#13](mention:pull_request/${pr})`, links({}));
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
  expect(fetchMock).toHaveBeenCalledOnce();
  const pill = host.querySelector("[data-chip=pull_request]");
  expect(pill?.textContent).toBe("#13");
  expect(pill?.getAttribute("data-pr-state")).toBe("open");
});

it("names an attachment from its own surface, and never from another one (MIN-742)", async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  const mine = "9f1c2a3b-0000-4000-8000-000000000003";
  const elsewhere = "9f1c2a3b-0000-4000-8000-000000000004";
  await render(
    `See [@spec.pdf](mention:resource/${mine}) and [@budget.xlsx](mention:resource/${elsewhere})`,
    links({ [`resource:${mine}`]: "Spec v2.pdf" }),
  );
  const chips = [...host.querySelectorAll("[data-chip]")].map((chip) => [chip.getAttribute("data-chip"), chip.textContent]);
  expect(chips).toEqual([["resource", "Spec v2.pdf"], ["unavailable", "mentionUnavailable"]]);
  // Another surface's attachment is not resolved through the server either.
  expect(fetchMock).not.toHaveBeenCalled();
  expect(host.textContent).not.toContain("budget");
});

it("passes a render's own links to its pills", async () => {
  const id = "9f1c2a3b-0000-4000-8000-000000000005";
  await act(async () => {
    root.render(createElement(Markdown, {
      mentionLinks: links({ [`resource:${id}`]: "notes.md" }),
      children: `Read [@notes](mention:resource/${id})`,
    }));
  });
  expect(host.querySelector("[data-chip=resource]")?.textContent).toBe("notes.md");
});

it("renders label-less mentions of the MIN-872 types without leaking anything", async () => {
  const pr = "9f1c2a3b-0000-4000-8000-000000000003";
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({
    mentions: [{ type: "pull_request", id: pr, label: null }],
  })));
  vi.stubGlobal("fetch", fetchMock);
  await render(
    `On [@](mention:date/2031-05-06?time=09:30), open [@](mention:scratchpad/notebook) and [@](mention:pull_request/${pr}).`,
    links({}),
  );
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
  // A date never asks the server, and the notebook is a feature anyone sees.
  expect(host.querySelector("[data-chip=date]")?.textContent).toBe("May 6, 2031 09:30 AM");
  expect(host.querySelector("[data-chip=scratchpad]")?.textContent).toBe("mentionScratchpad");
  expect(host.querySelector("[data-chip=unavailable]")?.textContent).toBe("mentionUnavailable");
  const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  expect(JSON.parse(String(init.body))).toEqual({ refs: [{ type: "pull_request", id: pr }] });
});
