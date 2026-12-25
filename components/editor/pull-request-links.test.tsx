// @vitest-environment jsdom
//
// Links to pull requests minddy holds, in an editor and in rendered Markdown:
// they carry the state of the pull request, and the others stay as they are.
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MarkdownLink } from "@/components/markdown-link";
import { MarkdownLinkMark } from "@/components/markdown-link-mark";
import { MentionHoverProvider, type MentionHoverProps } from "@/components/mention-hover";
import { EditorPullRequestLinks } from "./pull-request-links";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));
vi.mock("@/lib/page-panel-context", () => ({ useOptionalPagePanelActions: () => ({ openPage: () => {} }) }));

const HELD = "https://github.com/acme/web/pull/12";
const UNKNOWN = "https://github.com/other/web/pull/3";

let root: Root;
let editor: Editor | null = null;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => {
    const { urls } = JSON.parse(String(init.body)) as { urls: string[] };
    return Response.json({
      prIds: urls.map((url) => (url === HELD ? "3f2a9c81-0000-4000-8000-000000000000" : null)),
      states: urls.map((url) => (url === HELD ? "merged" : null)),
    });
  }));
  root = createRoot(document.body.appendChild(document.createElement("div")));
});
afterEach(async () => {
  await act(async () => root.unmount());
  editor?.destroy();
  editor = null;
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const Card = ({ type, id, children }: MentionHoverProps) => <span data-card={`${type}:${id}`}>{children}</span>;
const render = (children: ReactNode) => act(async () => root.render(
  <QueryClientProvider client={new QueryClient()}>
    <MentionHoverProvider card={Card}>{children}</MentionHoverProvider>
  </QueryClientProvider>,
));

it("puts the state on the link's text in an editor, without changing the document", async () => {
  editor = new Editor({
    element: document.body.appendChild(document.createElement("div")),
    extensions: [StarterKit.configure({ link: false }), MarkdownLinkMark],
    content: `<p>See <a href="${HELD}">the fix</a> and <a href="${UNKNOWN}">another</a></p>`,
  });
  const before = editor.getHTML();
  await render(<EditorPullRequestLinks editor={editor} />);
  await vi.waitFor(() => {
    const marked = [...editor!.view.dom.querySelectorAll("[data-pull-request-state]")];
    expect(marked.map((node) => [node.textContent, node.getAttribute("data-pull-request-state")]))
      .toEqual([["the fix", "merged"]]);
    expect(marked[0].parentElement?.matches("a.markdown-link")).toBe(true);
  });
  expect(editor.getHTML()).toBe(before);
});

it("gives a rendered link the state and the card of its pull request", async () => {
  await render(<><MarkdownLink href={HELD}>the fix</MarkdownLink><MarkdownLink href={UNKNOWN}>another</MarkdownLink></>);
  await vi.waitFor(() => expect(document.querySelector("[data-card] a")?.textContent).toBe("the fix"));
  expect([...document.querySelectorAll("a")].map((link) => link.getAttribute("data-pull-request-state")))
    .toEqual(["merged", null]);
});
