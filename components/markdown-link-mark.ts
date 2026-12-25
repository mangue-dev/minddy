import { mergeAttributes } from "@tiptap/core";
import { Link, isAllowedUri } from "@tiptap/extension-link";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import {
  MARKDOWN_LINK_CLASS,
  markdownLinkPresentation,
  PULL_REQUEST_LINK_STATE_ATTRIBUTE,
} from "@/lib/markdown-link";
import type { PullRequestState } from "@/lib/pull-request-contract";
import { pullRequestLinkRef } from "@/lib/pull-request-link";

/** The state of the pull requests a document links to, by link. */
export type PullRequestLinkStates = ReadonlyMap<string, PullRequestState>;

interface LinkStates {
  states: PullRequestLinkStates;
  decorations: DecorationSet;
}

/** Receives the states once read (components/editor/pull-request-links.tsx). */
export const pullRequestLinkStatesKey = new PluginKey<LinkStates>("pullRequestLinkStates");

const NO_STATES: LinkStates = { states: new Map(), decorations: DecorationSet.empty };

/** Every link of the document to a pull request, on its text. */
function forEachPullRequestLink(
  doc: ProseMirrorNode,
  visit: (href: string, from: number, to: number) => void,
) {
  doc.descendants((node, pos) => {
    if (!node.isText) return;
    const href: unknown = node.marks.find((mark) => mark.type.name === "link")?.attrs.href;
    if (typeof href === "string" && pullRequestLinkRef(href)) visit(href, pos, pos + node.nodeSize);
  });
}

/** The distinct links to pull requests a document holds. */
export function pullRequestLinks(doc: ProseMirrorNode): string[] {
  const hrefs = new Set<string>();
  forEachPullRequestLink(doc, (href) => hrefs.add(href));
  return [...hrefs];
}

function decorate(doc: ProseMirrorNode, states: PullRequestLinkStates): DecorationSet {
  if (states.size === 0) return DecorationSet.empty;
  const decorations: Decoration[] = [];
  forEachPullRequestLink(doc, (href, from, to) => {
    const state = states.get(href);
    if (state) decorations.push(Decoration.inline(from, to, { [PULL_REQUEST_LINK_STATE_ATTRIBUTE]: state }));
  });
  return DecorationSet.create(doc, decorations);
}

/** Select a regular Markdown link on a plain click so its action menu can open. */
export function handleMarkdownLinkClick(
  view: EditorView,
  pos: number,
  event: MouseEvent,
): boolean {
  if (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return false;
  }

  const target = event.target as Element | null;
  const link = target?.closest?.(`a.${MARKDOWN_LINK_CLASS}`);
  if (!link || !view.dom.contains(link)) return false;

  event.preventDefault();
  // The text can sit in a decoration's element rather than in the link itself.
  const textNode = document.createTreeWalker(link, NodeFilter.SHOW_TEXT).nextNode();
  const clickPos = textNode ? view.posAtDOM(textNode, 1) : pos;
  const resolvedPos = Math.max(
    0,
    Math.min(clickPos, view.state.doc.content.size),
  );
  view.dispatch(
    view.state.tr.setSelection(
      TextSelection.create(view.state.doc, resolvedPos),
    ),
  );
  view.focus();
  return true;
}

/** TipTap's regular link mark with the shared Markdown-link presentation. */
export const MarkdownLinkMark = Link.extend({
  renderHTML({ HTMLAttributes }) {
    const allowed = this.options.isAllowedUri(HTMLAttributes.href, {
      defaultValidate: (href) => !!isAllowedUri(href, this.options.protocols),
      protocols: this.options.protocols,
      defaultProtocol: this.options.defaultProtocol,
    });
    const attributes = allowed ? HTMLAttributes : { ...HTMLAttributes, href: "" };

    return [
      "a",
      mergeAttributes(
        this.options.HTMLAttributes,
        attributes,
        markdownLinkPresentation(allowed ? HTMLAttributes.href : undefined),
      ),
      0,
    ];
  },
  // The icon of a pull request's state is a decoration: what the document
  // holds stays the link alone.
  addProseMirrorPlugins() {
    return [
      ...(this.parent?.() ?? []),
      new Plugin<LinkStates>({
        key: pullRequestLinkStatesKey,
        state: {
          init: () => NO_STATES,
          apply(tr, value) {
            const next = tr.getMeta(pullRequestLinkStatesKey) as PullRequestLinkStates | undefined;
            if (!next && (!tr.docChanged || value.states.size === 0)) return value;
            const states = next ?? value.states;
            return { states, decorations: decorate(tr.doc, states) };
          },
        },
        props: {
          decorations: (state) => pullRequestLinkStatesKey.getState(state)?.decorations,
        },
      }),
    ];
  },
}).configure({ openOnClick: false });
