// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import { MentionLinksProvider, type MentionLinks } from "@/components/mention-links";
import type { MentionOption } from "@/components/mention-suggest";
import type { DatabaseValue } from "@/lib/page-databases";

vi.mock("@/lib/use-mobile-layout", () => ({ useMobileLayout: () => false }));
// Labels come from the surface's sources here: nothing asks the server.
vi.mock("@/lib/mention-resolution", () => ({
  useResolvedMentionLabel: () => undefined,
  useResolvedMentionDetails: () => undefined,
  rememberShownMention: () => {},
  knownMentionLabel: () => undefined,
  shownMentionLabel: () => undefined,
}));

// Counted, not replaced: a cell that renders again renders its text again.
const cellTextRenders = vi.hoisted(() => vi.fn());
vi.mock("./database-cell-text", async (importOriginal) => {
  const original = await importOriginal<typeof import("./database-cell-text")>();
  return {
    ...original,
    DatabaseCellText: (props: Parameters<typeof original.DatabaseCellText>[0]) => {
      cellTextRenders();
      return original.DatabaseCellText(props);
    },
  };
});

const { DatabaseCellEditor } = await import("./database-cell-editor");
const { DatabaseMentions } = await import("./database-mentions-context");

const PAGE = "11111111-1111-4111-8111-111111111111";
const ISSUE = "22222222-2222-4222-8222-222222222222";
const pageLink = `[@](mention:page/${PAGE})`;

const options: MentionOption[] = [
  { type: "page", id: PAGE, label: "Roadmap" },
  { type: "issue", id: ISSUE, label: "MIN-42" },
];
const labels: Record<string, string> = { [PAGE]: "Roadmap", [ISSUE]: "MIN-42" };
const links: MentionLinks = {
  href: (type, id) => `/${type}/${id}`,
  issueStatus: () => null,
  navigate: () => {},
  label: (_type, id) => labels[id] ?? null,
};

let root: Root;
let host: HTMLDivElement;
let save: ReturnType<typeof vi.fn<(value: DatabaseValue, expected: DatabaseValue, typed: string) => unknown>>;
let onQuery: ReturnType<typeof vi.fn<() => void>>;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  save = vi.fn();
  onQuery = vi.fn();
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

/** What the page gives its cells: one object, whatever happens to its links. */
const sources = {
  items: () => options,
  onQuery: () => onQuery(),
  label: links.label,
};

async function render(value: DatabaseValue, numeric = false) {
  await act(async () => {
    root.render(
      <NextIntlClientProvider locale="en" messages={en}>
        <TooltipProvider>
          <MentionLinksProvider value={links}>
            <DatabaseMentions.Provider value={sources}>
              <DatabaseCellEditor
                value={value}
                numeric={numeric}
                label="Edit Notes"
                className="cell"
                empty=""
                save={save}
              />
            </DatabaseMentions.Provider>
          </MentionLinksProvider>
        </TooltipProvider>
      </NextIntlClientProvider>,
    );
  });
}

function field(): HTMLTextAreaElement {
  const textarea = document.querySelector<HTMLTextAreaElement>("textarea[data-database-cell-editor]");
  if (!textarea) throw new Error("no cell editor");
  return textarea;
}

async function type(text: string) {
  const textarea = field();
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
  await act(async () => {
    setter?.call(textarea, text);
    textarea.setSelectionRange(text.length, text.length);
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

/** Lazy chunks (the "@" list, the pills) load in their own time. */
async function until(check: () => unknown) {
  await vi.waitFor(async () => {
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    if (!check()) throw new Error("not yet");
  }, { timeout: 5000 });
}

async function press(key: string) {
  await act(async () => {
    field().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });
}

async function open() {
  await act(async () => {
    host.querySelector<HTMLButtonElement>("button[aria-label='Edit Notes']")?.click();
  });
}

it("inserts the target picked after “@” and saves it as a mention link", async () => {
  await render(null);
  await open();
  await type("Read @Road");
  expect(onQuery).toHaveBeenCalledOnce();
  await until(() => document.querySelector('[role="option"]'));
  const listed = [...document.querySelectorAll('[role="option"]')].map((option) => option.textContent);
  expect(listed).toEqual(["Roadmap"]);

  await press("Enter");
  expect(field().value).toBe("Read @Roadmap ");
  await press("Enter");
  expect(save).toHaveBeenCalledWith(`Read ${pageLink} `, null, "Read @Roadmap ");
});

it("opens a stored mention by its label and keeps it when the text changes", async () => {
  await render(`See ${pageLink}`);
  await open();
  expect(field().value).toBe("See @Roadmap");
  await type("See @Roadmap today");
  // Nothing matches “@Roadmap today”: no menu, and Escape leaves the
  // editor without saving.
  expect(document.querySelector('[role="option"]')).toBeNull();
  await press("Escape");
  expect(document.querySelector("textarea[data-database-cell-editor]")).toBeNull();
  expect(save).not.toHaveBeenCalled();

  await open();
  await type("Now @Roadmap, later");
  await press("Enter");
  expect(save).toHaveBeenCalledWith(`Now ${pageLink}, later`, `See ${pageLink}`, "Now @Roadmap, later");
});

it("shows a stored mention as a pill that is not inside the cell's button", async () => {
  await render(`See ${pageLink}`);
  await until(() => host.querySelector(`a[href="/page/${PAGE}"]`));
  const pill = host.querySelector(`a[href="/page/${PAGE}"]`);
  expect(pill?.textContent).toContain("Roadmap");
  expect(pill?.closest("button")).toBeNull();
  expect(host.querySelector("button[aria-label='Edit Notes']")).not.toBeNull();
});

it("offers no menu in a number cell", async () => {
  await render(null, true);
  await open();
  await type("@1");
  expect(document.querySelector('[role="option"]')).toBeNull();
  expect(onQuery).not.toHaveBeenCalled();
});

it("does not render again when the page's mention links change", async () => {
  const cell = <DatabaseCellEditor value={`See ${pageLink}`} numeric={false} label="Edit Notes" className="cell" empty="" save={save} />;
  const page = (value: MentionLinks) => (
    <NextIntlClientProvider locale="en" messages={en}>
      <TooltipProvider>
        <MentionLinksProvider value={value}>
          <DatabaseMentions.Provider value={sources}>{cell}</DatabaseMentions.Provider>
        </MentionLinksProvider>
      </TooltipProvider>
    </NextIntlClientProvider>
  );
  await act(async () => root.render(page(links)));
  cellTextRenders.mockClear();
  // An issue edited elsewhere: the page rebuilds its links.
  await act(async () => root.render(page({ ...links })));
  expect(cellTextRenders).not.toHaveBeenCalled();
});
