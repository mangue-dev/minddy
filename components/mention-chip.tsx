"use client";

// The pill of an “@” mention — in Numo’s dial while writing,
// in the bubble sent, and in a published comment. One and the same thing
// aux trois endroits.
//
// It shows the FIGURE of who is cited (the portrait, the orb of the project, the
// face of Numo) and her name NU: the at sign was used to call her, she no longer has
// nothing to say once the pill has been placed — exactly like a context pill
// above the composer. The “@” remains in the TEXT sent (see
// serialization of the composer, and the comment body as it is stored):
// on the model side as well as the server side, it is he who marks the mention.
//
// A pill that MEANS something — a ticket, an objective, a page, a
// project — opens with a click as soon as we give it a `href`: it then becomes
// a real anchor. A PERSON, never: minddy does not have a profile page. There
// destination rule is in lib/mention-target.ts, and that resolves it in
// components/mention-links.tsx.
//
// The pill is TINTED BY TYPE: background in color, text in the same
// color but strong, so that we read what we quote before even having read
// the wording. Only one shade per pill (`--mention-tone`), from which are deduced
// the background, its hover and the ink — see `toneStyle` below and the block
// “mention pill” from app/globals.css, which holds both themes.
//
// This is also what caused the icon patch of the ticket, the page and
// of the objective: a blue disk at 12% placed on a blue pill at 14% does not say
// nothing more than the pill, he bogs it down. The glyph is therefore NAKED, in ink
// of the pill — the pill HAS become the lozenge. What's left inside is this
// that a color cannot render: a face, an orb, an emoji.

import { HugeiconsIcon } from "@hugeicons/react";
import { AttachmentIcon, Book02Icon, DatabaseIcon, Layers01Icon, LockIcon, Target01Icon } from "@hugeicons/core-free-icons";
import type { CSSProperties, MouseEvent } from "react";
import { cn } from "@/lib/utils";
import {
  NODE_LINK_CLASS,
  isPlainNavigationClick,
} from "@/components/editor-node-link";
import { NumoFace } from "@/components/numo-face";
import { objectiveColor } from "@/components/objective-icon";
import { PageIconGlyph } from "@/components/page-icon";
import { pageIconValue } from "@/lib/page-icon";
import { ProjectOrb } from "@/components/project-orb";
import { projectOrbBaseColor } from "@/lib/project-orb-colors";
import { UserAvatar } from "@/components/user-avatar";
import { NUMO_MENTION_ID } from "@/lib/mention-attributes";
import { StatusIndicator } from "@/components/issue-indicators";
import {
  CYCLE_ICON,
  DATE_ICON,
  MCP_ICON,
  PULL_REQUEST_ICON,
  ROUTINE_ICON,
  SCRATCHPAD_ICON,
  SECRET_ICON,
} from "@/components/feature-icons";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { McpServiceLogo } from "@/components/mcp-service-logo";
import { MentionHover } from "@/components/mention-hover";
import { isPreviewMentionType } from "@/lib/mention-preview";
import type { PullRequestState } from "@/lib/pull-request-contract";
import type { MentionMeta } from "@/lib/mention-link";
import type { IssueStatus } from "@/lib/issue-constants";

/** The id of the pseudo-entity “Numo” in the mention lists: the assistant
 is not an account, so it does not have its own id. */
export { NUMO_MENTION_ID };

/** What a mention can designate. The first four bear a FIGURE (a
 portrait, an orb, a face); ticket, objective and page do not have one — they
 take a bare glyph, in the ink of the pill. */
export type MentionChipType =
  | "member"
  | "project"
  | "numo"
  | "forge"
  | "issue"
  | "objective"
  | "page"
  | "skill"
  /** An attachment of the surface the text belongs to (MIN-742). */
  | "resource"
  // MIN-872.
  | "pull_request"
  | "routine"
  | "scratchpad"
  | "cycle"
  | "mcp"
  | "secret"
  | "date"
  /** A mention whose target the reader may not see (MIN-734): no name, no
   figure of its own, no link — the label is the neutral one it is given. */
  | "unavailable";

/**
 * The span an overlay anchors to. In a sentence it is inline and these limits
 * do nothing; as an item of a flex row it holds the pill to the row's width, so
 * a long label ends in an ellipsis there too.
 */
const OVERLAY_ANCHOR = "min-w-0 max-w-full";

/**
 * A mention pill. With `hoverCard`, a target that has one shows its hover
 * card (MIN-879): the ticket's board card, a page's first lines, a person's
 * account. Otherwise a `tooltip` (a short text the label does not say) shows
 * on hover. Either way the wrapper is a plain inline span, so the overlay
 * has a box to anchor to.
 */
export function MentionChip({
  tooltip,
  hoverCard,
  ...props
}: MentionChipProps & {
  tooltip?: string | null;
  /** Show the target's hover card. `meta` is the mention's metadata (a
      skill's project), `project` the project the pill is read in. */
  hoverCard?: boolean | { meta?: MentionMeta; project?: string | null };
}) {
  const chip = <MentionChipBody {...props} />;
  if (hoverCard && isPreviewMentionType(props.type)) {
    const options = hoverCard === true ? {} : hoverCard;
    return (
      <MentionHover
        type={props.type}
        id={props.id}
        meta={options.meta}
        project={options.project ?? null}
        // A click on the card does what a click on the pill does.
        onOpen={props.href ? props.onNavigate : props.onClick}
      >
        <span className={OVERLAY_ANCHOR}>{chip}</span>
      </MentionHover>
    );
  }
  if (!tooltip) return chip;
  return (
    <AppTooltip label={tooltip}>
      <span className={OVERLAY_ANCHOR}>{chip}</span>
    </AppTooltip>
  );
}

type MentionChipProps = Parameters<typeof MentionChipBody>[0];

function MentionChipBody({
  type,
  id,
  label,
  title: givenTitle,
  avatarSeed,
  avatarUrl,
  iconUrl,
  color,
  icon,
  status,
  href,
  onNavigate,
  onClick,
  ariaHasPopup,
  mcpService,
  database,
  prState,
  className,
}: {
  type: MentionChipType;
  /** Member: user_id. Project: project id — the seed of its orb if it
 has never been revived, otherwise `avatarSeed` the door.
 Forge: the login, which is also the seed of its fallback portrait.
 Ticket and objective: their id. Numo has nothing to identify:
 `NUMO_MENTION_ID` does the trick. */
  id: string;
  label: string;
  /** An issue's title: its start follows the identifier, quieter. A pull
      request's is read from its label ("#12 Fix the login"). */
  title?: string | null;
  /** Seed of the figure — the portrait of a member, the orb of a project. She
 is NOT always the id (a restarted draw, in fact). */
  avatarSeed?: string | null;
  /** Forge: the portrait served by the forge — a real face, not a seed. */
  avatarUrl?: string | null;
  /** Project: the imported favicon, when there is one. */
  iconUrl?: string | null;
  /** Objectif : SA couleur, celle que porte sa cible partout ailleurs. */
  color?: string | null;
  /** Page: her emoji, when she has one (MIN-273). */
  icon?: string | null;
  /** Issue workflow state. Its indicator is the issue's figure everywhere;
      an objective passes the issue state its own status borrows. */
  status?: IssueStatus;
  /**
 * Where does the pill lead. Present = it clicks, and becomes a real anchor:
 * ⌘-click, middle click and “open in new tab” come with it.
 * A person never has one (lib/mention-target.ts).
 */
  href?: string | null;
  /** Handles a regular click without a document reload. The destination may
   * open in place or use client-side routing. */
  onNavigate?: () => void;
  /** Opens an inline action while preserving the editor's selection. */
  onClick?: () => void;
  ariaHasPopup?: "dialog";
  /** An MCP connection's figure (`mcpServiceForUrl`): its catalog logo or its
      site's favicon replaces the glyph (MIN-879, MIN-1036). */
  mcpService?: string | null;
  /** A page that is a database: without an emoji, it shows the database
      glyph of the page tree, not the page's (MIN-879). */
  database?: boolean;
  /** A pull request's state: its pill takes the state's color (MIN-906). */
  prState?: PullRequestState | null;
  className?: string;
}) {
  // The figure stays inline with the label so the chip keeps a text baseline.
  // `self-center` centers it on the label's line box, which in Inter at this
  // line height is the middle of the capitals: no offset on top of it (a
  // former -0.1em one set every icon about 1.5 px above the text).
  const figure = (
    <span className="mr-[0.3em] inline-flex size-(--mc-fig) shrink-0 items-center justify-center self-center">
      {type === "member" ? (
        <UserAvatar seed={avatarSeed ?? id} className="size-full" />
      ) : type === "forge" ? (
        // The forge account bears HIS portrait (that of github.com), not one
        // minddy avatar generated: it's him we're quoting, and he doesn't have
        // account here. `seed` remains the fallback when the forge is not in use.
        <UserAvatar url={avatarUrl} seed={id} className="size-full" />
      ) : type === "project" ? (
        <ProjectOrb
          seed={avatarSeed ?? id}
          iconUrl={iconUrl}
          className="size-full rounded-(--mc-orb-r)"
        />
      ) : type === "numo" ? (
        // The face of the assistant, exactly the one who signs his answers —
        // nude, in pill ink, which is the brand color here.
        <NumoFace className="size-full" />
      ) : type === "issue" ? (
        status ? (
          <StatusIndicator status={status} className="size-full" />
        ) : (
          <span className="size-[0.7em] rounded-full bg-current" />
        )
      ) : type === "unavailable" ? (
        <HugeiconsIcon icon={LockIcon} className="size-full" aria-hidden />
      ) : type === "skill" ? (
        <HugeiconsIcon icon={Layers01Icon} className="size-full" aria-hidden />
      ) : type === "resource" ? (
        <HugeiconsIcon icon={AttachmentIcon} className="size-full" aria-hidden />
      ) : type === "mcp" && mcpService ? (
        <McpServiceLogo service={mcpService} className="size-full" />
      ) : type in FEATURE_GLYPHS ? (
        <HugeiconsIcon icon={FEATURE_GLYPHS[type as keyof typeof FEATURE_GLYPHS]} className="size-full" aria-hidden />
      ) : type === "page" ? (
        // The page's own icon (emoji, Hugeicons glyph or image) takes the
        // place of the generic glyph when it has one.
        pageIconValue(icon) ? (
          <span className="text-[0.85em] leading-none"><PageIconGlyph icon={icon} /></span>
        ) : (
          <HugeiconsIcon icon={database ? DatabaseIcon : Book02Icon} className="size-full" />
        )
      ) : status ? (
        // An objective whose status the sources hold shows it (MIN-785),
        // like an issue pill; the pill's tint already says it is THIS one.
        <StatusIndicator status={status} className="size-full" />
      ) : (
        <HugeiconsIcon icon={Target01Icon} className="size-full" />
      )}
    </span>
  );

  // The chip uses its own compact, proportional line-height instead of
  // inheriting the surrounding paragraph or heading line-height. Padding and
  // radius are also expressed in em so the background grows with the label
  // without turning into a capsule.
  //
  // Geometry. Everything derives from three lengths in the chip's em, each
  // rounded to a whole pixel so the insets stay equal once painted (a
  // fractional edge is anti-aliased while the text snaps to the pixel grid,
  // which read as a bigger gap at the bottom at some sizes):
  // - `--mc-fig`, the figure's box, is also the label's line-height, so the
  //   content box is exactly the figure and the label's capitals sit centered
  //   in it (Inter's cap-to-ascent and descent are equal);
  // - `--mc-pad` is the inset on the top, bottom and left of the figure,
  //   identical on the three sides for every type and size; the text end
  //   gets twice that, the room its capitals have above and below;
  // - `--mc-orb-r` is a project orb's corner, and the pill's radius is that
  //   corner plus the inset: truly concentric at any size.
  //
  // The vertical margin is a floor between pills on consecutive lines: in a
  // relaxed paragraph it fits inside the line's own leading and moves
  // nothing, and on a tight line (a heading) it opens the line just enough
  // that two wrapped pills never touch. The pill itself never breaks across
  // lines, so it has no fragment to clone.
  //
  // `inline-flex items-baseline`, with the figure alone centered: the flex
  // box then takes its baseline from the label, the only item aligned on
  // it, and `align-baseline` puts that on the sentence's baseline. (A plain
  // `inline-flex align-middle` would take the figure's, a box without text,
  // and center the pill on the paragraph's x-height.) `whitespace-nowrap`
  // keeps the label on one line.
  //
  // A label longer than the whole line (a long attachment name, a page
  // title) is cut with an ellipsis: the chip never exceeds its line, and the
  // label, `min-w-0`, is the one item that shrinks. A label that fits is
  // never touched — nothing else caps it.
  const shape = cn(
    // The default arrow, like every control (DESIGN.md, MIN-587): never the
    // text caret, even inside an editor, nor the pointer hand on a link.
    "mx-[0.14em] my-[0.1em] inline-flex max-w-[calc(100%-0.28em)] items-baseline cursor-default whitespace-nowrap align-baseline text-[0.95em] font-medium",
    "[--mc-fig:round(1.05em,1px)] [--mc-pad:round(0.17em,1px)] [--mc-orb-r:round(0.28em,1px)]",
    "py-(--mc-pad) pl-(--mc-pad) pr-[calc(var(--mc-pad)*2)] leading-(--mc-fig) rounded-[calc(var(--mc-orb-r)_+_var(--mc-pad))]",
    "bg-(--mention-chip) text-(--mention-chip-ink)",
  );

  const tone = toneStyle(type, avatarSeed ?? id, color, prState);

  // The label clips for its ellipsis, and its line box (`--mc-fig`) is
  // shorter than Inter's ascenders and descenders: the tails of g, y and p
  // were cut. The padding widens the clip box over them, and the negative
  // margin takes it back, so the pill keeps its height.
  const pullRequest = type === "pull_request" ? pullRequestLabel(label) : null;
  const shownLabel = pullRequest?.number ?? label;
  const title = pullRequest?.title ?? givenTitle;
  const text = (
    <span className="-my-[0.15em] min-w-0 overflow-hidden text-ellipsis whitespace-nowrap py-[0.15em]">
      {shownLabel}
      {title ? <span className="font-normal opacity-75"> {titleStart(title)}</span> : null}
    </span>
  );

  if (!href && onClick)
    return (
      <button
        type="button"
        style={tone}
        className={cn(
          shape,
          "transition-colors hover:bg-(--mention-chip-hover) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current/40",
          className,
        )}
        onMouseDown={(event) => event.preventDefault()}
        onClick={onClick}
        aria-haspopup={ariaHasPopup}
      >
        {figure}
        {text}
      </button>
    );

  if (!href)
    return (
      <span style={tone} className={cn(shape, className)}>
        {figure}
        {text}
      </span>
    );

  return (
    // A real anchor preserves modified clicks, middle clicks, and the browser's
    // "open in new tab" command. Only an ordinary click uses `onNavigate`.
    //
    // `NODE_LINK_CLASS` tells an editor's Link extension to leave this anchor
    // alone; otherwise one click would open a new tab in addition to navigating
    // in-app (components/editor-node-link.ts). `no-underline` keeps the chip a
    // chip even inside a surrounding text surface.
    <a
      href={href}
      style={tone}
      className={cn(
        shape,
        NODE_LINK_CLASS,
        "no-underline transition-colors hover:bg-(--mention-chip-hover)",
        // LAST: a caller who repaints the pill (the dark bubble of
        // cat) also repaints its hover, and tailwind-merge can only do that
        // if his class arrives after ours.
        className,
      )}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        if (!onNavigate || !isPlainNavigationClick(event)) return;
        event.preventDefault();
        onNavigate?.();
      }}
    >
      {figure}
      {text}
    </a>
  );
}

/** A pull request's number and title, as its mentions store them in one label: "#12 Fix the login". */
export function pullRequestLabel(label: string): { number: string; title: string } | null {
  const match = /^([#!]\d+)\s+(\S.*)$/s.exec(label);
  return match ? { number: match[1], title: match[2] } : null;
}

/** Characters of a title a pill keeps: enough to say what it is. */
const TITLE_START_LENGTH = 32;

/**
 * The start of an issue or pull request title for its pill, cut on a word with an ellipsis.
 * Counted in characters, not UTF-16 units, so an emoji is never split.
 */
export function titleStart(title: string): string {
  const chars = Array.from(title.trim().replace(/\s+/g, " "));
  if (chars.length <= TITLE_START_LENGTH) return chars.join("");
  const cut = chars.slice(0, TITLE_START_LENGTH).join("");
  const space = cut.lastIndexOf(" ");
  return `${(space > TITLE_START_LENGTH / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/** The bare glyph of a feature target: the one its sidebar entry shows. */
const FEATURE_GLYPHS = {
  pull_request: PULL_REQUEST_ICON,
  routine: ROUTINE_ICON,
  scratchpad: SCRATCHPAD_ICON,
  cycle: CYCLE_ICON,
  mcp: MCP_ICON,
  secret: SECRET_ICON,
  date: DATE_ICON,
} as const;

/* ── The hue ────────────────────────────── ─────────────────────────────── */

/**
 * A pull request pill wears its state, in GitHub's colors like its badge
 * (components/pull-requests/pr-state-styles.ts): draft gray, open green,
 * merged purple, closed red (MIN-906).
 */
const PULL_REQUEST_TONES: Record<PullRequestState, string> = {
  draft: "var(--muted-foreground)",
  open: "var(--color-green-600)",
  merged: "var(--color-violet-600)",
  closed: "var(--destructive)",
};

/**
 * The color of a token type. Two of them are not tokens:
 * an objective wears ITS color (that of its target everywhere else), a project
 * the color of its orb — therefore no Tailwind classes, which are fixed at the
 * compilation. The others are tokens from app/globals.css.
 *
 * The ticket and the page keep the blue and indigo of their old pastille:
 * the color has changed support, not value. One person, one forge account
 * and Numo are NOT the same family: purple for humans, the
 * brand color for the wizard — so it says, before the wording,
 * if it calls someone or something.
 */
function mentionTone(
  type: MentionChipType,
  /** The identity that gives the color to a project: its orb seed, so that the
 pill and the orb it carries remain the same color. */
  seed: string,
  color: string | null | undefined,
  prState?: PullRequestState | null,
): string {
  switch (type) {
    case "member":
    case "forge":
      return "var(--mention-person)";
    case "numo":
      return "var(--primary)";
    case "issue":
      return "var(--mention-issue)";
    case "page":
      return "var(--mention-page)";
    case "skill":
      return "var(--color-emerald-500)";
    case "resource":
      return "var(--color-sky-600)";
    case "pull_request":
      // Neutral until the state is known: no color claims a state it has not read.
      return prState ? PULL_REQUEST_TONES[prState] : "var(--muted-foreground)";
    case "routine":
    case "mcp":
    case "secret":
      return "var(--color-amber-600)";
    case "scratchpad":
    case "cycle":
      return "var(--color-teal-600)";
    case "date":
      return "var(--color-rose-600)";
    case "unavailable":
      return "var(--muted-foreground)";
    case "objective":
      // Fallback understood: a lens without color gives the gray of the text
      // secondary, therefore a gray pill — and that's right, he doesn't have one.
      return objectiveColor(color);
    case "project":
      // The EXACT solid color of the orb, not an approximation: the pill and the
      // pastille she wears are side by side, a gap in clarity between the
      // deux se verrait.
      return projectOrbBaseColor(seed);
  }
}

/**
 * The three variables the pill reads, derived from its hue. The background and
 * ink are the SAME color rested at two lightnesses: the background to that which
 * sinks into the page, the ink to that which is read on it. It is the syntax
 * relative color that allows this — `oklch(from …)` takes the hue and the
 * saturation of any color (a hexadecimal from the base, also
 * although a token) and replaces only the lightness.
 *
 * Lightness and opacities live in app/globals.css: they are not
 * are not the same in light theme and dark theme, and a value written
 * here would not know which of the two reads it.
 */
function toneStyle(
  type: MentionChipType,
  /** Cf. `mentionTone`: the seed, not the id — a project whose circulation has been relaunched
 must dye its pill its NEW color. */
  seed: string,
  color: string | null | undefined,
  prState?: PullRequestState | null,
): CSSProperties {
  // Only the tone is inline: the derived colors are computed in
  // app/globals.css behind `@supports`, so a browser without relative color
  // syntax keeps the neutral pill instead of an invalid, transparent one.
  return { "--mention-tone": mentionTone(type, seed, color, prState) } as CSSProperties;
}
