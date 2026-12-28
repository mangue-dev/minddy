// WHO is cited in a page, and in which block (MIN-278).
//
// The mention node is mounted in the page editor from MIN-273, and write
// “@Clément can you decide that” didn’t warn anyone — while the same
// sentence in a ticket comment, yes. This module is the PURE half of the
// catch-up: the document goes in, the quotes come out. Nothing from the base, nothing
// not tiptap — therefore testable as-is (lib/pages-mentions.test.ts).
//
// ─── Why do we reread the TEXT, and not the nodes ────────────────────────────
//
// Because it is the contract for minddy mentions: what is stored is
// text, “@Name”, and the pill is re-deduced upon rereading (cf.
// components/mention-node.ts and the architecture of mentions). A TYPED mention
// by hand, without going through the selector, is therefore not a node — and it
// counts just as much. We flatten the block into text (a mention node makes its
// “@label”, like `renderText`), then we pass the common scanner
// (lib/mention-scan.ts). A single rule of what IS a mention, shared
// with the input field: this is what guarantees that the pill displayed and the
// accused person designates the same account.
//
// ─── Why by BLOCK ───────────────────────────────────────────────────────────
//
// So that the click on the notification falls on the paragraph, and not at the top
// of a three-screen document. The anchor already exists (`blockLink`,
// components/pages/block-actions.ts), and the page follows it when opened.

import { contentMentionScanner } from "@/lib/mention-scan";
import { isMentionLinkType, mentionMarkdown } from "@/lib/mention-link";
import type { Member } from "@/lib/types";

/** The attribute which carries the stable ID of a block — the same string as
 `BLOCK_ID_ATTRIBUTE` (components/pages/blocks/types.ts), copied here rather than imported: this module must remain mountable outside the browser, and the block register pulls tiptap. The test checks it against the source. */
export const PAGE_BLOCK_ID_ATTRIBUTE = "blockId";

interface DocNode {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown> | null;
  content?: DocNode[] | null;
}

/** The text of a node and its descendants, including mentions. */
function textOf(node: DocNode): string {
  if (node.type === "text") return node.text ?? "";
  // A mention node is ATOMIC: it has no text child, its label
  // lives in its attributes. Without this branch, a mention placed in the selector
  // — the most common case — would be invisible to the scanner.
  if (node.type === "mention") {
    const label = node.attrs?.mentionLabel;
    const type = node.attrs?.mentionType;
    const id = node.attrs?.mentionId;
    // A typed mention keeps its reference (MIN-734), so backlinks and
    // notifications read its target rather than its label.
    if (!node.attrs?.legacy && isMentionLinkType(type) && typeof id === "string" && id) {
      return mentionMarkdown(type, id, typeof label === "string" ? label : "");
    }
    return typeof label === "string" && label ? `@${label}` : "";
  }
  if (!Array.isArray(node.content)) return "";
  // A space between the children: two stuck blocks should not make one
  // name that has never been written (“@Jean” + “Marc” ≠ “@Jean Marc”).
  return node.content.map(textOf).join(" ");
}

/** A first level block, flattened: its id (when it has one) and its text. */
export interface PageBlockText {
  blockId: string | null;
  text: string;
}

/**
 * The top level blocks of a page document, flattened.
 *
 * Top level only: this is where the block id lives (the anchor, handle,
 * block merge from MIN-271 all hook into it). A mention written in
 * a bullet therefore goes back to the id of the list, which is the right granularity —
 * this is the block that the block link knows to target.
 */
export function pageBlockTexts(doc: unknown): PageBlockText[] {
  const blocks = (doc as DocNode | null)?.content;
  if (!Array.isArray(blocks)) return [];
  return blocks.map((block) => {
    const id = block.attrs?.[PAGE_BLOCK_ID_ATTRIBUTE];
    return {
      blockId: typeof id === "string" && id ? id : null,
      text: textOf(block),
    };
  });
}

/** A quote to warn: who, and where. */
export interface PageMention {
  userId: string;
  /** The block where the quote was found, `null` when it has no id. */
  blockId: string | null;
}

/** The accounts cited in a document, with the FIRST block that cites them. */
function mentionsIn(doc: unknown, members: Member[]): Map<string, string | null> {
  const scan = contentMentionScanner({ members });
  const found = new Map<string, string | null>();
  // A typed mention node names its account (MIN-734); only members count.
  const allowed = new Set(members.map((member) => member.user_id));
  const blocks = (doc as DocNode | null)?.content;
  const typed = (node: DocNode | undefined, blockId: string | null) => {
    if (!node) return;
    const attrs = node.attrs as Record<string, unknown> | undefined;
    if ((node as { type?: string }).type === "mention" && attrs?.mentionType === "member" &&
        typeof attrs.mentionId === "string" && allowed.has(attrs.mentionId) &&
        !found.has(attrs.mentionId)) {
      found.set(attrs.mentionId, blockId);
    }
    for (const child of (node as { content?: DocNode[] }).content ?? []) typed(child, blockId);
  };
  if (Array.isArray(blocks)) {
    for (const block of blocks) {
      const id = block.attrs?.[PAGE_BLOCK_ID_ATTRIBUTE];
      typed(block, typeof id === "string" && id ? id : null);
    }
  }
  for (const block of pageBlockTexts(doc)) {
    if (!block.text.includes("@")) continue;
    for (const segment of scan(block.text)) {
      if (segment.mention?.type !== "member") continue;
      const userId = segment.mention.member.user_id;
      // The FIRST block wins: quoting the same person twice must not
      // make the destination depend on the randomness of the iteration order.
      if (!found.has(userId)) found.set(userId, block.blockId);
    }
  }
  return found;
}

/**
 * Which has just been cited in a page, and therefore deserves to be warned.
 *
 * Three rules, the same as for a ticket description
 * (lib/server/description-mentions.ts) — that's the point: a mention
 * has the same behavior everywhere.
 *
 * 1. ACCESS. `members` is the list of people who HAVE access to the project; a name
 * that is not there does not notify anyone.
 * 2. NEVER YOURSELF. Quoting yourself on your own page is not an appeal.
 * 3. NEWS ONLY. We compare to the PREVIOUS document and we do not
 * warn those arriving. Without this, the editor recording a second
 * after the last keystroke, correcting a comma ten lines down
 * would re-save the entire page — and this is the rule that holds all the flow:
 * a burst of autosaves only notifies the save where the name appears.
 *
 * `previousDoc` absent = creation: everything mentioned is new.
 */
export function newPageMentions(params: {
  members: Member[];
  doc: unknown;
  previousDoc?: unknown;
  actorId: string | null;
}): PageMention[] {
  const before = params.previousDoc
    ? mentionsIn(params.previousDoc, params.members)
    : new Map<string, string | null>();

  const out: PageMention[] = [];
  for (const [userId, blockId] of mentionsIn(params.doc, params.members)) {
    if (userId === params.actorId) continue;
    if (before.has(userId)) continue;
    out.push({ userId, blockId });
  }
  return out;
}

/** What an old mention node stored of its target, besides its reference. */
const STORED_FIGURE = ["seed", "color", "icon", "status"] as const;

/**
 * A page document, or collaboration steps, without what the typed mentions
 * stored of their targets (MIN-1379): the label an old one kept, and its
 * figure. A share guest's app never shows either, but both would travel, and
 * name a page the link excludes.
 *
 * Only attributes change. A mention is one atom of the document, so every
 * position a step refers to stays valid on both sides, and the text is never
 * touched, even where it reads like a mention. A pill rebuilt from `@Label`
 * text (`legacy`) is that text: it stays, like the words around it.
 */
export function withoutStoredMentionTargets<T>(value: T): T {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((item) => withoutStoredMentionTargets(item)) as T;
  const out = Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, withoutStoredMentionTargets(item)]),
  );
  // The step that sets one attribute of a node, without the node itself.
  if (out.stepType === "attr" && out.attr === "mentionLabel" && out.value) out.value = "";
  const attrs = out.attrs as Record<string, unknown> | null | undefined;
  if (out.type === "mention" && attrs && !attrs.legacy && isMentionLinkType(attrs.mentionType)) {
    if (attrs.mentionLabel) attrs.mentionLabel = "";
    for (const name of STORED_FIGURE) if (attrs[name]) attrs[name] = null;
  }
  return out as T;
}

/**
 * Whether steps would turn a typed mention into one whose label is served as
 * text: `legacy`, or a type that is no link. An attribute step keeps the
 * label the document stored, which its author may never have received, so a
 * share guest may not send one (MIN-1379). The editor never does: it replaces
 * a mention whole.
 */
export function stepsExposeStoredMention(steps: readonly unknown[]): boolean {
  return steps.some((step) => {
    const { stepType, attr } = (step ?? {}) as { stepType?: unknown; attr?: unknown };
    return stepType === "attr" && (attr === "legacy" || attr === "mentionType");
  });
}
