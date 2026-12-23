"use client";

import { memo, useMemo, useRef, type ComponentPropsWithoutRef, type ElementType, type JSX, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import ReactMarkdown, { defaultUrlTransform, type ExtraProps, type Options } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import { cn } from "@/lib/utils";
import { ReadOnlyCodeBlock } from "@/components/assistant/shared-code-renderer";
import { MarkdownImage, MarkdownImageGallery } from "@/components/markdown-image";
import { MarkdownVideo } from "@/components/markdown-video";
import { isVideoLink } from "@/lib/video-link";
import { SafeMarkdownImg } from "@/components/safe-markdown-image";
import { isAutoloadImageSrc, isStoredImageSrc } from "@/lib/markdown-image-source";
import { MarkdownLink, PlainMarkdownLink } from "@/components/markdown-link";
import { extractCodeBlock } from "@/lib/markdown-code";
import { MentionChip, NUMO_MENTION_ID } from "@/components/mention-chip";
import { SkillChip } from "@/components/assistant/skill-chip";
import { MentionLinksProvider, mentionStatus, useMentionLinks, type MentionLinks } from "@/components/mention-links";
import {
  memberLabel,
  mentionScanner,
  type MentionScan,
} from "@/lib/mention-scan";
import { parseColumnWidths } from "@/lib/table-column-widths";
import { forgeImageSrc } from "@/lib/forge-image-assets";
import { usePrEndpoint } from "@/lib/pr-endpoint-context";
import type { RepositorySkillSummary } from "@/lib/repository-skills";
import type { AssistantMention } from "@/lib/assistant-types";
import { createAssistantMentionTokenSplitter } from "@/lib/agent-mentions";
import type { Member } from "@/lib/types";
import { parseMentionHref } from "@/lib/mention-link";
import { TypedMentionChip, MENTION_REF_ATTR } from "@/components/typed-mention-chip";

/* Minimal hast node shape — enough to walk text nodes and inject mention spans. */
type HastNode = {
  type: string;
  value?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

type MdastNode = { type: string; value?: string; children?: MdastNode[]; data?: Record<string, unknown> };

/** Remark plugin: `<br>` is a line break. A table cell has no other way to
    write one (components/pages/blocks/table.ts), and raw HTML is otherwise
    dropped here. */
function remarkBrTags() {
  const visit = (node: MdastNode) => {
    node.children?.forEach((child, index, children) => {
      if (child.type === "html" && /^<br\s*\/?>$/i.test(child.value?.trim() ?? "")) {
        children[index] = { type: "break" };
      } else {
        visit(child);
      }
    });
  };
  return visit;
}

/** Remark plugin: the comment above a table that gives its columns their width
    (lib/table-column-widths.ts). Raw HTML is dropped here, so the widths go on
    the table itself, as numbers only. */
function remarkColumnWidths() {
  const visit = (node: MdastNode) => {
    node.children?.forEach((child, index, children) => {
      const comment = child.type === "table" && children[index - 1]?.type === "html"
        ? /^<!--([\s\S]*)-->$/.exec(children[index - 1].value?.trim() ?? "")
        : null;
      const widths = comment && parseColumnWidths(comment[1]);
      if (widths) child.data = { hProperties: { [COLUMN_WIDTHS]: widths.map((width) => width ?? "auto").join(",") } };
      visit(child);
    });
  };
  return visit;
}

const COLUMN_WIDTHS = "dataColumnWidths";

/** The columns of a table that was given widths. All of them sized, the table
    is as wide as their sum; otherwise the others share what is left. */
function sizedColumns(node: HastNode | undefined): { columns: ReactNode; fixed: boolean } | null {
  const value = node?.properties?.[COLUMN_WIDTHS];
  const widths = typeof value === "string" ? parseColumnWidths(`column widths: ${value}`) : null;
  if (!widths) return null;
  const header = node?.children?.find((child) => child.tagName === "thead")
    ?.children?.find((child) => child.tagName === "tr")
    ?.children?.filter((child) => child.tagName === "th").length ?? 0;
  const columns = Array.from({ length: header }, (_, index) => widths[index] ?? null);
  return {
    columns: (
      <colgroup>
        {columns.map((width, index) => <col key={index} style={width === null ? undefined : { width }} />)}
      </colgroup>
    ),
    fixed: columns.every((width) => width !== null),
  };
}

/** Rehype plugin: turn "@Display Name" / "@numo" / "@MIN-42" tokens into
    <span data-mention-*> so the renderer can swap in a MentionChip. Runs on the
    HTML AST, so surrounding markdown formatting is preserved. The rule of this
    which IS a mention comes from lib/mention-scan — the same one that applies the field
    while we write. */
function rehypeMentions(scan: MentionScan) {
  const split = (value: string): HastNode[] =>
    scan(value).map((seg) => {
      if (seg.mention === undefined) return { type: "text", value: seg.text };
      const mention = seg.mention;
      const properties = (() => {
        switch (mention.type) {
          case "member":
            return {
              "data-mention-type": "member",
              "data-mention-id": mention.member.user_id,
              "data-mention-label": memberLabel(mention.member),
              "data-mention-seed": mention.member.avatar_seed,
            };
          case "forge":
            return {
              "data-mention-type": "forge",
              "data-mention-id": mention.login,
              "data-mention-label": mention.login,
              "data-mention-avatar": mention.avatarUrl,
            };
          case "issue":
            return {
              "data-mention-type": "issue",
              "data-mention-id": mention.issue.id,
              "data-mention-label": mention.issue.identifier,
              "data-mention-status": mention.issue.status,
            };
          case "objective":
            return {
              "data-mention-type": "objective",
              "data-mention-id": mention.objective.id,
              "data-mention-label": mention.objective.name,
              "data-mention-color": mention.objective.color,
            };
          case "project":
            return {
              "data-mention-type": "project",
              "data-mention-id": mention.project.id,
              "data-mention-label": mention.project.name,
              "data-mention-seed": mention.project.avatarSeed,
              "data-mention-icon": mention.project.iconUrl,
            };
          case "page":
            return {
              "data-mention-type": "page",
              "data-mention-id": mention.page.id,
              "data-mention-label": mention.page.title,
              "data-mention-icon": mention.page.icon,
            };
          case "numo":
            return { "data-mention-type": "numo" };
        }
      })();
      return { type: "element", tagName: "span", properties, children: [] };
    });

  const walk = (node: HastNode) => {
    if (!node.children) return;
    // Code is quoted literally: “`@numo`” shows the gesture to be made, it does not
    // doesn't do it.
    if (node.tagName === "code" || node.tagName === "pre") return;
    // A typed mention is already a reference: its "@Label" is not rescanned.
    if (isMentionAnchor(node)) return;
    const next: HastNode[] = [];
    for (const child of node.children) {
      if (child.type === "text" && child.value?.includes("@")) {
        next.push(...split(child.value));
      } else {
        walk(child);
        next.push(child);
      }
    }
    node.children = next;
  };

  return () => (tree: HastNode) => walk(tree);
}

/** The plain text of rendered children: a link's label. */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && typeof node === "object" && "props" in node) {
    return textOf((node.props as { children?: ReactNode }).children);
  }
  return "";
}

/** react-markdown's URL rules, with typed mention links kept. */
export function keepMentionUrls(url: string): string {
  return parseMentionHref(url) ? url : defaultUrlTransform(url);
}

/** A `mention:` link (MIN-734), which renders as a typed pill. */
function isMentionAnchor(node: HastNode): boolean {
  const href = (node as { properties?: Record<string, unknown> }).properties?.href;
  return node.tagName === "a" && typeof href === "string" && href.startsWith("mention:");
}

/** The sanitizer's schema, with `mention:` links kept: they are references,
    rendered by the app, never followed by the browser. */
export const SANITIZE_SCHEMA = {
  ...defaultSchema,
  protocols: {
    ...defaultSchema.protocols,
    href: [...(defaultSchema.protocols?.href ?? []), "mention"],
  },
  attributes: {
    ...defaultSchema.attributes,
    table: [...(defaultSchema.attributes?.table ?? []), COLUMN_WIDTHS],
  },
};

/**
 * A copy of rendered text keeps its typed mentions (MIN-734): the HTML
 * carries each pill as its `mention:` link, which every editor and composer
 * reads back as the same mention, and the plain text as "@Label".
 */
function copyWithMentions(event: React.ClipboardEvent<HTMLDivElement>) {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return;
  const fragment = selection.getRangeAt(0).cloneContents();
  const pills = fragment.querySelectorAll<HTMLElement>(`[${MENTION_REF_ATTR}]`);
  if (pills.length === 0) return;
  for (const pill of pills) {
    const match = /^\[@((?:[^\]\\]|\\.)*)\]\((mention:[^)]+)\)$/.exec(pill.getAttribute(MENTION_REF_ATTR) ?? "");
    if (!match) continue;
    const anchor = document.createElement("a");
    anchor.href = match[2];
    anchor.textContent = `@${match[1].replace(/\\(.)/g, "$1")}`;
    pill.replaceWith(anchor);
  }
  const holder = document.createElement("div");
  holder.append(fragment);
  event.clipboardData.setData("text/html", holder.innerHTML);
  event.clipboardData.setData("text/plain", holder.textContent ?? "");
  event.preventDefault();
}

/** Restore saved mention chips from stable identities before scanning live sources. */
function rehypeResolvedMentions(mentions: AssistantMention[]) {
  return () => {
    const splitTokens = createAssistantMentionTokenSplitter(mentions);
    const split = (value: string): HastNode[] =>
      splitTokens(value).map((segment) => {
        if (segment.mention === undefined)
          return { type: "text", value: segment.text };
        const mention = segment.mention;
        return {
          type: "element",
          tagName: "span",
          properties: {
            "data-mention-type": mention.type,
            "data-mention-id": mention.id,
            "data-mention-label": mention.label,
            ...(mention.avatarSeed
              ? { "data-mention-seed": mention.avatarSeed }
              : {}),
            ...(mention.color !== undefined
              ? { "data-mention-color": mention.color }
              : {}),
            ...(mention.icon !== undefined
              ? { "data-mention-icon": mention.icon }
              : {}),
            ...(mention.status !== undefined
              ? { "data-mention-status": mention.status }
              : {}),
          },
          children: [],
        };
      });

    const advance = (node: HastNode) => {
      if (node.type === "text" && node.value?.includes("@")) {
        splitTokens(node.value, false);
        return;
      }
      for (const child of node.children ?? []) advance(child);
    };

    const walk = (node: HastNode) => {
      if (!node.children) return;
      if (node.tagName === "code" || node.tagName === "pre" || isMentionAnchor(node)) {
        advance(node);
        return;
      }
      const next: HastNode[] = [];
      for (const child of node.children) {
        if (child.type === "text" && child.value?.includes("@")) {
          next.push(...split(child.value));
        } else {
          walk(child);
          next.push(child);
        }
      }
      node.children = next;
    };

    return (tree: HastNode) => walk(tree);
  };
}

/** Replace only known repository skill tokens; arbitrary slash text remains text. */
function rehypeSkills(skills: RepositorySkillSummary[]) {
  const sorted = [...skills].sort((a, b) => b.name.length - a.name.length);
  const pattern = sorted
    .map((skill) => skill.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  const split = (value: string): HastNode[] => {
    if (!pattern) return [{ type: "text", value }];
    const expression = new RegExp(`(^|\\s)/(${pattern})(?=\\s|$)`, "g");
    const out: HastNode[] = [];
    let last = 0;
    let match: RegExpExecArray | null;
    while ((match = expression.exec(value)) !== null) {
      if (match.index > last) {
        out.push({ type: "text", value: value.slice(last, match.index) });
      }
      if (match[1]) out.push({ type: "text", value: match[1] });
      const skill = sorted.find((candidate) => candidate.name === match?.[2]);
      out.push(
        skill
          ? {
              type: "element",
              tagName: "span",
              properties: { "data-skill-path": skill.path },
              children: [],
            }
          : { type: "text", value: match[0] },
      );
      last = match.index + match[0].length;
    }
    if (last < value.length)
      out.push({ type: "text", value: value.slice(last) });
    return out;
  };

  const walk = (node: HastNode) => {
    if (!node.children || node.tagName === "code" || node.tagName === "pre")
      return;
    const next: HastNode[] = [];
    for (const child of node.children) {
      if (child.type === "text" && child.value?.includes("/")) {
        next.push(...split(child.value));
      } else {
        walk(child);
        next.push(child);
      }
    }
    node.children = next;
  };

  return () => (tree: HastNode) => walk(tree);
}

/**
 * A beacon rendered as is, just dressed up.
 *
 * react-markdown ALWAYS passes the hast node as a prop to a component
 * replacement (`passNode: true`, hardcoded — there is no option to
 * turn it off). Left in the spread, it ends up in the DOM: each paragraph,
 * every cell and every comment title carried an attribute
 * `node="[object Object]"`. He retires here, once and for all, rather than in
 * fifteen closures which would repeat the same destructuring.
 */
function styled<T extends keyof JSX.IntrinsicElements>(
  tag: T,
  className: string,
) {
  const Tag = tag as ElementType;
  return function Styled({
    node,
    ...props
  }: JSX.IntrinsicElements[T] & ExtraProps) {
    return <Tag className={className} {...props} />;
  };
}

/**
 * Rehype string, in an ORDER which is a security property. The path
 * normal deliberately does not connect `rehypeRaw`: HTML tags pasted
 * in a comment remain text, and never become nodes.
 * `allowRawHtml` is an explicit gate for a surface that would have a reason
 * of distinct trust. The sanitizer comes before the mentions in both
 * case, so that a handwritten `data-mention-*` does not pass itself off as
 * a real mention.
 */
function rehypeChain(
  scan: MentionScan | undefined,
  allowRawHtml: boolean,
  skills: RepositorySkillSummary[] | undefined,
  resolvedMentions: AssistantMention[] | undefined,
): Options["rehypePlugins"] {
  const chain: NonNullable<Options["rehypePlugins"]> = allowRawHtml
    ? [rehypeRaw, [rehypeSanitize, SANITIZE_SCHEMA]]
    : [[rehypeSanitize, SANITIZE_SCHEMA]];
  if (resolvedMentions?.length)
    chain.push(rehypeResolvedMentions(resolvedMentions));
  if (scan) chain.push(rehypeMentions(scan));
  if (skills?.length) chain.push(rehypeSkills(skills));
  return chain;
}

/** Renders markdown (GFM) with minimal, token-aware styling. Raw HTML is kept
    as text by default; callers that intentionally display trusted forge HTML
    can opt in with `allowRawHtml`.
    Pass `mentionScan` and its matching `mentionLinks` on surfaces that support
    every entity type. `members` remains the lightweight compatibility path for
    member and Numo mentions. Both paths render the same MentionChip component
    used while composing. */
/**
 * A preformatted block that is not a code block. It scrolls sideways, so it
 * must be reachable from the keyboard to be scrolled at all, and a focusable
 * region needs a name. Its own component so only this rare branch reads the
 * translations (`Common` is in the public client feed too).
 */

/**
 * An image in text an outsider wrote: minddy's own images keep the viewer,
 * any other address becomes a link (`SafeMarkdownImg`, MIN-1106).
 */
function OutsiderMarkdownImg(props: ComponentPropsWithoutRef<"img"> & { node?: unknown }) {
  return isAutoloadImageSrc(props.src) ? <MarkdownImg {...props} /> : <SafeMarkdownImg {...props} />;
}

/**
 * An image of a Markdown text. Markdown and raw HTML images share the
 * authenticated PR preview source inside a PR view; an image minddy stores
 * opens in the viewer wherever it is written (MIN-1030).
 *
 * Declared at module level on purpose: a renderer written inline in
 * `components` is a new component on every render of the text, which remounts
 * the image, reloads it and closes its viewer.
 */
function MarkdownImg({ node: _node, ...props }: ComponentPropsWithoutRef<"img"> & { node?: unknown }) {
  // null outside of a PR view: images in a ticket comment are already
  // served by minddy, they have nothing to proxify.
  const imageEndpoint = usePrEndpoint();
  return (
    <MarkdownImage
      {...props}
      previewable={!!imageEndpoint || isStoredImageSrc(props.src)}
      src={
        imageEndpoint && typeof props.src === "string"
          ? forgeImageSrc(props.src, imageEndpoint)
          : props.src
      }
    />
  );
}

function ScrollablePre({ children }: { children: ReactNode }) {
  const t = useTranslations("Common");
  return (
    <pre
      tabIndex={0}
      role="region"
      aria-label={t("codeRegion")}
      className="my-3 overflow-x-auto rounded-xl bg-muted p-4 focus-visible:outline-2 focus-visible:outline-ring [&_code]:text-[1em]"
    >
      {children}
    </pre>
  );
}

function MarkdownRenderer({
  children,
  className,
  members,
  mentionScan,
  mentionLinks,
  resolvedMentions,
  skills,
  allowRawHtml = false,
  breaks = true,
  linkVariant = "app",
  remoteImages = "load",
}: {
  children: string;
  className?: string;
  members?: Member[];
  /** Full entity scanner for surfaces that support every mention type. */
  mentionScan?: MentionScan;
  /** Navigation rules paired with `mentionScan`. */
  mentionLinks?: MentionLinks;
  /** Persisted mention identities, applied before the live-source scanner. */
  resolvedMentions?: AssistantMention[];
  /** Repository skill tokens to render as skill chips. */
  skills?: RepositorySkillSummary[];
  /** Deliberately opt-in: user-authored comments must not execute/render HTML. */
  allowRawHtml?: boolean;
  /** Interpret single newlines as hard breaks on conversational surfaces. */
  breaks?: boolean;
  /** Forge-authored PR content keeps conventional links and image buttons intact. */
  linkVariant?: "app" | "plain";
  /**
   * `link` for text an outsider wrote (public board visitors): images from
   * other servers become links instead of loading on display (MIN-1106).
   */
  remoteImages?: "load" | "link";
}) {
  const inheritedMentionLinks = useMentionLinks();
  const links = mentionLinks ?? inheritedMentionLinks;
  // No members = surface without mentions: the rehype channel stops at
  // sanitizer, and a “@something” remains there.
  const memberScan = useMemo(
    () => (members ? mentionScanner(members) : undefined),
    [members],
  );
  const scan = mentionScan ?? memberScan;
  // The text's images, for the reader that moves through them.
  const galleryRef = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={galleryRef}
      className={cn(
        "text-sm leading-relaxed break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_pre_code]:bg-transparent [&_pre_code]:p-0",
        className,
      )}
      onCopy={copyWithMentions}
    >
      {/* Typed pills read their labels and destinations from context: the
          links this render was given must reach them (MIN-742). */}
      <MentionLinksProvider value={links}>
      <MarkdownImageGallery containerRef={galleryRef}>
      <ReactMarkdown
        // Conversational surfaces treat a single newline as a visible break.
        // Markdown files opt out to preserve standard Markdown paragraph rules.
        remarkPlugins={[remarkGfm, remarkColumnWidths, remarkBrTags, ...(breaks ? [remarkBreaks] : [])]}
        // `mention:` links are references the app renders (MIN-734); every
        // other address keeps react-markdown's own safety rules.
        urlTransform={keepMentionUrls}
        rehypePlugins={rehypeChain(
          scan,
          allowRawHtml,
          skills,
          resolvedMentions,
        )}
        components={{
          p: styled("p", "my-3"),
          a: (props) => {
            const target = parseMentionHref(typeof props.href === "string" ? props.href : null);
            if (target) return <TypedMentionChip type={target.type} id={target.id} meta={target.meta} />;
            // A stored video written as `[name](src "video")` plays in place
            // (MIN-1209); any other link titled "video" stays a link.
            if (typeof props.href === "string" && isVideoLink(props.href, props.title)) {
              return <MarkdownVideo src={props.href} name={textOf(props.children)} />;
            }
            const LinkRenderer =
              linkVariant === "plain" ? PlainMarkdownLink : MarkdownLink;
            return <LinkRenderer {...props} target="_blank" rel="noreferrer" />;
          },
          /* A nested list gets tighter (`[&_ul]`, `[&_ol]`): spacing
             between paragraphs would cascade into a list that falls apart. */
          ul: styled("ul", "my-3 list-disc pl-5 [&_ol]:my-1 [&_ul]:my-1"),
          ol: styled("ol", "my-3 list-decimal pl-5 [&_ol]:my-1 [&_ul]:my-1"),
          /* A check box replaces the chip and is placed in the gutter,
             like at GitHub — otherwise the line carries both. The selector is
             STRUCTURAL (`:has`) rather than based on class `task-list-item`,
             that the sanitizer removes. The only `input` that it lets pass is
             precisely a disabled checkbox: no ambiguity. */
          li: styled("li", "my-1 [&:has(>input)]:list-none [&>input]:-ml-5"),
          input: styled(
            "input",
            "mr-1.5 inline-block size-3.5 translate-y-[0.15em] accent-primary",
          ),
          code: styled(
            "code",
            "rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]",
          ),
          /* A fenced block uses the same read-only surface as Pages and the
             notebook: language label, lowlight highlighting, wrap and copy
             controls. The hast tree is read (not the rendered
             children) because the inner <code> never mounts — the fallback
             below keeps the old muted block for a shape we don't recognize. */
          pre: ({ node, children }) => {
            const block = extractCodeBlock(node);
            if (block) {
              return (
                <ReadOnlyCodeBlock
                  code={block.code}
                  language={block.language || undefined}
                />
              );
            }
            return <ScrollablePre>{children}</ScrollablePre>;
          },
          kbd: styled(
            "kbd",
            "rounded border border-border bg-muted px-1 font-mono text-[0.85em]",
          ),
          img: remoteImages === "link" ? OutsiderMarkdownImg : MarkdownImg,
          details: styled("details", "my-3"),
          summary: styled("summary", "font-medium"),
          /* GFM tables can be arbitrarily wide: keep them in their own scroll
             box so a wide one never stretches (nor side-scrolls) the comment
             around it. `min-w-max` lets the table keep its natural width inside
             that box instead of being squeezed into towering rows, while
             `w-full` still makes a small table fill the width; long cells stay
             readable by wrapping at 20rem. `.markdown-table` (app/globals.css)
             gives them the look they had in the editor. */
          table: ({ node, children, ...props }) => {
            const sized = sizedColumns(node as HastNode | undefined);
            return (
              <div className="my-3 max-w-full overflow-x-auto overscroll-x-contain">
                <table
                  className={cn("markdown-table", sized?.fixed ? "is-sized" : "min-w-max")}
                  {...props}
                >
                  {sized?.columns}
                  {children}
                </table>
              </div>
            );
          },
          th: styled("th", "max-w-80"),
          td: styled("td", "max-w-80 align-top"),
          /* Six levels, and a ladder that IS SEEN — the three old ones fell
             all between 14 and 16 px, which made it read a plan or a summary of
             review as a flat block. The sizes are in `em` (and not in steps
             Tailwind) to remain relative to the body of the text: a surface which
             reduces its base reduces its titles with it. The proportions are
             those of GitHub, tightened: on a body at 14 px, the 2nd of its h1
             would go beyond the title of the page. */
          h1: styled(
            "h1",
            "mt-5 mb-2 text-[1.5em] leading-tight font-semibold",
          ),
          h2: styled(
            "h2",
            "mt-5 mb-2 text-[1.3em] leading-tight font-semibold",
          ),
          h3: styled(
            "h3",
            "mt-4 mb-2 text-[1.15em] leading-snug font-semibold",
          ),
          h4: styled("h4", "mt-4 mb-2 text-[1em] font-semibold"),
          h5: styled("h5", "mt-4 mb-2 text-[0.9em] font-semibold"),
          h6: styled(
            "h6",
            "mt-4 mb-2 text-[0.85em] font-semibold text-muted-foreground",
          ),
          blockquote: styled(
            "blockquote",
            "my-3 border-l-2 border-border pl-3 text-muted-foreground",
          ),
          strong: styled("strong", "font-semibold"),
          hr: () => <hr className="my-4 border-border" />,
          span: ({ node, ...props }) => {
            const p = node?.properties ?? {};
            const skillPath = p["data-skill-path"];
            const skill = skills?.find(
              (candidate) => candidate.path === skillPath,
            );
            if (skill) {
              return <SkillChip name={skill.name} />;
            }
            const type = p["data-mention-type"] as string | undefined;
            if (type === "numo") {
              return (
                <MentionChip type="numo" id={NUMO_MENTION_ID} label="Numo" />
              );
            }
            if (type === "member") {
              return (
                <MentionChip
                  type="member"
                  id={p["data-mention-id"] as string}
                  label={p["data-mention-label"] as string}
                  avatarSeed={p["data-mention-seed"] as string}
                  hoverCard={{ project: links?.projectId ?? null }}
                />
              );
            }
            if (
              type === "forge" ||
              type === "issue" ||
              type === "objective" ||
              type === "project" ||
              type === "page"
            ) {
              const id = p["data-mention-id"] as string;
              return (
                <MentionChip
                  type={type}
                  id={id}
                  label={p["data-mention-label"] as string}
                  avatarSeed={p["data-mention-seed"] as string | undefined}
                  avatarUrl={p["data-mention-avatar"] as string | undefined}
                  iconUrl={
                    type === "project"
                      ? (p["data-mention-icon"] as string)
                      : null
                  }
                  icon={
                    type === "page" ? (p["data-mention-icon"] as string) : null
                  }
                  color={p["data-mention-color"] as string | undefined}
                  status={
                    mentionStatus(links, type, id) ??
                    (type === "issue"
                      ? (p["data-mention-status"] as import("@/lib/issue-constants").IssueStatus | undefined)
                      : undefined)
                  }
                  tooltip={type === "issue" ? links?.issueTitle?.(id) ?? null : null}
                  title={type === "issue" ? links?.issueTitle?.(id) ?? null : null}
                  hoverCard={{ project: links?.projectId ?? null }}
                  href={links?.href(type, id) ?? null}
                  onNavigate={() => links?.navigate(type, id)}
                />
              );
            }
            return <span {...props} />;
          },
        }}
      >
        {children}
      </ReactMarkdown>
      </MarkdownImageGallery>
      </MentionLinksProvider>
    </div>
  );
}

/** Keep parsed HTML mounted when an unrelated parent state (such as a draft
    comment) changes. Context updates and actual Markdown prop changes still render. */
export const Markdown = memo(MarkdownRenderer);
