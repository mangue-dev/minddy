"use client";

import { useEscapeLayer } from "@/lib/escape-layers";
import { OBJECTIVE_STATUS_MAP } from "@/lib/objective-constants";
import { pastedMentionPieces } from "@/lib/mention-paste";
import {
  isMentionLinkType,
  MENTION_TYPES as LINK_MENTION_TYPES,
  mentionMarkdown,
  mentionMetaFromAttr,
  mentionMetaToAttr,
  SECRET_MENTION_LABEL,
  splitMentionLinks,
} from "@/lib/mention-link";
import { useOptionalProjects } from "@/lib/projects-context";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { knownMentionLabel } from "@/lib/mention-resolution";
import { allowInputAutoFocus } from "@/lib/mobile-sheet-focus";

import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUp } from "lucide-react";
import { Add01Icon, AttachmentIcon, Layers01Icon, SquareIcon } from "@hugeicons/core-free-icons";
import {
  type ReactNode,
  useRef,
  useCallback,
  useMemo,
  useState,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  forwardRef,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { MAX_CHAT_ATTACHMENTS, MAX_INLINE_MESSAGE_CHARS, pastedTextStamp } from "@/lib/numo-message-limits";
import { dateMentionOptions, datesFirst } from "@/lib/mention-date";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import {
  CommandGroup,
  CommandItem,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { SendButtonWithCost } from "@/components/ui/send-button-with-cost";
import { cn } from "@/lib/utils";
import { DictateButton } from "@/components/ai-elements/dictate-button";
import { MentionChip } from "@/components/mention-chip";
import {
  MentionFigure,
  MentionSuggestions,
  filterMentions,
  sectionedMentions,
  useMentionSectionLabel,
  type MentionOption,
} from "@/components/mention-suggest";
import {
  SlashMenu,
  composerCommandOptions,
  filterSlashOptions,
  repositorySkillOptions,
  type SlashOption,
} from "@/components/assistant/slash-menu";
import { SkillChip } from "@/components/assistant/skill-chip";
import { SkillPreviewDialog } from "@/components/assistant/skill-preview-dialog";
import {
  ResourcePills,
  DropOverlay,
  useFileDrop,
  type ResourceLike,
} from "@/components/resources";
import {
  ScrollableContextRow,
  type AdaptiveContextItem,
} from "@/components/assistant/adaptive-context-row";
import { SearchMenu } from "@/components/search-menu";
import { SendShortcutKeys } from "@/components/send-shortcut";
import { Kbd } from "@/components/ui/kbd";
import { matchesModShiftCombo } from "@/lib/keyboard/mod-combo";
import { deleteComposerTokenBeforeCaret } from "@/lib/composer-token-delete";
import { useModKey } from "@/lib/keyboard/use-mod-shortcut";
import { isSendShortcut } from "@/lib/keyboard/send-shortcut";
import { useEnterSends, useIsSendShortcut } from "@/lib/keyboard/use-send-shortcut";
import {
  filterMentionItems,
  findActiveMentionQuery,
  withDateMentions,
} from "@/lib/mention-menu";
import { useSemanticMentions } from "@/lib/use-semantic-mentions";
import { takeSections, walkSuggestions } from "@/lib/suggestion-menu";
import { GrowingListEnd, useGrowingLimit } from "@/components/growing-list";
import { SemanticSearchingHint } from "@/components/semantic-searching-hint";
import { createFoldGuard } from "@/lib/use-composer-fold";
import { revealCaretClearOfFade, useScrollFade } from "@/lib/use-scroll-fade";
import { assistantDraftHtml } from "@/lib/assistant-composer-draft";
import {
  filterComposerCommands,
  findActiveComposerMenuQuery,
  type ActiveComposerMenuQuery,
  type ComposerCommand,
} from "@/lib/assistant-slash-options";
import {
  useAttachmentUploads,
  type AttachmentUploads,
  type PendingResource,
} from "@/lib/use-attachment-uploads";
import { useAuth } from "@/lib/auth-context";
import type {
  AssistantMention,
  AssistantPinnedContext,
} from "@/lib/assistant-types";
import type { ResourceInput } from "@/lib/types";
import {
  MAX_SELECTED_SKILLS,
  repositorySkillKey,
  type RepositorySkill,
  type RepositorySkillSummary,
} from "@/lib/repository-skills";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useWeekStart } from "@/lib/use-week-start";
import { keepFieldFocusOnPress } from "@/lib/keep-field-focus";
import { haptic } from "@/lib/mobile/haptics";
import { isImeComposing } from "@/lib/keyboard/ime";

/** What the "+" offers Numo: files it can actually read (images, PDF, CSV,
    text-ish) — MIN-24 scope. */
const ACCEPT =
  "image/*,application/pdf,text/csv,text/plain,text/markdown,application/json,.csv,.txt,.md,.json,.log";
const ATTACHMENT_SHORTCUT_KEY = "a";
/** Height of the fade at the text area's scrolled edges, which the caret stays clear of. */
const COMPOSER_TEXT_FADE_PX = 20;

/** The envelope of a mention in the editor: a NON-editable, empty node, in
 which React carries the real pill (MentionChip). Composing it does not redraw
 so it is not a pill “like” the one in the context — it is the same. */
const MENTION_SLOT_CLASS = "inline-block max-w-full align-baseline";
const SKILL_SLOT_CLASS = MENTION_SLOT_CLASS;

/** What an envelope can say about itself: enough to return it without anything
 other than the DOM (a ⌘Z cancellation can return it well after the fact).
 Every typed target can be mentioned here, as in any editor (MIN-872). */
const MENTION_TYPES: ReadonlySet<string> = new Set(LINK_MENTION_TYPES);

type ActiveSlashQuery = ActiveComposerMenuQuery & {
  node: Text;
  /** Nothing comes before the "/": a CLI only reads a command there. */
  atStart: boolean;
};

/** Reads a composer pill back into its option (exported for tests). */
export function mentionFromNode(node: HTMLElement): MentionOption | null {
  const type = node.dataset.mentionType;
  const id = node.dataset.mentionId;
  const label = node.dataset.mentionLabel;
  if (!id || !label || !type || !MENTION_TYPES.has(type)) return null;
  return {
    type: type as MentionOption["type"],
    id,
    label,
    ...(node.dataset.mentionProjectId ? { projectId: node.dataset.mentionProjectId } : {}),
    ...(node.dataset.mentionSeed ? { avatarSeed: node.dataset.mentionSeed } : {}),
    // `data-mention-icon` carries two things depending on the type, and only one
    // times: the favicon of a project (a URL) or the emoji of a page. An attribute
    // more for the same box would not have clarified anything.
    ...(node.dataset.mentionIcon
      ? type === "page"
        ? { icon: node.dataset.mentionIcon }
        : { iconUrl: node.dataset.mentionIcon }
      : {}),
    ...(node.dataset.mentionColor ? { color: node.dataset.mentionColor } : {}),
    ...(mentionMetaFromAttr(node.dataset.mentionMeta) ? { meta: mentionMetaFromAttr(node.dataset.mentionMeta) } : {}),
    ...(node.dataset.mentionStatus
      ? { status: node.dataset.mentionStatus as MentionOption["status"] }
      : {}),
    // An objective's own status, so its pill shows it instead of the target
    // once inserted, as the suggestion did (MIN-785).
    ...(node.dataset.mentionObjectiveStatus
      ? { objectiveStatus: node.dataset.mentionObjectiveStatus as MentionOption["objectiveStatus"] }
      : {}),
    ...(node.dataset.mentionService ? { mcpService: node.dataset.mentionService } : {}),
  };
}

/**
 * The message a composer's content sends (exported for tests): its text, a
 * typed mention as its link without a name (MIN-872), Numo and a forge login
 * as "@Name", a skill as "/name".
 */
export function composerText(root: HTMLElement): string {
  const parts: string[] = [];

  function walk(node: Node) {
    if (node.nodeType === Node.TEXT_NODE) {
      parts.push(node.textContent || "");
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const element = node as HTMLElement;

      // A typed mention is written as its link, without a name (MIN-872):
      // the bubble renders the live pill, and Numo reads it named for its
      // user. Numo and a forge login stay the "@Name" they are.
      const mentionType = element.dataset.mentionType;
      if (isMentionLinkType(mentionType) && element.dataset.mentionId) {
        parts.push(mentionMarkdown(mentionType, element.dataset.mentionId, "",
          mentionMetaFromAttr(element.dataset.mentionMeta)));
        return;
      }
      if (element.dataset.mentionLabel) {
        parts.push(`@${element.dataset.mentionLabel}`);
        return;
      }

      if (element.dataset.skillName) {
        parts.push(`/${element.dataset.skillName}`);
        return;
      }

      if (element.tagName === "BR") {
        parts.push("\n");
        return;
      }

      if (element.tagName === "DIV" || element.tagName === "P") {
        if (parts.length > 0 && parts[parts.length - 1] !== "\n") {
          parts.push("\n");
        }
        for (const child of element.childNodes) walk(child);
        return;
      }

      for (const child of element.childNodes) walk(child);
    }
  }

  for (const child of root.childNodes) walk(child);
  return parts.join("").trim();
}

/** The composer pill an option becomes (exported for tests). */
/**
 * The composer content for a prompt written with typed mentions: text, and a
 * pill for each mention `optionFor` can name. A day stays its text; any other
 * target reads as `@label`, or `@…` without a name.
 */
export function composerNodesFromMarkdown(
  text: string,
  optionFor: (link: { type: string; id: string; label: string }) => MentionOption | null,
): Node[] {
  return splitMentionLinks(text).map((piece) => {
    if (typeof piece === "string") return document.createTextNode(piece);
    const option = optionFor(piece);
    if (option) return createMentionNode(option);
    return document.createTextNode(piece.type === "date" ? piece.id : `@${piece.label || "…"}`);
  });
}

/** Mention types a filled prompt turns into pills; any other stays text. */
const FILLABLE_MENTION_TYPES: ReadonlySet<string> = new Set([
  "member", "project", "issue", "objective", "page", "pull_request", "routine", "cycle",
]);

export function createMentionNode(option: MentionOption): HTMLSpanElement {
  const pill = document.createElement("span");
  pill.contentEditable = "false";
  pill.dataset.mentionType = option.type;
  pill.dataset.mentionId = option.id;
  if (option.projectId) pill.dataset.mentionProjectId = option.projectId;
  pill.dataset.mentionLabel = option.label;
  if (option.avatarSeed) pill.dataset.mentionSeed = option.avatarSeed;
  const iconAttr = option.iconUrl ?? option.icon;
  if (iconAttr) pill.dataset.mentionIcon = iconAttr;
  if (option.color) pill.dataset.mentionColor = option.color;
  if (option.status) pill.dataset.mentionStatus = option.status;
  if (option.objectiveStatus) pill.dataset.mentionObjectiveStatus = option.objectiveStatus;
  // An MCP server's provider: its logo replaces the plug glyph on the pill.
  if (option.mcpService) pill.dataset.mentionService = option.mcpService;
  const meta = mentionMetaToAttr(option.meta);
  if (meta) pill.dataset.mentionMeta = meta;
  pill.className = MENTION_SLOT_CLASS;
  return pill;
}

/** A date option's identity: its day, time and end. */
function dateOptionKey(option: { id: string; meta?: Record<string, string> }): string {
  return `${option.id}|${option.meta?.time ?? ""}|${option.meta?.end ?? ""}`;
}

function skillFromNode(node: HTMLElement): RepositorySkillSummary | null {
  const path = node.dataset.skillPath;
  const name = node.dataset.skillName;
  const description = node.dataset.skillDescription;
  const source = node.dataset.skillSource as RepositorySkillSummary["source"] | undefined;
  if (!path || !name || description === undefined || !source) return null;
  return { path, name, description, source, ...(node.dataset.skillProjectId ? { projectId: node.dataset.skillProjectId } : {}) };
}

function createSkillNode(skill: RepositorySkillSummary): HTMLSpanElement {
  const pill = document.createElement("span");
  pill.contentEditable = "false";
  pill.dataset.skillPath = skill.path;
  if (skill.projectId) pill.dataset.skillProjectId = skill.projectId;
  pill.dataset.skillName = skill.name;
  pill.dataset.skillDescription = skill.description;
  pill.dataset.skillSource = skill.source;
  pill.className = SKILL_SLOT_CLASS;
  return pill;
}

/**
 * Detached copies of the published drafts, keyed by their serialization. A
 * surface remount restores the composer from these nodes rather than parsing
 * the HTML string again, so the composer has no `innerHTML` sink (Trusted
 * Types). The drafts live in memory only (assistant-composer-context, and
 * the code agent's composers, MIN-1132), and this editor is their only
 * producer, so a snapshot always matches its draft. Each composer keeps one
 * copy, its latest, so Numo's draft and a code conversation's survive each
 * other; the oldest go past {@link DRAFT_SNAPSHOTS_KEPT}.
 */
const draftSnapshots = new Map<string, DocumentFragment>();
const DRAFT_SNAPSHOTS_KEPT = 24;

function keepDraftSnapshot(previous: string | undefined, html: string, nodes: DocumentFragment) {
  if (previous !== undefined) draftSnapshots.delete(previous);
  draftSnapshots.delete(html);
  draftSnapshots.set(html, nodes);
  for (const oldest of draftSnapshots.keys()) {
    if (draftSnapshots.size <= DRAFT_SNAPSHOTS_KEPT) break;
    draftSnapshots.delete(oldest);
  }
}

/** The editor's tokens without their portal-rendered visual children. */
function snapshotDraftNodes(editor: HTMLElement): DocumentFragment {
  const fragment = document.createDocumentFragment();
  fragment.append(...Array.from(editor.cloneNode(true).childNodes));
  for (const token of fragment.querySelectorAll<HTMLElement>(
    "[data-mention-id], [data-skill-path]",
  )) {
    token.replaceChildren();
  }
  return fragment;
}

let placeholderCanvas: CanvasRenderingContext2D | null | undefined;
/** The width of the placeholder on one line, in the editor's font. Infinite
 when it cannot be measured, so the composer stays expanded rather than
 flipping back to a compact row its placeholder overflows. */
function placeholderWidth(text: string, style: CSSStyleDeclaration): number {
  if (!text) return 0;
  if (placeholderCanvas === undefined) {
    try {
      placeholderCanvas = document.createElement("canvas").getContext("2d");
    } catch {
      placeholderCanvas = null;
    }
  }
  if (!placeholderCanvas || !style.font) return Infinity;
  placeholderCanvas.font = style.font;
  return placeholderCanvas.measureText(text).width;
}

function focusContentEditableAtEnd(element: HTMLElement) {
  element.focus();
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.selectNodeContents(element);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
}

export interface ChatInputContextAttachments {
  resources: ResourceLike[];
  pending: PendingResource[];
  onRemove: (resource: ResourceLike) => void;
  onRemovePending: (localId: string) => void;
}

export interface ChatInputProps {
  onSend: (
    message: string,
    attachments: ResourceInput[],
    mentions: AssistantMention[],
    /** Repository skills explicitly attached to this message. */
    skills?: RepositorySkillSummary[],
  ) => void | boolean;
  onAbort?: () => void;
  /**
   * The whole composer is unavailable: no typing, files or dictation. The
   * placeholder is what says why.
   */
  disabled?: boolean;
  isStreaming?: boolean;
  noBorder?: boolean;
  placeholder?: string;
  /**
   * Placed on the outer box of the composer. She has a 12 px gutter
   * (`px-3`) which serves as a click margin in the Numo panel, where nothing
   * no one else gives any. In a column that already has its own — the settings —
   * this gutter shrinks the composition compared to the cards next to it: we
   * cancels it with `px-0` rather than offsetting it with a `-mx-3`, which would
   * overflow the column (MIN-167).
   */
  className?: string;
  /**
   * Hide the attach affordances (file button + drop overlay + paste-to-attach).
   * To place on surfaces where sending does NOT KNOW what to do with a file —
   * agent composers, which talk to a repository and not to a repository
   * attachments. The reception carried him for a long time for another reason
   * (`open({ prompt })` was not relaying files): since opening
   * carries them, he no longer carries it.
   */
  hideAttach?: boolean;
  /**
   * What the file picker offers: Numo's readable types by default, `null` for
   * any file (a coding agent reads a file from its path, whatever its type).
   */
  attachAccept?: string | null;
  /** A line under "Add files" that states the host's limits. */
  attachHint?: string;
  /**
   * Context row placed at the top of the composer, above the text. A render
   * function receives the current uploads so the host can merge every context
   * item into one adaptive row.
   */
  contextSlot?:
    | ReactNode
    | ((attachments: ChatInputContextAttachments) => ReactNode);
  /**
   * Place the context row in a banner behind the top of the composer.
   * The agent's conversations bring together the choices which determine his
   * work space (project, environment and branch), without stealing space
   * to the area where you write.
   */
  contextPlacement?: "inside" | "above";
  /**
   * Entities cited by “@” in the text. Empty/absent = no
   * mentions at all (the composers excluding Numo). The list may come later
   * hit: `onMentionQuery` notifies the host as soon as a mention is typed, which
   * let him charge it at that moment and not before.
   */
  mentionables?: MentionOption[];
  onMentionQuery?: (active: boolean) => void;
  /** Adds a mentionable entity to Numo's pinned context. When provided, the
   * left-side add button combines this flat picker with file upload. */
  onAddContext?: (item: AssistantPinnedContext) => void;
  /**
   * Agent Skills discovered in the active project's linked repository, offered
   * by the “/” menu. Absent = no slash menu at all (composers outside the Numo
   * shell).
   */
  skills?: RepositorySkillSummary[];
  /**
   * The CLI commands of a code conversation, offered by the "/" menu at the
   * start of a message and written as is (`/compact `). Absent = none.
   */
  commands?: readonly ComposerCommand[];
  /** Loads the selected skill instructions only when its badge is opened. */
  loadSkill?: (
    skill: RepositorySkillSummary,
  ) => Promise<RepositorySkill | null>;
  /**
   * Text to seed the editor with on mount (caret placed at the end, ready to
   * edit). Used by the agent launch composer to pre-write "Work on MIN-42".
   * One-shot: only read once when the composer mounts.
   */
  initialValue?: string;
  /** In-memory HTML snapshot used to move one draft between Numo surfaces. */
  draftHtml?: string;
  onDraftHtmlChange?: (html: string) => void;
  /** The message says enough without a word: an attached workflow (MIN-1284). */
  allowEmpty?: boolean;
  /** Reports whether the composer holds no text, e.g. to hide suggestions. */
  onEmptyChange?: (empty: boolean) => void;
  /** Focus a restored draft at its end, ready to continue writing. */
  restoreCaretAtEnd?: boolean;
  /** Shared upload queue paired with the retained Numo draft. */
  attachmentUploads?: AttachmentUploads;
  /**
   * During a response in progress (`isStreaming`), authorizes SEND: the Stop button
   * only appears if the input is empty; as soon as you type, it becomes a button
   * d'envoi. L'agent conversationnel l'active (envoyer = interrompre + steerer en
   * priority). Default: off (Numo cat keeps Stop as long as it generates).
   */
  sendWhileStreaming?: boolean;
  /**
   * Other ways to send a message typed during a response in progress
   * (`sendWhileStreaming`): the send button splits, and its menu lists them.
   * The code agent offers "send once it has finished" here.
   */
  alternateSends?: ReadonlyArray<{ key: string; label: string; onSend: (text: string, attachments: ResourceInput[]) => void }>;
  /**
   * Sends without leaving this composer, on ⌘/Ctrl + Enter (or with Shift where
   * ⌘/Ctrl + Enter is already the send key): a new code agent conversation
   * starts behind it (MIN-1333). The send button's tooltip shows it.
   */
  backgroundSend?: { label: string; onSend: (text: string, attachments: ResourceInput[]) => void };
  /** What the send button does during a response in progress, as its tooltip says; "Send" by default. */
  streamingSendLabel?: string;
  /**
   * ONLY blocks sending (free entry, inert entry): the button becomes
   * an inactive chip carrying `sendDisabledTooltip`, which explains what to do
   * First of all. The launch composer uses it as long as no project is
   * choisi.
   */
  sendDisabled?: boolean;
  sendDisabledTooltip?: string;
  /**
   * `false`: an empty composer does not take the focus when it mounts. A
   * page that is more than its composer (the Routines home, MIN-983) leaves
   * the keyboard to the user.
   */
  autoFocus?: boolean;
}

export interface ChatInputHandle {
  fill: (text: string) => void;
  /** Append text after the content, pills kept, caret at the end (type-ahead). */
  append: (text: string) => void;
  /** Put the caret at the end of the composer, leaving its text as it is. */
  focus: () => void;
  /** Send what the composer holds, as its send button does: nothing while it is empty or cannot send. */
  submit: () => void;
}

export const ChatInput = forwardRef<ChatInputHandle, ChatInputProps>(
  function ChatInput(
    {
      onSend,
      onAbort,
      disabled,
      isStreaming,
      noBorder,
      placeholder,
      className,
      hideAttach = false,
      attachAccept = ACCEPT,
      attachHint,
      contextSlot,
      contextPlacement = "inside",
      mentionables,
      onMentionQuery,
      onAddContext,
      skills,
      commands,
      allowEmpty = false,
      loadSkill,
      initialValue,
      draftHtml,
      onDraftHtmlChange,
      onEmptyChange,
      restoreCaretAtEnd = false,
      attachmentUploads,
      sendWhileStreaming,
      alternateSends,
      backgroundSend,
      streamingSendLabel,
      sendDisabled,
      sendDisabledTooltip,
      autoFocus = true,
    },
    ref
  ) {
    const t = useTranslations("Assistant");
    const isSend = useIsSendShortcut();
    const enterSends = useEnterSends();
    const modKey = useModKey();
    const tAttach = useTranslations("Resources");
    const tPicker = useTranslations("Picker");
    const mentionSectionLabel = useMentionSectionLabel();
    const locale = useLocale();
    const weekStart = useWeekStart();
    const effectivePlaceholder = placeholder ?? t("inputPlaceholder");
    const editorRef = useRef<HTMLDivElement>(null);
    // A long message scrolls inside the field: its hidden lines fade at the
    // edge they are behind, like every other scroller of the app.
    const { ref: textScrollRef, scrollProps: textScrollProps } = useScrollFade<HTMLDivElement>(
      "y",
      `${COMPOSER_TEXT_FADE_PX}px`,
    );
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [addMenuOpen, setAddMenuOpen] = useState(false);
    const [addMenuQuery, setAddMenuQuery] = useState("");
    const [addMenuContainer, setAddMenuContainer] = useState<HTMLElement | null>(
      null,
    );
    const [isEmpty, setIsEmpty] = useState(true);
    useEffect(() => {
      onEmptyChange?.(isEmpty);
    }, [isEmpty, onEmptyChange]);
    const { user } = useAuth();
    const userId = user?.id;
    const localUploads = useAttachmentUploads(() => `chat/${userId}`, { max: MAX_CHAT_ATTACHMENTS });
    const uploads = attachmentUploads ?? localUploads;
    const publishedDraftRef = useRef<string | undefined>(undefined);
    const publishDraft = useCallback(() => {
      const html = editorRef.current ? assistantDraftHtml(editorRef.current) : "";
      // Only a kept draft needs its nodes back on a remount.
      if (onDraftHtmlChange && editorRef.current) {
        keepDraftSnapshot(publishedDraftRef.current, html, snapshotDraftNodes(editorRef.current));
      }
      publishedDraftRef.current = html;
      onDraftHtmlChange?.(html);
    }, [onDraftHtmlChange]);
    const uploadedResources = uploads.pending.filter(
      (entry) => entry.status === "done",
    );
    const removeUploadedResource = useCallback(
      (resource: ResourceLike) => {
        const match = uploads.pending.find(
          (entry) => entry.storage_path === resource.storage_path,
        );
        if (match) uploads.remove(match.localId);
      },
      [uploads],
    );
    const contextAttachments: ChatInputContextAttachments = {
      resources: uploadedResources,
      pending: uploads.pending,
      onRemove: removeUploadedResource,
      onRemovePending: uploads.remove,
    };
    const mergedContext =
      typeof contextSlot === "function"
        ? contextSlot(contextAttachments)
        : contextSlot;
    const contextIncludesAttachments = typeof contextSlot === "function";
    const standaloneAttachmentItems: AdaptiveContextItem[] = [
      ...uploadedResources.map((resource) => ({
        key: `resource:${resource.localId}`,
        render: () => (
          <ResourcePills
            radius="md"
            // One line shared with the context chips: the compact form.
            variant="pill"
            className="flex-nowrap"
            pillClassName="shadow-none"
            resources={[resource]}
            draft
            onRemove={removeUploadedResource}
          />
        ),
      })),
      ...uploads.pending
        .filter((resource) => resource.status === "uploading")
        .map((resource) => ({
          key: `pending:${resource.localId}`,
          render: () => (
            <ResourcePills
              radius="md"
              // One line shared with the context chips: the compact form.
              variant="pill"
              className="flex-nowrap"
              pillClassName="shadow-none"
              pending={[resource]}
              onRemovePending={uploads.remove}
            />
          ),
        })),
    ];
    // The agent accepts a message that steers it while it works
    // (`sendWhileStreaming`): its files must remain reachable in this
    // same case. The Numo cat keeps its button hidden as long as it generates.
    const canAttach = !hideAttach && (!isStreaming || !!sendWhileStreaming);
    const hasMentionMenu = mentionables !== undefined || !!onAddContext;
    const hasSkillMenu = skills !== undefined;
    const canAdd = canAttach || !!onAddContext || hasSkillMenu;
    const drop = useFileDrop((files) => {
      if (userId) uploads.addFiles(files);
    });

    const addMenuAnchorRef = useCallback((node: HTMLDivElement | null) => {
      setAddMenuContainer(
        node
          ? (node.closest('[data-slot="sheet-content"]') as HTMLElement | null)
          : null,
      );
    }, []);

    const handleAddMenuOpenChange = useCallback(
      (open: boolean) => {
        setAddMenuOpen(open);
        if (open) onMentionQuery?.(true);
        else setAddMenuQuery("");
      },
      [onMentionQuery],
    );

    const addContextTextOptions = useMemo(
      () => filterMentionItems(mentionables ?? [], addMenuQuery),
      [addMenuQuery, mentionables],
    );
    // Issues found by meaning (MIN-718), after the text matches.
    const { options: addContextOptions, status: addContextSemanticStatus } = useSemanticMentions(
      addContextTextOptions,
      mentionables ?? [],
      addMenuQuery,
      addMenuOpen,
    );
    // Thousands of targets: their rows mount in batches as the list scrolls.
    const { limit: addContextLimit, grow: growAddContext } = useGrowingLimit(`${addMenuOpen}:${addMenuQuery}`);
    const { shown: addContextSections, semantic: addContextSemantic, more: moreAddContext } = useMemo(() => {
      const found = addContextOptions.filter((option) => !option.semantic);
      const more = found.length > addContextLimit;
      return {
        shown: takeSections(sectionedMentions(found).sections, addContextLimit),
        // Listed last: they wait for the text matches above them.
        semantic: more ? [] : addContextOptions.filter((option) => option.semantic),
        more,
      };
    }, [addContextOptions, addContextLimit]);

    const handleAttachShortcut = useCallback(
      (e: React.KeyboardEvent) => {
        if (
          !canAttach ||
          disabled ||
          !userId ||
          !matchesModShiftCombo(e, ATTACHMENT_SHORTCUT_KEY)
        ) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        setAddMenuOpen(false);
        setAddMenuQuery("");
        fileInputRef.current?.click();
      },
      [canAttach, disabled, userId],
    );

    const serializeContent = useCallback(
      (): string => (editorRef.current ? composerText(editorRef.current) : ""),
      [],
    );

    const clearEditor = useCallback(() => {
      if (editorRef.current) {
        editorRef.current.replaceChildren();
        setIsEmpty(true);
        setMentionSlots([]);
        setSkillSlots([]);
        setSlashQuery(null);
        if (publishedDraftRef.current) draftSnapshots.delete(publishedDraftRef.current);
        publishedDraftRef.current = "";
        onDraftHtmlChange?.("");
      }
    }, [onDraftHtmlChange]);

    // ── Mentions « @ » ──────────────────────────────────────────────
    // The request is read in the TEXT NODE under the caret: it is the only
    // place where “@something” is still being written. THE
    // mentions already asked are <span contenteditable=false> — the caret does not
    // do not fit in, they disappear as a whole, and they therefore cannot
    // not be read back as a current query.
    const [mentionQuery, setMentionQuery] = useState<string | null>(null);
    const [mentionIndex, setMentionIndex] = useState(0);
    // The envelopes present in the editor, reread FROM THE DOM: it’s him
    // which is authentic (a ⌘Z cancellation returns a node that React was no longer following).
    const [mentionSlots, setMentionSlots] = useState<
      Array<{ el: HTMLElement; option: MentionOption }>
    >([]);
    // `insertMention` precedes `placeSkill`: it reaches it through this ref.
    const placeSkillRef = useRef<
      ((skill: RepositorySkillSummary, at?: Pick<ActiveSlashQuery, "node" | "start" | "end">) => void) | null
    >(null);
    const [skillSlots, setSkillSlots] = useState<
      Array<{ el: HTMLElement; skill: RepositorySkillSummary }>
    >([]);
    const [previewSkill, setPreviewSkill] =
      useState<RepositorySkillSummary | null>(null);

    const syncMentionSlots = useCallback(() => {
      const el = editorRef.current;
      const found = el
        ? [...el.querySelectorAll<HTMLElement>("[data-mention-id]")]
        : [];
      setMentionSlots((prev) => {
        const unchanged =
          prev.length === found.length && prev.every((s, i) => s.el === found[i]);
        if (unchanged) return prev;
        return found
          .map((node) => ({ el: node, option: mentionFromNode(node) }))
          .filter((s): s is { el: HTMLElement; option: MentionOption } => !!s.option);
      });
    }, []);

    const syncSkillSlots = useCallback(() => {
      const el = editorRef.current;
      const found = el
        ? [...el.querySelectorAll<HTMLElement>("[data-skill-path]")]
        : [];
      setSkillSlots((prev) => {
        const unchanged =
          prev.length === found.length &&
          prev.every((slot, index) => slot.el === found[index]);
        if (unchanged) return prev;
        return found
          .map((node) => ({ el: node, skill: skillFromNode(node) }))
          .filter(
            (slot): slot is { el: HTMLElement; skill: RepositorySkillSummary } =>
              slot.skill !== null,
          );
      });
    }, []);

    const readMention = useCallback((): {
      node: Text;
      start: number;
      end: number;
      query: string;
    } | null => {
      const el = editorRef.current;
      const sel = window.getSelection();
      if (!el || !sel || !sel.isCollapsed) return null;
      const node = sel.anchorNode;
      if (!node || node.nodeType !== Node.TEXT_NODE) return null;
      if (!el.contains(node)) return null;
      const end = sel.anchorOffset;
      const before = (node.textContent ?? "").slice(0, end);
      const match = findActiveMentionQuery(before);
      if (!match) return null;
      return {
        node: node as Text,
        start: match.start,
        end,
        query: match.query,
      };
    }, []);

    // The repository's skills are mentioned with "@" (MIN-872), as on every
    // other surface; a picked one becomes the skill pill the message carries.
    const skillMentionables = useMemo<MentionOption[]>(() => {
      if (skillSlots.length >= MAX_SELECTED_SKILLS) return [];
      const selected = new Set(skillSlots.map((slot) => repositorySkillKey(slot.skill)));
      return (skills ?? [])
        .filter((skill) => !selected.has(repositorySkillKey(skill)))
        .map((skill) => ({
          type: "skill" as const,
          id: repositorySkillKey(skill),
          label: skill.name,
          detail: skill.description,
          keywords: [skill.path],
        }));
    }, [skills, skillSlots]);
    const mentionTextOptions = useMemo(
      () =>
        mentionQuery === null || (!mentionables?.length && !skillMentionables.length)
          ? []
          : (() => {
            const found = filterMentions([...(mentionables ?? []), ...skillMentionables], mentionQuery);
            // Dates come from the query itself, as in every editor (MIN-872),
            // first when the query clearly is one.
            // A date Numo cited is already listed above (MIN-969).
            const cited = new Set(found.flatMap((option) => (option.type === "date" ? [dateOptionKey(option)] : [])));
            const dates = dateMentionOptions(mentionQuery, locale, new Date(), undefined, weekStart)
              .filter((option) => !cited.has(dateOptionKey(option)));
            return withDateMentions(found, dates, datesFirst(mentionQuery, locale));
          })(),
      [mentionQuery, mentionables, skillMentionables, locale, weekStart],
    );
    // Issues found by meaning (MIN-718): appended last, and the highlight
    // resets on the query only, so a late answer never moves it.
    const { options: foundMentionOptions, status: mentionSemanticStatus } = useSemanticMentions(
      mentionTextOptions,
      mentionables ?? [],
      mentionQuery ?? "",
      mentionQuery !== null,
    );
    // In the order the list shows them, section by section: the keyboard
    // walks this order, and the index after the last one is “Close menu”.
    const { ordered: mentionOptions, sections: mentionSections } = useMemo(
      () => sectionedMentions(foundMentionOptions),
      [foundMentionOptions],
    );
    // The list also stays open while a search by meaning runs, so a
    // description with no text match does not leave the caret silent; once
    // it answers with nothing, the list closes like any query with no match.
    const mentionOpen = mentionOptions.length > 0 || mentionSemanticStatus === "searching";
    // -1 until the arrows move: the first option then, or nothing at all when
    // only the status row shows, so Enter keeps its own meaning there.
    const activeMention =
      mentionIndex < 0
        ? mentionOptions.length > 0 ? 0 : -1
        : Math.min(mentionIndex, mentionOptions.length);

    // The passage “we type a mention” ↔ “we type no more” indicates a
    // once to the host (it uses it to load the list at the right time):
    // hence the mirror, rather than a hidden effect in a state updater.
    const mentionActiveRef = useRef(false);
    const refreshMention = useCallback(() => {
      const next = readMention()?.query ?? null;
      setMentionQuery((prev) => (prev === next ? prev : next));
      const active = next !== null;
      if (mentionActiveRef.current !== active) {
        mentionActiveRef.current = active;
        onMentionQuery?.(active);
      }
    }, [readMention, onMentionQuery]);

    // The request changes → we start from the first suggestion.
    useEffect(() => setMentionIndex(-1), [mentionQuery]);

    // Escape and “Close menu”: the list closes, the typed “@…” stays text,
    // and the next character typed reads it again.
    const closeMentionMenu = useCallback(() => {
      setMentionQuery(null);
      mentionActiveRef.current = false;
      onMentionQuery?.(false);
    }, [onMentionQuery]);

    const insertMention = useCallback(
      (option: MentionOption) => {
        const found = readMention();
        const el = editorRef.current;
        if (!found || !el) return;
        if (option.type === "skill") {
          const skill = skills?.find((candidate) => repositorySkillKey(candidate) === option.id);
          if (skill) placeSkillRef.current?.(skill, found);
          setMentionQuery(null);
          mentionActiveRef.current = false;
          onMentionQuery?.(false);
          return;
        }
        const range = document.createRange();
        range.setStart(found.node, found.start);
        range.setEnd(found.node, found.end);
        range.deleteContents();

        const pill = createMentionNode(option);
        range.insertNode(pill);

        // Unbreakable space after the pill: without it, the caret finds itself
        // stuck to an uneditable node and the next keystroke goes wrong.
        const space = document.createTextNode(" ");
        pill.after(space);

        const sel = window.getSelection();
        if (sel) {
          const after = document.createRange();
          after.setStart(space, 1);
          after.collapse(true);
          sel.removeAllRanges();
          sel.addRange(after);
        }
        el.focus();
        setMentionQuery(null);
        mentionActiveRef.current = false;
        onMentionQuery?.(false);
        setIsEmpty(false);
        syncMentionSlots();
        publishDraft();
      },
      [readMention, onMentionQuery, publishDraft, syncMentionSlots],
    );

    const addContextOption = useCallback(
      (option: MentionOption) => {
        // Only these kinds can be pinned as the conversation's context. Every
        // other one the menu lists (an MCP server, a skill, an attachment, a
        // forge account…) goes into the message as a mention, as "@" would
        // place it: picking it must never do nothing.
        const kind = option.type;
        if (
          onAddContext &&
          (kind === "member" ||
            kind === "project" ||
            kind === "issue" ||
            kind === "objective" ||
            kind === "page")
        ) {
          onAddContext({
            kind,
            id: option.id,
            label: option.label,
            ...(option.projectId ? { projectId: option.projectId } : {}),
            ...(option.detail ? { detail: option.detail } : {}),
            ...(option.avatarSeed ? { avatarSeed: option.avatarSeed } : {}),
            ...(option.color !== undefined ? { color: option.color } : {}),
            ...(option.icon !== undefined ? { icon: option.icon } : {}),
          });
        } else {
          const el = editorRef.current;
          if (!el) return;
          const current = el.textContent ?? "";
          if (current && !/[\s ]$/.test(current)) {
            el.appendChild(document.createTextNode(" "));
          }
          const pill = createMentionNode(option);
          const space = document.createTextNode(" ");
          el.append(pill, space);

          const selection = window.getSelection();
          if (selection) {
            const range = document.createRange();
            range.setStart(space, 1);
            range.collapse(true);
            selection.removeAllRanges();
            selection.addRange(range);
          }
          el.focus();
          setIsEmpty(false);
          syncMentionSlots();
        }
        setAddMenuOpen(false);
        setAddMenuQuery("");
        publishDraft();
      },
      [onAddContext, publishDraft, syncMentionSlots],
    );

    const availableSkills = useMemo(() => {
      if (skillSlots.length >= MAX_SELECTED_SKILLS) return [];
      const selected = new Set(skillSlots.map((slot) => repositorySkillKey(slot.skill)));
      return (skills ?? []).filter((skill) => !selected.has(repositorySkillKey(skill)));
    }, [skillSlots, skills]);

    const addMenuSkillOptions = useMemo(
      () =>
        filterSlashOptions(
          repositorySkillOptions(availableSkills),
          addMenuQuery,
        ),
      [addMenuQuery, availableSkills],
    );

    const placeSkill = useCallback(
      (
        skill: RepositorySkillSummary,
        activeQuery?: Pick<ActiveSlashQuery, "node" | "start" | "end">,
      ) => {
        const el = editorRef.current;
        if (!el) return;
        const alreadySelected = [
          ...el.querySelectorAll<HTMLElement>("[data-skill-path]"),
        ].some((node) => node.dataset.skillPath === skill.path && node.dataset.skillProjectId === skill.projectId);
        if (alreadySelected) {
          setAddMenuOpen(false);
          setAddMenuQuery("");
          return;
        }
        if (
          el.querySelectorAll("[data-skill-path]").length >= MAX_SELECTED_SKILLS
        ) {
          return;
        }
        const pill = createSkillNode(skill);
        const space = document.createTextNode(" ");
        if (activeQuery) {
          const range = document.createRange();
          range.setStart(activeQuery.node, activeQuery.start);
          range.setEnd(activeQuery.node, activeQuery.end);
          range.deleteContents();
          range.insertNode(pill);
          pill.after(space);
        } else {
          const current = el.textContent ?? "";
          if (current && !/[\s ]$/.test(current)) {
            el.appendChild(document.createTextNode(" "));
          }
          el.append(pill, space);
        }
        const selection = window.getSelection();
        if (selection) {
          const range = document.createRange();
          range.setStart(space, 1);
          range.collapse(true);
          selection.removeAllRanges();
          selection.addRange(range);
        }
        el.focus();
        setIsEmpty(false);
        setSlashQuery(null);
        setAddMenuOpen(false);
        setAddMenuQuery("");
        syncSkillSlots();
        publishDraft();
      },
      [publishDraft, syncSkillSlots],
    );
    placeSkillRef.current = placeSkill;


    const collectSkills = useCallback((): RepositorySkillSummary[] => {
      const el = editorRef.current;
      if (!el) return [];
      const seen = new Set<string>();
      const selected: RepositorySkillSummary[] = [];
      for (const node of el.querySelectorAll<HTMLElement>("[data-skill-path]")) {
        const skill = skillFromNode(node);
        if (!skill || seen.has(repositorySkillKey(skill))) continue;
        seen.add(repositorySkillKey(skill));
        selected.push(skill);
      }
      return selected;
    }, []);

    // ── Inline skills “/” ───────────────────────────────────────────
    // Skills follow the mention contract: read the query in the text node under
    // the caret and replace only that fragment.
    const [slashQuery, setSlashQuery] = useState<ActiveSlashQuery | null>(null);
    const [slashIndex, setSlashIndex] = useState(0);

    const readSlash = useCallback((): ActiveSlashQuery | null => {
      if (skills === undefined && commands === undefined) return null;
      const el = editorRef.current;
      const selection = window.getSelection();
      if (!el || !selection || !selection.isCollapsed) return null;
      const node = selection.anchorNode;
      if (!node || node.nodeType !== Node.TEXT_NODE || !el.contains(node)) return null;
      const end = selection.anchorOffset;
      const before = (node.textContent ?? "").slice(0, end);
      const trigger = findActiveComposerMenuQuery(before);
      if (!trigger) return null;
      const lead = document.createRange();
      lead.setStart(el, 0);
      lead.setEnd(node, trigger.start);
      return { ...trigger, node: node as Text, atStart: !lead.toString().trim() };
    }, [skills, commands]);

    // Reread on typing only: Escape closes the menu, and it does not reopen
    // only at the next character typed — not at the slightest movement of the caret.
    const refreshSlash = useCallback(() => {
      const next = readSlash();
      setSlashQuery((prev) =>
        prev?.node === next?.node &&
        prev?.prefix === next?.prefix &&
        prev?.query === next?.query &&
        prev?.start === next?.start &&
        prev?.end === next?.end
          ? prev
          : next,
      );
    }, [readSlash]);

    const slashOptions = useMemo(
      () =>
        slashQuery === null
          ? []
          : [
              ...(slashQuery.atStart && commands
                ? composerCommandOptions(filterComposerCommands(commands, slashQuery.query))
                : []),
              ...filterSlashOptions(
                repositorySkillOptions(availableSkills),
                slashQuery.query,
              ),
            ],
      [slashQuery, availableSkills, commands],
    );
    const slashOpen = slashOptions.length > 0;
    // Escape in an open menu closes that menu, never the panel around the
    // composer (lib/escape-layers.ts).
    useEscapeLayer(slashOpen, () => setSlashQuery(null));
    useEscapeLayer(mentionOpen, closeMentionMenu);

    // The mention and "/" menus open where the text is typed, as in the
    // shared editor: just above the caret's line, starting at the caret,
    // kept inside the composer. Measured whenever the query changes, since
    // the caret moves with it. No caret box (a fresh empty line): the menus
    // keep their place at the composer's left edge.
    const rootRef = useRef<HTMLDivElement>(null);
    const [caretAnchor, setCaretAnchor] = useState<{ left: number; bottom: number } | null>(null);
    const menusOpenRef = useRef(false);
    menusOpenRef.current = mentionOpen || slashOpen;
    const measureCaretAnchor = useCallback(() => {
      if (!menusOpenRef.current) return;
      const root = rootRef.current;
      const selection = window.getSelection();
      const rect = selection?.rangeCount ? selection.getRangeAt(0).getBoundingClientRect() : null;
      if (!root || !rect || rect.height === 0) {
        setCaretAnchor(null);
        return;
      }
      const box = root.getBoundingClientRect();
      const next = { left: rect.left - box.left, bottom: box.bottom - rect.top };
      setCaretAnchor((previous) =>
        previous && previous.left === next.left && previous.bottom === next.bottom ? previous : next,
      );
    }, []);
    useLayoutEffect(() => {
      measureCaretAnchor();
    }, [mentionOpen, slashOpen, mentionQuery, slashQuery, measureCaretAnchor]);
    const menuPlacement = (width: string): CSSProperties | undefined =>
      caretAnchor
        ? {
            left: `clamp(0.75rem, ${caretAnchor.left}px, calc(100% - ${width} - 0.75rem))`,
            bottom: caretAnchor.bottom,
          }
        : undefined;

    // Compact by default, one row: "+", the text, then the model, the mic and
    // send (MIN-827). Context pills and attachments sit in their own row above
    // it without changing it. The text takes its own row above the controls as
    // soon as it wraps or holds a line break, and folds back only once its
    // single line fits the compact row again, so it never flips at the
    // boundary. The surface's height follows its content
    // through a transition, which CSS alone cannot do from `auto` to `auto`.
    const composerGridRef = useRef<HTMLDivElement>(null);
    /** The text area's cap (`max-h-[180px]`): beyond it, the text scrolls. */
    const COMPOSER_TEXT_MAX_HEIGHT = 180;
    const leadControlsRef = useRef<HTMLDivElement>(null);
    const trailControlsRef = useRef<HTMLDivElement>(null);
    const surfaceTopRef = useRef<HTMLDivElement>(null);
    const [textWraps, setTextWraps] = useState(false);
    const [surfaceHeight, setSurfaceHeight] = useState<number | null>(null);
    const expandedLayout = textWraps;
    const expandedLayoutRef = useRef(expandedLayout);
    expandedLayoutRef.current = expandedLayout;
    // What the compact row takes from the grid's width besides the text and
    // the controls (gaps and paddings), measured while compact. Folding back
    // compares the text with exactly the room it wrapped in, minus the
    // controls as they are NOW: an estimate wider than that room let the two
    // layouts disagree, and room recorded with other controls (Stop while
    // Numo replies) kept the composer expanded once they shrank.
    const compactGapsRef = useRef<number | null>(null);
    const [foldGuard] = useState(createFoldGuard);
    const controlsWidth = () =>
      (leadControlsRef.current?.offsetWidth ?? 0) + (trailControlsRef.current?.offsetWidth ?? 0);
    const measureComposerLayout = useCallback(() => {
      const editor = editorRef.current;
      const grid = composerGridRef.current;
      // A hidden composer (a closed panel) has nothing to measure.
      if (!editor || !grid || grid.clientWidth === 0) return;
      const style = getComputedStyle(editor);
      const lineHeight = parseFloat(style.lineHeight) || 22;
      const multiLine = editor.scrollHeight > lineHeight * 1.5;
      if (!expandedLayoutRef.current) {
        const textRoom =
          editor.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
        compactGapsRef.current = grid.clientWidth - textRoom - controlsWidth();
        foldGuard.row(multiLine);
        setTextWraps(multiLine);
        return;
      }
      // An empty composer shows its placeholder, which expands it like text
      // when it does not fit the compact row; a range over the empty editor
      // would measure nothing and fold it back.
      const empty = editor.childNodes.length === 0;
      const range = document.createRange();
      range.selectNodeContents(editor);
      const textWidth = empty
        ? placeholderWidth(editor.getAttribute("aria-placeholder") ?? "", style)
        : range.getBoundingClientRect().width;
      const controls = controlsWidth();
      const compactRoom = grid.clientWidth - controls - (compactGapsRef.current ?? 24);
      const text = empty ? editor.getAttribute("aria-placeholder") : editor.textContent;
      setTextWraps(foldGuard.card(
        multiLine || textWidth > compactRoom - 1,
        `${grid.clientWidth}:${controls}:${text}`,
      ));
    }, [foldGuard]);
    useEffect(() => {
      const editor = editorRef.current;
      const top = surfaceTopRef.current;
      const grid = composerGridRef.current;
      if (!editor || !top || !grid) return;
      // Text filled or cleared from outside (dictation, a draft, a send)
      // changes the editor's size without an input event.
      const editorObserver = new ResizeObserver(() => measureComposerLayout());
      editorObserver.observe(editor);
      // The controls change width on their own (Stop gives way to Send when
      // a reply ends): the room they leave the text is weighed again.
      for (const controls of [leadControlsRef.current, trailControlsRef.current]) {
        if (controls) editorObserver.observe(controls);
      }
      // The natural height, from what keeps its own size whatever height the
      // surface is animating through: the context row, the text (capped like
      // its scroll area) and the controls. The grid itself stretches.
      const contentObserver = new ResizeObserver(() => measureSurfaceRef.current());
      contentObserver.observe(top);
      contentObserver.observe(editor);
      for (const controls of [leadControlsRef.current, trailControlsRef.current]) {
        if (controls) contentObserver.observe(controls);
      }
      return () => {
        editorObserver.disconnect();
        contentObserver.disconnect();
      };
    }, [measureComposerLayout]);
    useLayoutEffect(() => {
      measureComposerLayout();
    }, [expandedLayout, isEmpty, measureComposerLayout]);
    const measureSurfaceRef = useRef(() => {});
    measureSurfaceRef.current = () => {
      const top = surfaceTopRef.current;
      const editor = editorRef.current;
      // The text's scroll area, whose paddings frame it.
      const text = editor?.parentElement;
      if (!top || !editor || !text) return;
      const style = getComputedStyle(text);
      const textHeight = Math.min(
        COMPOSER_TEXT_MAX_HEIGHT,
        editor.offsetHeight + (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0),
      );
      const controls = Math.max(
        leadControlsRef.current?.offsetHeight ?? 0,
        trailControlsRef.current?.offsetHeight ?? 0,
      );
      const grid = expandedLayoutRef.current ? textHeight + controls : Math.max(textHeight, controls);
      setSurfaceHeight(top.offsetHeight + grid);
    };
    // The paddings change with the layout: weigh the height again.
    useLayoutEffect(() => {
      measureSurfaceRef.current();
    }, [expandedLayout]);
    // The caret moves when the layout switches and while the height animates:
    // an open menu follows it, then settles once the transition ends.
    useLayoutEffect(() => {
      measureCaretAnchor();
    }, [expandedLayout, surfaceHeight, measureCaretAnchor]);
    const activeSlash = Math.min(
      slashIndex,
      Math.max(0, slashOptions.length - 1),
    );

    // The query changes → we start from the first skill.
    useEffect(() => setSlashIndex(0), [slashQuery]);

    const insertSlashOption = useCallback(
      (option: SlashOption) => {
        const activeQuery = readSlash();
        if (!activeQuery) return;
        if (option.skill) {
          placeSkill(option.skill, activeQuery);
          return;
        }
        if (!option.command && !option.onSelect) return;
        const range = document.createRange();
        range.setStart(activeQuery.node, activeQuery.start);
        range.setEnd(activeQuery.node, activeQuery.end);
        range.deleteContents();
        if (option.onSelect) {
          editorRef.current?.focus();
          setIsEmpty(!editorRef.current?.textContent?.trim());
          setSlashQuery(null);
          publishDraft();
          option.onSelect();
          return;
        }
        // Plain text: the CLI reads the command where it was typed.
        const typed = document.createTextNode(`/${option.command} `);
        range.insertNode(typed);
        const selection = window.getSelection();
        if (selection) {
          const caret = document.createRange();
          caret.setStart(typed, typed.length);
          caret.collapse(true);
          selection.removeAllRanges();
          selection.addRange(caret);
        }
        editorRef.current?.focus();
        setIsEmpty(false);
        setSlashQuery(null);
        publishDraft();
      },
      [placeSkill, readSlash, publishDraft],
    );

    const submitWith = useCallback((send: typeof onSend) => {
      const value = serializeContent();
      if ((!value && !allowEmpty) || disabled || sendDisabled || uploads.uploading) return;
      // Read before the editor empties, which drops its focus.
      const editor = editorRef.current;
      const hadFocus = !!editor && editor.contains(document.activeElement);
      const accepted = send(
        value,
        uploads.inputs,
        // Mentions travel in the text as typed links (MIN-872).
        [],
        collectSkills(),
      );
      if (accepted === false) return;
      // A message sent to Numo ticks lightly in the mobile app (MIN-959): it
      // happens often, and the stronger pattern felt heavy for it.
      haptic("selection");
      clearEditor();
      uploads.clear();
      // The caret remains in the composer after sending. Without that the focus escapes
      // (emptying a contentEditable loses it; clicking Send focuses a button which
      // disappears just after), and in the Numo panel the FocusScope of the Sheet the
      // repatriated to the shell — hence a halo of focus around the panel.
      // On a touch screen, only when the field had it: focusing it opens the
      // keyboard, and a message sent with the keyboard down must leave it
      // down (MIN-959). Send keeps the field's focus when pressed
      // (lib/keep-field-focus.ts), so typing then sending keeps the keyboard.
      const touch = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
      if (hadFocus || !touch) editorRef.current?.focus();
      setMentionQuery(null);
    }, [
      serializeContent,
      allowEmpty,
      disabled,
      sendDisabled,
      clearEditor,
      uploads,
      collectSkills,
    ]);
    const handleSubmit = useCallback(() => submitWith(onSend), [submitWith, onSend]);
    const splitSend = isStreaming && !!alternateSends?.length;
    const sendLabel = (splitSend && streamingSendLabel) || t("send");

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent) => {
        // Keys an IME handles (Enter confirms a candidate, the arrows move
        // between candidates) belong to the input method, not to the menus
        // or the send shortcut.
        if (isImeComposing(e)) return;
        if (
          e.key === "Backspace" &&
          editorRef.current &&
          deleteComposerTokenBeforeCaret(
            editorRef.current,
            window.getSelection(),
            "[data-skill-path]",
          )
        ) {
          e.preventDefault();
          setSlashQuery(null);
          setIsEmpty(!editorRef.current.textContent?.trim());
          syncSkillSlots();
          publishDraft();
          return;
        }
        // Open slash menu: same keyboard contract as the list of mentions.
        if (slashOpen) {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const n = slashOptions.length;
            // One section: ⌘ and an arrow go to its first or last row.
            if (e.metaKey || e.ctrlKey) {
              setSlashIndex(e.key === "ArrowDown" ? n - 1 : 0);
              return;
            }
            setSlashIndex((i) => {
              const from = Math.min(i, n - 1);
              return e.key === "ArrowDown" ? (from + 1) % n : (from - 1 + n) % n;
            });
            return;
          }
          if (e.key === "Enter" || e.key === "Tab") {
            e.preventDefault();
            insertSlashOption(slashOptions[activeSlash]);
            return;
          }
          if (e.key === "Escape") {
            e.preventDefault();
            setSlashQuery(null);
            return;
          }
        }
        // List of mentions open: the arrows and Enter belong to it —
        // otherwise the caret would exit the request (or the message would leave).
        if (mentionOpen) {
          // The arrows walk the options and the “Close menu” row under
          // them, in one cycle (lib/suggestion-menu.ts).
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setMentionIndex(
              walkSuggestions(e, activeMention, mentionSections, mentionOptions.length),
            );
            return;
          }
          // Nothing highlighted (only the status row is showing): Enter
          // keeps its own meaning.
          if (activeMention >= 0 && (e.key === "Enter" || e.key === "Tab")) {
            e.preventDefault();
            if (activeMention === mentionOptions.length) closeMentionMenu();
            else insertMention(mentionOptions[activeMention]);
            return;
          }
          if (e.key === "Escape") {
            e.preventDefault();
            closeMentionMenu();
            return;
          }
        }
        // Before the send key: ⌘/Ctrl + Enter is one everywhere else.
        if (backgroundSend && isSendShortcut(e)) {
          e.preventDefault();
          submitWith((text, attachments) => backgroundSend.onSend(text, attachments));
          return;
        }
        // A message, like a comment: Enter sends it
        // (lib/keyboard/send-shortcut.ts), the same in every surface that
        // mounts this composer.
        if (isSend(e)) {
          e.preventDefault();
          handleSubmit();
        }
      },
      [
        isSend,
        backgroundSend,
        submitWith,
        handleSubmit,
        mentionOpen,
        mentionOptions,
        mentionSections,
        activeMention,
        insertMention,
        closeMentionMenu,
        slashOpen,
        slashOptions,
        activeSlash,
        insertSlashOption,
        publishDraft,
        syncSkillSlots,
      ]
    );

    const handleInput = useCallback(() => {
      const el = editorRef.current;
      if (!el) return;
      const empty = !el.textContent?.trim();
      setIsEmpty(empty);
      measureComposerLayout();

      if (empty && el.firstChild) {
        el.replaceChildren();
      }
      refreshMention();
      refreshSlash();
      syncMentionSlots();
      syncSkillSlots();
      publishDraft();
      // The new line must not land under the text area's bottom fade: once the
      // layout and height settle for this frame, bring the caret clear of it.
      requestAnimationFrame(() => {
        const scroller = editorRef.current?.parentElement;
        if (scroller) revealCaretClearOfFade(scroller, COMPOSER_TEXT_FADE_PX);
      });
    }, [measureComposerLayout, publishDraft, refreshMention, refreshSlash, syncMentionSlots, syncSkillSlots]);

    /**
     * Pastes only the text provided by the clipboard. The editors of
     * code (including VS Code) often also provide a `text/html` version
     * enriched with spans and styles; let the browser insert it into the
     * contentEditable would bring this DOM into the composer. A text node
     * unique preserves markdown characters and newlines, without
     * import this foreign formatting.
     */
    /** A pill at the caret, followed by a space (a pasted typed mention). */
    const insertPill = useCallback(
      (option: MentionOption) => {
        const el = editorRef.current;
        if (!el) return;
        const selection = window.getSelection();
        const range = document.createRange();
        if (selection && selection.rangeCount > 0 &&
            el.contains(selection.getRangeAt(0).commonAncestorContainer)) {
          range.setStart(selection.getRangeAt(0).startContainer, selection.getRangeAt(0).startOffset);
          range.setEnd(selection.getRangeAt(0).endContainer, selection.getRangeAt(0).endOffset);
        } else {
          range.selectNodeContents(el);
          range.collapse(false);
        }
        range.deleteContents();
        const pill = createMentionNode(option);
        const space = document.createTextNode(" ");
        range.insertNode(space);
        range.insertNode(pill);
        range.setStartAfter(space);
        range.collapse(true);
        selection?.removeAllRanges();
        selection?.addRange(range);
        setIsEmpty(false);
        syncMentionSlots();
        publishDraft();
        el.focus();
      },
      [publishDraft, syncMentionSlots],
    );

    const insertPlainText = useCallback(
      (value: string) => {
        const el = editorRef.current;
        if (!el || !value) return;

        const selection = window.getSelection();
        const range = document.createRange();
        if (
          selection &&
          selection.rangeCount > 0 &&
          el.contains(selection.getRangeAt(0).commonAncestorContainer)
        ) {
          range.setStart(
            selection.getRangeAt(0).startContainer,
            selection.getRangeAt(0).startOffset,
          );
          range.setEnd(
            selection.getRangeAt(0).endContainer,
            selection.getRangeAt(0).endOffset,
          );
        } else {
          range.selectNodeContents(el);
          range.collapse(false);
        }

        range.deleteContents();
        const textNode = document.createTextNode(value.replace(/\r\n?/g, "\n"));
        range.insertNode(textNode);
        range.setStartAfter(textNode);
        range.collapse(true);
        selection?.removeAllRanges();
        selection?.addRange(range);

        setIsEmpty(false);
        refreshMention();
        refreshSlash();
        syncMentionSlots();
        syncSkillSlots();
        publishDraft();
        el.focus();
      },
      [publishDraft, refreshMention, refreshSlash, syncMentionSlots, syncSkillSlots],
    );

    const handlePaste = useCallback(
      (e: React.ClipboardEvent<HTMLDivElement>) => {
        if (canAttach && userId && e.clipboardData.files.length > 0) {
          e.preventDefault();
          uploads.addFiles(e.clipboardData.files);
          return;
        }

        // Never let the browser choose `text/html` for a text paste. The plain
        // representation is the source of truth for markdown messages — except
        // for typed mentions (MIN-734), which a copied description, comment or
        // page carries as `mention:` links: they come back as pills with their
        // ids, as if picked from the menu.
        const html = e.clipboardData.getData("text/html");
        const text = e.clipboardData.getData("text/plain") || e.clipboardData.getData("text");
        e.preventDefault();
        // A paste too long to travel inline (logs, a document) joins as a
        // text file Numo reads in full, rather than being cut (MIN-916). With
        // no free slot it stays inline; the server then attaches it.
        if (
          canAttach && userId && text.length > MAX_INLINE_MESSAGE_CHARS
          && uploads.pending.length < MAX_CHAT_ATTACHMENTS
        ) {
          const fileName = t("pastedTextFileName", {
            stamp: pastedTextStamp(new Date()),
          });
          uploads.addFiles([new File([text], fileName, { type: "text/plain" })], { pasted: true });
          return;
        }
        const pieces = pastedMentionPieces(html, text);
        if (!pieces.some((piece) => typeof piece !== "string")) {
          if (text) insertPlainText(text);
          return;
        }
        const known = new Map((mentionables ?? []).map((option) => [`${option.type}:${option.id}`, option]));
        for (const piece of pieces) {
          if (typeof piece === "string") {
            if (piece) insertPlainText(piece);
            continue;
          }
          const option = known.get(`${piece.type}:${piece.id}`);
          if (option) insertPill(option);
          // A mention stores no name since MIN-872: the pasted text takes
          // the one its pill showed, if any. A secret's name stays out of the
          // conversation, which other people and the model read.
          else if (piece.type === "secret") insertPlainText(`@${SECRET_MENTION_LABEL}`);
          else insertPlainText(`@${piece.label || knownMentionLabel(piece.type, piece.id, piece.meta) || "…"}`);
        }
      },
      [canAttach, insertPill, insertPlainText, mentionables, t, uploads, userId],
    );

    // Dictated text is additive: appended after the existing content, caret at
    // the end (same behavior as AutoKap's composer). It joins as a text node:
    // rewriting `textContent` would flatten the mention pills into their text.
    const appendDictated = useCallback((text: string) => {
      const el = editorRef.current;
      if (!el) return;
      // The line break a contenteditable keeps at its end would push the
      // dictation onto a new line.
      if (el.lastChild instanceof HTMLBRElement) el.lastChild.remove();
      const current = el.textContent ?? "";
      const separator = current.trim() && !/\s$/.test(current) ? " " : "";
      el.appendChild(document.createTextNode(`${separator}${text}`));
      setIsEmpty(false);
      el.focus();
      const sel = window.getSelection();
      if (sel) {
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      publishDraft();
    }, [publishDraft]);

    // The pill a filled mention becomes: the composer's own option when its
    // list holds the target, else one built from the link and, for a
    // project, from the user's project list (orb and icon).
    const projectsContext = useOptionalProjects();
    const fillOptionRef = useRef<(link: { type: string; id: string; label: string }) => MentionOption | null>(() => null);
    fillOptionRef.current = (link) => {
      const own = (mentionables ?? []).find((option) => option.type === link.type && option.id === link.id);
      if (own) return own;
      const label = link.label || knownMentionLabel(link.type as never, link.id, undefined) || "";
      if (!label || !FILLABLE_MENTION_TYPES.has(link.type)) return null;
      const project = link.type === "project"
        ? projectsContext?.projects.find((candidate) => candidate.id === link.id)
        : undefined;
      return {
        type: link.type as MentionOption["type"], id: link.id, label,
        ...(project ? { avatarSeed: projectOrbSeed(project), iconUrl: project.icon_url ?? null } : {}),
      };
    };

    useImperativeHandle(
      ref,
      () => ({
        fill(text: string) {
          const el = editorRef.current;
          if (!el) return;
          // A prompt written with typed mentions fills the composer with pills, as a paste of them does.
          el.replaceChildren(...composerNodesFromMarkdown(text, (link) => fillOptionRef.current(link)));
          syncMentionSlots();
          setIsEmpty(!el.textContent?.trim());
          el.focus();
          const sel = window.getSelection();
          if (sel) {
            const range = document.createRange();
            range.selectNodeContents(el);
            range.collapse(false);
            sel.removeAllRanges();
            sel.addRange(range);
          }
          publishDraft();
        },
        focus() {
          const el = editorRef.current;
          if (el) focusContentEditableAtEnd(el);
        },
        append: appendDictated,
        submit: handleSubmit,
      }),
      [publishDraft, appendDictated, syncMentionSlots, handleSubmit]
    );

    useEffect(() => {
      if (autoFocus && noBorder && allowInputAutoFocus() && editorRef.current) {
        editorRef.current.focus();
      }
    }, [noBorder, autoFocus]);

    // A surface remount restores the same DOM tokens and upload queue. Avoid
    // writing when this editor produced the snapshot so the caret stays put.
    useEffect(() => {
      const el = editorRef.current;
      if (draftHtml === undefined || !el || el.innerHTML === draftHtml) return;
      if (publishedDraftRef.current === draftHtml) return;
      const snapshot = draftSnapshots.get(draftHtml);
      if (draftHtml === "") {
        el.replaceChildren();
      } else if (snapshot) {
        el.replaceChildren(snapshot.cloneNode(true));
      } else if (!/[<&]/.test(draftHtml)) {
        // Plain text parses to itself: no markup, no entity.
        el.textContent = draftHtml;
      } else {
        // Markup without a snapshot (a module reload in development): keep
        // what is there rather than parse an HTML string.
        return;
      }
      publishedDraftRef.current = draftHtml;
      setIsEmpty(!el.textContent?.trim());
      syncMentionSlots();
      syncSkillSlots();
      if (restoreCaretAtEnd) {
        requestAnimationFrame(() => {
          if (editorRef.current !== el || !el.isConnected) return;
          // Never take the caret from a field the user is typing in: a draft
          // written by another composer would move the caret out of it, back
          // to the start of that field.
          const active = document.activeElement;
          if (active && active !== document.body && !el.contains(active)) return;
          focusContentEditableAtEnd(el);
        });
      }
    }, [draftHtml, restoreCaretAtEnd, syncMentionSlots, syncSkillSlots]);

    // One-shot pre-filling (editing): we write the initial text, caret in
    // fine, ready for editing — the Agent Launch Composer uses this to
    // pre-write “Works on MIN-42”.
    useEffect(() => {
      const el = editorRef.current;
      if (!initialValue || !el) return;
      el.textContent = initialValue;
      setIsEmpty(false);
      publishDraft();
      el.focus();
      const sel = window.getSelection();
      if (sel) {
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      // Intentionally during editing only (no resync on change).
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const focusEditorAtEnd = useCallback(() => {
      const el = editorRef.current;
      if (!el || disabled) return;
      focusContentEditableAtEnd(el);
    }, [disabled]);

    const handleContainerMouseDown = useCallback(
      (e: React.MouseEvent<HTMLDivElement>) => {
        const target = e.target as HTMLElement;
        if (editorRef.current?.contains(target)) return;
        if (target.closest("button, a, input, textarea, select")) {
          // On a phone, the first tap on Send, Dictate or Add must be the
          // button's, not a tap that only hides the keyboard (MIN-959).
          keepFieldFocusOnPress(e);
          return;
        }
        // A menu carried outside of the composer (the context addition popover) remains
        // his CHILD React: his events go back so far. Without this
        // guardrail, clicking a menu entry returned focus to the editor —
        // and Radix, seeing the focus leave, closed the menu immediately.
        if (
          target.closest('[data-slot="popover-content"], [role="dialog"]') &&
          !e.currentTarget.contains(target)
        ) {
          return;
        }
        e.preventDefault();
        focusEditorAtEnd();
      },
      [focusEditorAtEnd]
    );

    return (
      <div
        ref={rootRef}
        className={cn(
          "relative",
          noBorder ? "px-3 pb-3" : "px-3 py-3",
          className,
        )}
        onMouseDown={handleContainerMouseDown}
        onKeyDownCapture={handleAttachShortcut}
      >
        {/* Each mention placed in the text receives ITS pill, carried in its
 envelope: same component as in the bubble sent, so never
 two drawings to live in parallel. */}
        {mentionSlots.map(({ el, option }, index) =>
          createPortal(
            <MentionChip
              type={option.type}
              id={option.id}
              label={option.label}
              avatarSeed={option.avatarSeed}
              iconUrl={option.iconUrl}
              icon={option.icon}
              color={option.color}
              status={
                option.status ??
                (option.objectiveStatus
                  ? OBJECTIVE_STATUS_MAP[option.objectiveStatus].issueStatus
                  : undefined)
              }
              mcpService={option.mcpService ?? null}
              // While composing too, a mention shows its card (MIN-879).
              hoverCard={{ meta: option.meta }}
            />,
            el,
            // Two mentions of the SAME person in a message: the key takes
            // the rank, otherwise React would see the same thing twice.
            `${option.type}:${option.id}:${index}`,
          ),
        )}
        {skillSlots.map(({ el, skill }) =>
          createPortal(
            <SkillChip
              name={skill.name}
              onClick={loadSkill ? () => setPreviewSkill(skill) : undefined}
            />,
            el,
            repositorySkillKey(skill),
          ),
        )}
        {loadSkill ? (
          <SkillPreviewDialog
            skill={previewSkill}
            open={previewSkill !== null}
            onOpenChange={(open) => {
              if (!open) setPreviewSkill(null);
            }}
            loadSkill={loadSkill}
          />
        ) : null}
        {/* The list of mentions lives OUTSIDE the surface of the composer: this one
 is `overflow-hidden` (the border, the drop zone), it would cut it. */}
        {mentionOpen && (
          <MentionSuggestions
            options={mentionOptions}
            semanticStatus={mentionSemanticStatus}
            activeIndex={activeMention}
            onPick={insertMention}
            onHover={setMentionIndex}
            onClose={() => {
              closeMentionMenu();
              editorRef.current?.focus();
            }}
            className="left-3"
            style={menuPlacement("16rem")}
          />
        )}
        {/* The skill menu shares the mention list's floating position and
        opens for “/” at the caret. */}
        {slashOpen && (
          <SlashMenu
            options={slashOptions}
            activeIndex={activeSlash}
            onPick={insertSlashOption}
            onHover={setSlashIndex}
            className="left-3"
            style={menuPlacement("18rem")}
          />
        )}
        {mergedContext && contextPlacement === "above" ? (
          <div className="relative z-0 mx-3 -mb-7 flex min-h-[70px] items-start rounded-t-[1.5rem] bg-muted/60 px-2 pt-2 dark:bg-muted/35">
            {mergedContext}
          </div>
        ) : null}
        {/* One radius at every height: half the compact row (52px, 54px
        under a finger, whose 16px text sets a taller line, and 60px in the
        phone layout, whose icon buttons grow to 40px), so a taller
        composer never rounds further than the pill it grows from. The rows
        inside take their gutter from it: a `rounded-md` pill behind
        `radius - radius-md` stays concentric with the surface, as the 32px
        round buttons do behind the row's own padding. */}
        <div
          className="relative z-10 rounded-(--composer-radius) [--composer-gutter:calc(var(--composer-radius)_-_var(--radius-md))] [--composer-radius:26px] pointer-coarse:[--composer-radius:27px] app-mobile:[--composer-radius:30px]"
        >
        <div
          data-composer-layout={expandedLayout ? "expanded" : "compact"}
          className={cn(
            // No focus ring, no border: the Numo composer
            // is a borderless `bg-control` surface (the editor caret is the
            // signal), brand colors are kept for drag feedback only.
            "chat-input-surface relative overflow-hidden rounded-(--composer-radius) bg-control",
            // The context row is pinned to the top and the controls row to
            // the bottom: while the height animates, both keep their gutter
            // to their edge, and only the text between them moves.
            "flex flex-col",
            "transition-[height,box-shadow] duration-200 ease-out motion-reduce:transition-none",
            drop.dragging && "ring-2 ring-primary/20"
          )}
          style={surfaceHeight === null ? undefined : { height: surfaceHeight }}
          onTransitionEnd={(event) => {
            if (event.target === event.currentTarget && event.propertyName === "height") measureCaretAnchor();
          }}
          {...(canAttach && !disabled ? drop.handlers : {})}
        >
          <DropOverlay show={canAttach && !disabled && drop.dragging} />
          <div ref={surfaceTopRef} className="shrink-0">
          {/* The host can merge semantic context and attachments into this
          single adaptive row. Concentric nesting: its rounded-md pills sit
          behind the `--composer-gutter` set above. */}
          {contextPlacement === "inside" ? mergedContext : null}
          {!contextIncludesAttachments && standaloneAttachmentItems.length > 0 && (
            <div className="px-(--composer-gutter) pt-(--composer-gutter)">
              <ScrollableContextRow items={standaloneAttachmentItems} />
            </div>
          )}
          </div>
          {/* The grid fills what the context row leaves: the text row takes
              the height the surface is animating through, so the text keeps
              its gutter to the top edge as the controls keep theirs to the
              bottom one. */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div
            ref={composerGridRef}
            className={cn(
              "grid min-h-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto]",
              expandedLayout
                ? "grid-rows-[minmax(0,1fr)_auto] [grid-template-areas:'text_text_text'_'lead_._trail'] items-center"
                : "grid-rows-[minmax(0,1fr)] [grid-template-areas:'lead_text_trail'] items-end",
            )}
          >
          {/* This box follows the animated height and clips what it does not
              show yet; the scroller inside takes its final height at once.
              A scroller that shrank with the animation overflowed at every
              new line: the browser scrolled the caret into view, then back,
              and the lines jumped. `overflow-clip`, unlike `hidden`, cannot
              be scrolled by the caret either. */}
          <div
            className={cn(
              "flex min-h-0 min-w-0 flex-col overflow-clip [grid-area:text]",
              // Compact: the line is centred in the settled row (twice the
              // radius, see above) rather than placed by its padding alone,
              // since the 40px touch buttons make that row taller than the
              // text box. Centring it in the animated height instead threw
              // the line down, then back up, whenever the composer folded.
              expandedLayout
                ? "self-stretch"
                : "h-[calc(var(--composer-radius)*2)] justify-center-safe self-start",
            )}
          >
          <div
            ref={textScrollRef}
            {...textScrollProps}
            className={cn(
              // No scrollbar: ours takes width, so reaching the cap wrapped
              // every line again. The edge fades show there is more text.
              "no-scrollbar relative max-h-[180px] shrink-0 overflow-y-auto",
              // Compact: one pixel lower than the box's centre, since the font's
              // ascent is taller than its descent and the text otherwise rides
              // above the "+" beside it. Under a finger the text is 16px (iOS
              // zooms into smaller fields), whose taller line already sits
              // low: the padding goes back to even.
              expandedLayout
                ? "px-4 pb-1 pt-3"
                : "px-1 pt-[15px] pb-[13px] pointer-coarse:py-[14px]",
            )}
          >
            <div
              ref={editorRef}
              contentEditable={!disabled}
              role="textbox"
              aria-multiline="true"
              aria-disabled={disabled || undefined}
              // `aria-placeholder` is a hint, not a name (WCAG 4.1.2).
              aria-label={effectivePlaceholder}
              aria-placeholder={effectivePlaceholder}
              suppressContentEditableWarning
              onInput={handleInput}
              onKeyDown={handleKeyDown}
              // The caret can exit an “@” query without the text
              // change (arrows, click): we reread afterwards.
              onKeyUp={(e) => {
                if (
                  ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(
                    e.key
                  )
                )
                  refreshMention();
              }}
              onClick={refreshMention}
              onPaste={handlePaste}
              onBlur={() => {
                // Slight delay: clicking on a suggestion occurs before.
                setTimeout(() => {
                  setMentionQuery(null);
                  setSlashQuery(null);
                  mentionActiveRef.current = false;
                  onMentionQuery?.(false);
                }, 120);
              }}
              className={cn(
                "min-h-[24px] whitespace-pre-wrap break-words text-sm leading-relaxed outline-none [&:empty]:before:pointer-events-none [&:empty]:before:text-muted-foreground [&:empty]:before:content-[attr(aria-placeholder)]",
                disabled && "cursor-not-allowed",
              )}
            />
          </div>
          </div>

            <div
              ref={leadControlsRef}
              className={cn(
                "flex min-w-0 items-center gap-1.5 [grid-area:lead]",
                // Compact: both groups fill the settled row, so their buttons
                // of different sizes stay centred on the same line.
                expandedLayout ? "pb-2.5 pl-2.5 pt-1" : "min-h-[calc(var(--composer-radius)*2)] py-2.5 pl-2.5",
              )}
            >
              {canAdd && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={attachAccept ?? undefined}
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.length) uploads.addFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  {hasMentionMenu || hasSkillMenu ? (
                    <div ref={addMenuAnchorRef} className="shrink-0">
                      <SearchMenu
                        open={addMenuOpen}
                        onOpenChange={handleAddMenuOpenChange}
                        align="start"
                        container={addMenuContainer}
                        tooltip={
                          hasSkillMenu
                            ? t("addFilesContextOrSkills")
                            : t("addFilesOrContext")
                        }
                        searchPlaceholder={
                          hasSkillMenu ? t("addContextOrSkills") : t("addContext")
                        }
                        searchValue={addMenuQuery}
                        onSearchValueChange={setAddMenuQuery}
                        shouldFilter={false}
                        contentClassName="w-80"
                        trigger={
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            disabled={disabled}
                            className="h-8 w-8 shrink-0 rounded-full text-muted-foreground disabled:opacity-50"
                            aria-label={
                              hasSkillMenu
                                ? t("addFilesContextOrSkills")
                                : t("addFilesOrContext")
                            }
                          >
                            <HugeiconsIcon icon={Add01Icon} className="size-4" />
                          </Button>
                        }
                      >
                        {canAttach && (
                          <CommandGroup>
                            <CommandItem
                              forceMount
                              value={tAttach("addFiles")}
                              disabled={!userId}
                              aria-keyshortcuts="Meta+Shift+A Control+Shift+A"
                              onSelect={() => {
                                fileInputRef.current?.click();
                                setAddMenuOpen(false);
                                setAddMenuQuery("");
                              }}
                              className="gap-2"
                            >
                              <HugeiconsIcon icon={AttachmentIcon} className="size-4 shrink-0 text-muted-foreground" />
                              {attachHint ? (
                                <span className="min-w-0">
                                  <span className="block truncate">{tAttach("addFiles")}</span>
                                  <span className="block truncate text-xs text-muted-foreground">
                                    {attachHint}
                                  </span>
                                </span>
                              ) : (
                                tAttach("addFiles")
                              )}
                              <CommandShortcut className="inline-flex items-center gap-0.5 tracking-normal">
                                <Kbd size="sm">{modKey}</Kbd>
                                <Kbd size="sm">
                                  {modKey === "⌘" ? "⇧" : "Shift"}
                                </Kbd>
                                <Kbd size="sm">
                                  {ATTACHMENT_SHORTCUT_KEY.toUpperCase()}
                                </Kbd>
                              </CommandShortcut>
                            </CommandItem>
                          </CommandGroup>
                        )}
                        {canAttach &&
                          (addContextOptions.length > 0 ||
                            addMenuSkillOptions.length > 0) && <CommandSeparator />}
                        {addMenuSkillOptions.length > 0 && (
                          <CommandGroup heading={t("skills")}>
                            {addMenuSkillOptions.map((option) => (
                              <CommandItem
                                key={option.id}
                                value={`${option.label} ${option.description}`}
                                onSelect={() => placeSkill(option.skill)}
                                className="gap-2"
                              >
                                <HugeiconsIcon icon={Layers01Icon} className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                <span className="min-w-0">
                                  <span className="block truncate">{option.label}</span>
                                  <span className="block truncate text-xs text-muted-foreground">
                                    {option.description}
                                  </span>
                                </span>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        )}
                        {addContextOptions.length > 0 && addMenuSkillOptions.length > 0 && <CommandSeparator />}
                        {/* The context, in the sections of the "@" menu: people,
                            issues, pages, MCP servers… each under its header. */}
                        {addContextSections.map((section) => (
                          <CommandGroup
                            key={section.id ?? "other"}
                            heading={section.id ? mentionSectionLabel(section.id, section.items.length) ?? undefined : undefined}
                          >
                            {section.items.map((option) => (
                              <CommandItem
                                key={`${option.type}:${option.id}`}
                                value={`${option.label} ${option.detail ?? ""} ${(option.keywords ?? []).join(" ")}`}
                                onSelect={() => addContextOption(option)}
                                className="gap-2"
                              >
                                <MentionFigure option={option} />
                                <span className="min-w-0 truncate">
                                  {option.label}
                                  {option.detail && (
                                    <span className="ml-1.5 text-muted-foreground">
                                      {option.detail}
                                    </span>
                                  )}
                                </span>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        ))}
                        {moreAddContext && <GrowingListEnd key={addContextLimit} onNear={growAddContext} />}
                        {addContextSemantic.length > 0 && (
                          <CommandGroup heading={tPicker("relatedByMeaning")}>
                            {addContextSemantic.map((option) => (
                              <CommandItem
                                key={`semantic:${option.type}:${option.id}`}
                                value={`semantic:${option.id}`}
                                onSelect={() => addContextOption(option)}
                                className="gap-2"
                              >
                                <MentionFigure option={option} />
                                <span className="min-w-0 truncate">
                                  {option.label}
                                  {option.detail && (
                                    <span className="ml-1.5 text-muted-foreground">
                                      {option.detail}
                                    </span>
                                  )}
                                </span>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        )}
                        {addContextSemanticStatus && (
                          <SemanticSearchingHint status={addContextSemanticStatus} data-semantic-group="" />
                        )}
                      </SearchMenu>
                    </div>
                  ) : (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="inline-flex">
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            disabled={disabled || !userId}
                            onClick={() => fileInputRef.current?.click()}
                            className="h-8 w-8 shrink-0 rounded-full text-muted-foreground disabled:opacity-50"
                            aria-label={tAttach("addFiles")}
                            aria-keyshortcuts="Meta+Shift+A Control+Shift+A"
                          >
                            <HugeiconsIcon icon={Add01Icon} className="size-4" />
                          </Button>
                        </span>
                      </TooltipTrigger>
                      <TooltipContent side="top">
                        {tAttach("addFiles")}
                        {attachHint && (
                          <span className="block opacity-70">{attachHint}</span>
                        )}
                      </TooltipContent>
                    </Tooltip>
                  )}
                </>
              )}
            </div>
            <div
              ref={trailControlsRef}
              className={cn(
                "flex shrink-0 items-center gap-1.5 [grid-area:trail]",
                expandedLayout ? "pb-2.5 pr-2.5 pt-1" : "min-h-[calc(var(--composer-radius)*2)] py-2.5 pr-2.5",
              )}
            >
              {/* Dictation stays during a response: the next message can be
                  spoken while Numo is still writing this one. */}
              <DictateButton
                context="assistant_message"
                onTranscription={appendDictated}
                disabled={disabled}
                className={canAttach ? "-ml-0.5" : undefined}
              />
              {isStreaming && (isEmpty || !sendWhileStreaming) ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="default"
                      onClick={onAbort}
                      aria-label={t("stop")}
                      // The accent, like the send button it replaces.
                      className="h-8 w-8 shrink-0 rounded-full"
                    >
                      <HugeiconsIcon icon={SquareIcon} className="h-3 w-3 fill-current" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top">{t("stop")}</TooltipContent>
                </Tooltip>
              ) : (
                <>
                  {(!isEmpty || allowEmpty) &&
                    (sendDisabled && sendDisabledTooltip ? (
                      // Sending blocked with explanation: a native <button disabled>
                      // no longer emits pointer events (the Radix tooltip no longer emits
                      // would never open) → same assembly as the locked chip
                      // of a compact picker, the outer <span> carries the hover.
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="inline-flex cursor-not-allowed">
                            <span
                              aria-label={t("send")}
                              aria-disabled="true"
                              className="pointer-events-none inline-flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </span>
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side="top">{sendDisabledTooltip}</TooltipContent>
                      </Tooltip>
                    ) : (
                      <SendButtonWithCost
                        cost={null}
                        isLoading={false}
                        disabled={(disabled ?? false) || (sendDisabled ?? false) || uploads.uploading}
                        onClick={handleSubmit}
                        ariaLabel={sendLabel}
                        // The key that sends is read when hovering over the
                        // button, like on all the send buttons in the app.
                        tooltipLabel={
                          <span className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1">
                            {sendLabel}
                            {/* On a touch screen, no key opens what a background send starts. */}
                            {backgroundSend && !enterSends ? <span /> : <SendShortcutKeys />}
                            {backgroundSend ? <>{backgroundSend.label}<SendShortcutKeys scope="form" /></> : null}
                          </span>
                        }
                        menuLabel={t("sendOptions")}
                        menu={splitSend ? alternateSends?.map((option) => (
                          <DropdownMenuItem
                            key={option.key}
                            onSelect={() => submitWith((text, attachments) => option.onSend(text, attachments))}
                          >
                            {option.label}
                          </DropdownMenuItem>
                        )) : undefined}
                      />
                    ))}
                </>
              )}
            </div>
          </div>
          </div>
        </div>
        </div>
      </div>
    );
  }
);
