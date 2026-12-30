"use client";

import { ClampedBubble } from "@/components/assistant/clamped-bubble";
import {
  memo,
  useCallback,
  useMemo,
  type ComponentProps,
  type ReactNode,
} from "react";
import { useLocale, useTranslations } from "next-intl";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import { IconButton } from "@/components/ui/icon-button";
import { toast } from "sonner";
import type {
  AssistantMention,
  AssistantMessage,
  AssistantPageContext,
  AssistantSkillSelection,
} from "@/lib/assistant-types";
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import { ToolCallList } from "./tool-call-display";
import { toolCallItemsOf, type ToolCallItem, type ToolCallResult } from "@/lib/tool-call-view";
import { ContextPill } from "./context-pill";
import { WorkflowPill } from "@/components/workflows/workflow-pill";
import { readMinddyPrompt } from "@/lib/minddy-prompt";
import { PromptCard, usePromptCard } from "./prompt-card";
import { contextChips } from "@/lib/assistant-context";
import { useProjects } from "@/lib/projects-context";
import { orbSeedOr } from "@/lib/project-orb-colors";
import { MentionChip } from "@/components/mention-chip";
import { MarkdownLink } from "@/components/markdown-link";
import { mentionStatus, useMentionLinks } from "@/components/mention-links";
import { ResourcePills, type ResourceLike } from "@/components/resources";
import {
  AdaptiveContextRow,
  type AdaptiveContextItem,
} from "@/components/assistant/adaptive-context-row";
import { remarkInlineTags } from "@/components/markdown-inline-tags";
import { MATH_COMPONENTS, rehypeMath, remarkMath } from "@/components/markdown-math";
import { MARKDOWN_TABLE_COMPONENTS, remarkBrTags, remarkColumnWidths } from "@/components/markdown-table";
import { PAGE_CODE_COMPONENTS } from "@/components/assistant/page-code-renderer";
import { TypedMentionChip } from "@/components/typed-mention-chip";
import { keepMentionUrls, SANITIZE_SCHEMA } from "@/components/markdown";
import { parseMentionHref } from "@/lib/mention-link";
import { assistantMentionTarget, toAssistantMentionLinks } from "@/lib/assistant-mention-links";
import { useSmoothText } from "@/lib/use-smooth-text";
import { withCitedImages, type CitedImage } from "@/lib/markdown-cited-images";
import { CitedImagesProvider, CitedMarkdownImg } from "@/components/assistant/cited-image";
import { AppTooltip } from "@/components/ui/app-tooltip";
import type { CodeReceipt } from "@/lib/code-agent/to-assistant-messages";
import type { MessageKey } from "@/lib/i18n-keys";
import { messageTimeLabel } from "@/lib/message-time";
import { cn } from "@/lib/utils";
import {
  NumoUsageExhaustedCard,
  parseNumoUsageExhausted,
} from "@/components/assistant/usage-exhausted-card";
import { SkillChip } from "@/components/assistant/skill-chip";
import { CopyStateIcon } from "@/components/ui/copy-state-icon";
import { useCopyFeedback } from "@/lib/use-copy-feedback";

interface ChatMessageProps {
  message: AssistantMessage;
  toolCallResults?: ReadonlyMap<string, ToolCallResult>;
  /**
   * Hides this message's ask_user line: the host draws the open question in
   * place of the composer (MIN-86), not as a bubble in the thread.
   */
  askUserHidden?: boolean;
  /**
   * The user's answer to this message's ask_user questions (the next user
   * message, hidden from the thread), shown in the line's details.
   */
  askUserAnswer?: string | null;
  /**
   * Whether this message carries the seed proposal (MIN-173) that still waits
   * for the user. It then shows as a card to review and create.
   */
  seedLive?: boolean;
  /** The proposal's tickets were just created (how many). */
  onSeedCreated?: (created: number) => void;
  /** Whether this assistant message renders a Copy button under its text.
   *  Only a turn's final answer should — everything folded into the work
   *  accordion is intermediate narration, not an answer to take away. The host
   *  decides via `copyableMessageIds` (lib/assistant-turns). */
  showCopyButton?: boolean;
  /** Keeps the Copy button visible without hovering: the host sets it on
   *  Numo's latest answer, the one most often copied. */
  pinCopyButton?: boolean;
  /** Content placed between an assistant answer and its Copy button. */
  afterContent?: ReactNode;
  /** The host draws this message's reminder approval cards under the turn's
   *  answer, so its tool calls leave them out. */
  watchProposalsOutside?: boolean;
  /** Under the user's message: whether a coding agent has read it. */
  receipt?: CodeReceipt | null;
}

// ── Copy button and sent time ─────────────────────────────────────

function CopyButton({ text, pinned }: { text: string; pinned: boolean }) {
  const tc = useTranslations("Common");
  const { copied, copy } = useCopyFeedback();

  // The toast is the announcement here: the chat is not a modal, so the
  // toaster stays readable by screen readers.
  const handleCopy = useCallback(async () => {
    if (await copy(text)) toast(tc("copied"));
    else toast.error(tc("copyFailed"));
  }, [copy, text, tc]);

  return (
    <AppTooltip label={tc("copy")}>
      <IconButton
        type="button"
        onClick={handleCopy}
        variant="ghost"
        size="sm"
        aria-label={tc("copy")}
        className={cn(
          "size-7 rounded-md bg-transparent p-1.5 text-muted-foreground transition-[opacity,color] hover:bg-accent hover:text-foreground",
          pinned ? "opacity-100" : "opacity-0 group-hover:opacity-100 touch:opacity-100",
        )}
      >
        <CopyStateIcon copied={copied} checkClassName="text-primary" />
      </IconButton>
    </AppTooltip>
  );
}

/** When the message was sent, shown on hover only, in the Copy button's
 *  color. The shortest label that stays unambiguous (lib/message-time). */
function SentTime({ sentAt }: { sentAt: string }) {
  const locale = useLocale();
  const label = messageTimeLabel(sentAt, locale);
  if (!label) return null;
  return (
    <time
      dateTime={sentAt}
      className="text-xs tabular-nums text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 touch:opacity-100"
    >
      {label}
    </time>
  );
}

const RECEIPT_LABELS = {
  delivered: "messageDelivered", read: "messageRead", failed: "messageNotDelivered",
} as const satisfies Record<CodeReceipt, MessageKey<"CodeAgent">>;

/** Whether the agent has read a message, shown on hover like its time; a
 *  message that did not reach it always says so. */
function Receipt({ receipt }: { receipt: CodeReceipt }) {
  const t = useTranslations("CodeAgent");
  return (
    <span
      className={cn(
        "text-xs",
        receipt === "failed" ? "text-destructive"
          : "text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 touch:opacity-100",
      )}
    >
      {t(RECEIPT_LABELS[receipt])}
    </span>
  );
}

/** The row under a bubble: Copy, with the time on the side away from the
 *  bubble's edge (after it for Numo, before it for the user), and the receipt
 *  between them. A failed one takes the edge: it shows without the others. */
function MessageActions({
  text,
  sentAt,
  side,
  pinned = false,
  receipt,
}: {
  text: string;
  sentAt: string;
  side: "start" | "end";
  pinned?: boolean;
  receipt?: CodeReceipt | null;
}) {
  return (
    // Under Numo's answer the row starts at the text's edge: the button's own
    // padding is pulled back so its icon lines up with the first letter. The
    // user's bubble is right-aligned and keeps it.
    <div className={cn("flex items-center gap-1.5", side === "end" ? "flex-row-reverse" : "-ml-1.5")}>
      {receipt === "failed" ? <Receipt receipt={receipt} /> : null}
      <CopyButton text={text} pinned={pinned} />
      {receipt && receipt !== "failed" ? <Receipt receipt={receipt} /> : null}
      <SentTime sentAt={sentAt} />
    </div>
  );
}

// ── Message context ───────────────────────────────────────────────────

/** The context Numo received with this message, its project included, so
 the row shows it too. */
function MessageContextRow({
  context,
  hiddenKeys,
  resources,
}: {
  context?: AssistantPageContext | null;
  hiddenKeys: readonly string[];
  resources: ResourceLike[];
}) {
  const t = useTranslations("Assistant");
  const { projects } = useProjects();
  const chips = useMemo(
    () => context
      ? contextChips(context, {
          t,
          project: (id) => projects.find((p) => p.id === id),
        })
      : [],
    [context, t, projects],
  );

  const items: AdaptiveContextItem[] = [
    ...chips.filter((chip) => !hiddenKeys.includes(chip.key)).map((chip) => ({
      key: `context:${chip.key}`,
      render: () => <ContextPill chip={chip} />,
    })),
    ...resources.map((resource) => ({
      key: `resource:${resource.id ?? resource.storage_path ?? resource.file_name}`,
      render: () => (
        <ResourcePills
          resources={[resource]}
          // One line shared with the context chips: the compact form.
          variant="pill"
          className="flex-nowrap"
        />
      ),
    })),
  ];

  if (items.length === 0) return null;
  return (
    <AdaptiveContextRow
      items={items}
      align="end"
      className="w-full max-w-full"
    />
  );
}

// ── Text of a user message ────────────────────────────────────

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

type UserMarkdownNode = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: UserMarkdownNode[];
};

/** Add mention markers after sanitizing, without enabling raw HTML. */
function rehypeUserMentions(mentions: AssistantMention[]) {
  const sorted = mentions
    .map((mention, index) => ({ mention, index }))
    .sort((a, b) => b.mention.label.length - a.mention.label.length);

  const split = (value: string): UserMarkdownNode[] => {
    const pattern = sorted
      .map(({ mention }) => escapeRegExp(mention.label))
      .join("|");
    if (!pattern) return [{ type: "text", value }];

    const re = new RegExp(`@(${pattern})`, "g");
    const out: UserMarkdownNode[] = [];
    let last = 0;
    let match: RegExpExecArray | null;
    while ((match = re.exec(value)) !== null) {
      if (match.index > last) {
        out.push({ type: "text", value: value.slice(last, match.index) });
      }
      const found = sorted.find(({ mention }) => mention.label === match?.[1]);
      if (!found) {
        out.push({ type: "text", value: match[0] });
      } else {
        out.push({
          type: "element",
          tagName: "span",
          properties: { "data-mention-index": String(found.index) },
          children: [],
        });
      }
      last = match.index + match[0].length;
    }
    if (last < value.length) out.push({ type: "text", value: value.slice(last) });
    return out;
  };

  const walk = (node: UserMarkdownNode) => {
    if (!node.children || node.tagName === "code" || node.tagName === "pre") return;
    const next: UserMarkdownNode[] = [];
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

  return () => (tree: UserMarkdownNode) => walk(tree);
}

/** Replace only skills persisted on this message; arbitrary slash text stays text. */
function rehypeUserSkills(skills: AssistantSkillSelection[]) {
  const sorted = skills
    .map((skill, index) => ({ skill, index }))
    .sort((a, b) => b.skill.name.length - a.skill.name.length);

  const split = (value: string): UserMarkdownNode[] => {
    const pattern = sorted.map(({ skill }) => escapeRegExp(skill.name)).join("|");
    if (!pattern) return [{ type: "text", value }];
    const re = new RegExp(`(^|\\s)/(${pattern})(?=\\s|$)`, "g");
    const out: UserMarkdownNode[] = [];
    let last = 0;
    let match: RegExpExecArray | null;
    while ((match = re.exec(value)) !== null) {
      if (match.index > last) {
        out.push({ type: "text", value: value.slice(last, match.index) });
      }
      if (match[1]) out.push({ type: "text", value: match[1] });
      const found = sorted.find(({ skill }) => skill.name === match?.[2]);
      out.push(
        found
          ? {
              type: "element",
              tagName: "span",
              properties: { "data-skill-index": String(found.index) },
              children: [],
            }
          : { type: "text", value: match[0] },
      );
      last = match.index + match[0].length;
    }
    if (last < value.length) out.push({ type: "text", value: value.slice(last) });
    return out;
  };

  const walk = (node: UserMarkdownNode) => {
    if (!node.children || node.tagName === "code" || node.tagName === "pre") return;
    const next: UserMarkdownNode[] = [];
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

  return () => (tree: UserMarkdownNode) => walk(tree);
}

/** The bubble text, with the “@” mentions rendered as pills. The mentions
 are stored in the message metadata (name and id), so there is no guessing
 later which member a name referred to when it was sent. */
function UserText({
  content,
  mentions,
  skills,
}: {
  content: string;
  mentions: AssistantMention[];
  skills: AssistantSkillSelection[];
}) {
  // A mentioned project shows its own orb, drawn from its id alone, so a
  // project the user can no longer open keeps it; only an imported favicon
  // needs the project itself.
  const { projects } = useProjects();
  // A sent message is for reading: a cited ticket's or objective's pill opens
  // it, as in a description. While composing, pills have no link: a click
  // places the cursor (chat-input.tsx).
  const links = useMentionLinks();

  return (
    <div className="break-words whitespace-normal [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-background/40 [&_blockquote]:pl-3 [&_code]:rounded [&_code]:bg-background/60 [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em] [&_code]:text-inline-code [&_h1]:my-2 [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:my-2 [&_h2]:text-base [&_h2]:font-semibold [&_h3]:my-2 [&_h3]:font-semibold [&_li]:my-1 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded [&_pre]:bg-background/15 [&_pre]:p-2 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-[1em] [&_pre_code]:text-inherit [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [overflow-wrap:anywhere]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath, remarkColumnWidths, remarkBrTags, remarkInlineTags, remarkBreaks]}
        // No `rehypeRaw`: pasted/source HTML is displayed as text, while the
        // markdown syntax itself is still parsed into headings, lists and code.
        // A message sent since MIN-872 carries typed mention links: they
        // survive the URL rules and the sanitizer, and render as live pills.
        urlTransform={keepMentionUrls}
        rehypePlugins={[
          [rehypeSanitize, SANITIZE_SCHEMA],
          ...(mentions.length > 0 ? [rehypeUserMentions(mentions)] : []),
          ...(skills.length > 0 ? [rehypeUserSkills(skills)] : []),
          rehypeMath,
        ]}
        components={{
          ...MARKDOWN_TABLE_COMPONENTS,
          ...MATH_COMPONENTS,
          a: (props) => {
            const target = parseMentionHref(typeof props.href === "string" ? props.href : null);
            return target
              ? <TypedMentionChip type={target.type} id={target.id} meta={target.meta} />
              : <MarkdownLink {...props} />;
          },
          span: ({ node, children }) => {
            const index = Number(
              (node?.properties as Record<string, unknown> | undefined)?.[
                "data-mention-index"
              ],
            );
            const mention = Number.isInteger(index) ? mentions[index] : undefined;
            if (!mention) {
              const skillIndex = Number(
                (node?.properties as Record<string, unknown> | undefined)?.[
                  "data-skill-index"
                ],
              );
              const skill = Number.isInteger(skillIndex) ? skills[skillIndex] : undefined;
              return skill ? <SkillChip name={skill.name} /> : <span>{children}</span>;
            }
            return (
              <MentionChip
                type={mention.type}
                id={mention.id}
                label={mention.label}
                avatarSeed={
                  mention.type === "project"
                    ? orbSeedOr(
                        mention.id,
                        projects.find((p) => p.id === mention.id)?.orb_seed,
                      )
                    : mention.avatarSeed
                }
                iconUrl={
                  mention.type === "project"
                    ? projects.find((p) => p.id === mention.id)?.icon_url
                    : null
                }
                icon={mention.icon}
                color={mention.color}
                status={
                  mentionStatus(links, mention.type, mention.id) ??
                  (mention.type === "issue" || mention.type === "objective"
                    ? mention.status
                    : undefined)
                }
                tooltip={mention.type === "issue" ? links?.issueTitle?.(mention.id) ?? null : null}
                title={mention.type === "issue" ? links?.issueTitle?.(mention.id) ?? null : null}
                hoverCard={{ project: links?.projectId ?? null }}
                href={links?.href(mention.type, mention.id) ?? null}
                onNavigate={() => links?.navigate(mention.type, mention.id)}
              />
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

// ── Assistant text renderer ───────────────────────────────────────────
// For assistant responses: AI Elements Response (Streamdown).

// Numo's typed mentions render as the pill an editor shows: see
// lib/assistant-mention-links for how they cross Streamdown's sanitizer.
function AssistantLink(props: ComponentProps<typeof MarkdownLink>) {
  const target = assistantMentionTarget(props.href);
  if (target) return <TypedMentionChip type={target.type} id={target.id} meta={target.meta} />;
  return <MarkdownLink {...props} />;
}

const ASSISTANT_COMPONENTS = { ...PAGE_CODE_COMPONENTS, a: AssistantLink };
const CITED_IMAGE_COMPONENTS = { ...ASSISTANT_COMPONENTS, img: CitedMarkdownImg };

// Fenced code uses the app's code block, the one Pages and the notebook show;
// Streamdown keeps the rest of the response. An answer that cites local
// images (a coding agent's, MIN-1203) shows their previews in their place.
function AssistantText({ content: received, citedImages, live }: {
  content: string;
  citedImages?: readonly CitedImage[];
  /** The text is being written: it flows from its first word. */
  live?: boolean;
}) {
  const content = useSmoothText(received, { live });
  const cited = useMemo(
    () => (citedImages ? withCitedImages(content, citedImages) : null),
    [content, citedImages],
  );
  const rendered = useMemo(() => toAssistantMentionLinks(cited?.text ?? content), [cited, content]);
  if (!cited) {
    return (
      <MessageResponse components={ASSISTANT_COMPONENTS}>
        {rendered}
      </MessageResponse>
    );
  }
  return (
    <CitedImagesProvider refs={cited.refs}>
      <MessageResponse components={CITED_IMAGE_COMPONENTS}>
        {rendered}
      </MessageResponse>
    </CitedImagesProvider>
  );
}

// ── Message components ────────────────────────────────────────────────

const EMPTY_KEYS: readonly string[] = [];

/** What the person sent: their words in a bubble, or the card of a message minddy wrote (MIN-1359). */
function UserMessage({ message, receipt }: { message: AssistantMessage; receipt?: CodeReceipt | null }) {
  const card = usePromptCard(message.content, message.context);
  // A workflow leaves the message the person's own: its pill, then their words (MIN-1284).
  const workflow = useMemo(() => {
    const prompt = message.content ? readMinddyPrompt(message.content) : null;
    return prompt?.kind === "workflow" ? prompt : null;
  }, [message.content]);
  const text = workflow ? workflow.request : message.content;
  return (
    // The full 85% column, not the bubble's width: the context row
    // measures this room, and a short follow-up's bubble left it only
    // enough for its "+N".
    <div className="ml-auto flex w-full max-w-[85%] flex-col items-end gap-1">
      <MessageContextRow
        context={message.context}
        hiddenKeys={card?.recordChips ?? EMPTY_KEYS}
        resources={
          Array.isArray(message.metadata?.attachments)
            ? (message.metadata.attachments as ResourceLike[])
            : []
        }
      />
      {message.content && (
        <>
          {card ? <PromptCard content={card} text={message.content} /> : (
            /* The accent, toned down to a readable surface; the public
               documentation's Numo uses the same one (MessageContent).
               Its pills sit on the page's background, not on the tint. */
            <div className="chat-selectable mention-on-tint relative min-w-0 max-w-full break-words rounded-xl bg-[color-mix(in_oklab,var(--primary)_14%,var(--background))] px-4 py-2 text-sm leading-relaxed text-foreground [overflow-wrap:anywhere]">
              {workflow ? <WorkflowPill use={workflow.use} className={cn("bg-background", text ? "mt-1 mb-2 -ml-1" : "-mx-2")} /> : null}
              {text ? <ClampedBubble><UserText
                content={text}
                mentions={
                  Array.isArray(message.metadata?.mentions)
                    ? (message.metadata.mentions as AssistantMention[])
                    : []
                }
                skills={
                  Array.isArray(message.metadata?.skills)
                    ? (message.metadata.skills as AssistantSkillSelection[])
                    : []
                }
              /></ClampedBubble> : null}
            </div>
          )}
          <div className="-mt-0.5">
            <MessageActions text={text || message.content} sentAt={message.created_at} side="end" receipt={receipt} />
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Memoized, because a message already written never changes.
 *
 * The thread re-renders about four times per second while the model writes
 * (the stream pushes text at that pace). Without memoization each of those
 * renders redrew every message, markdown and DOM included, to change only
 * the last one; on a long session that saturated the main thread.
 *
 * It only works if the props keep their identity between renders:
 * a `message` stays the same object while it does not change, a host whose
 * `toolCallResults` change with each event passes them only to a message with
 * calls, and `onSeedCreated` must be a stable callback on the caller's side.
 */
export const ChatMessage = memo(function ChatMessage({
  message,
  toolCallResults,
  askUserHidden = false,
  askUserAnswer,
  seedLive = false,
  onSeedCreated,
  showCopyButton = true,
  pinCopyButton = false,
  afterContent,
  watchProposalsOutside = false,
  receipt,
}: ChatMessageProps) {
  const isUser = message.role === "user";
  const usageExhausted = parseNumoUsageExhausted(message.metadata);

  if (message.role === "tool" || message.role === "system") return null;

  return (
    <Message
      from={isUser ? "user" : "assistant"}
      className="group max-w-full gap-2"
    >
      <div className="flex w-full flex-col">
        {isUser ? (
          <UserMessage message={message} receipt={receipt} />
        ) : (
          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
            {message.content && (
              <>
                <MessageContent
                  // Full width, so a code block stretches across the answer.
                  className="chat-selectable relative w-full px-0 py-0 text-sm leading-relaxed text-foreground"
                >
                  <AssistantText
                    content={message.content}
                    citedImages={
                      Array.isArray(message.metadata?.citedImages)
                        ? (message.metadata.citedImages as CitedImage[])
                        : undefined
                    }
                  />
                </MessageContent>
                {afterContent ? <div className="w-full">{afterContent}</div> : null}
                {showCopyButton && (
                  <div className="-mt-1">
                    <MessageActions
                      text={message.content}
                      sentAt={message.created_at}
                      side="start"
                      pinned={pinCopyButton}
                    />
                  </div>
                )}
              </>
            )}

            {usageExhausted ? (
              <NumoUsageExhaustedCard details={usageExhausted} />
            ) : null}

            {message.tool_calls && message.tool_calls.length > 0 && (
              <ToolCallList
                items={toolCallItemsOf(message.tool_calls, toolCallResults)}
                askUserHidden={askUserHidden}
                askUserAnswer={askUserAnswer}
                seedLive={seedLive}
                onSeedCreated={onSeedCreated}
                watchProposals={!watchProposalsOutside}
              />
            )}
          </div>
        )}
      </div>
    </Message>
  );
});

// A streaming message, not stored yet.
export function StreamingMessage({
  content,
  activeToolCalls,
}: {
  content: string;
  activeToolCalls: ToolCallItem[];
}) {
  const hasContent = content.length > 0;
  const hasToolCalls = activeToolCalls.length > 0;

  if (!hasContent && !hasToolCalls) return null;

  return (
    <Message from="assistant" className="group max-w-full gap-2">
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        {hasContent && (
          <MessageContent className="px-0 py-0 text-sm leading-relaxed text-foreground">
            <AssistantText content={content} live />
          </MessageContent>
        )}
        {hasToolCalls && (
          <ToolCallList
            items={activeToolCalls}
            // A question asked during the stream gets no line: once the turn
            // ends, the question card takes the composer's place.
            askUserHidden
            // Streamed calls sit in the turn's folded work: the shell draws a
            // reminder's approval card under the answer.
            watchProposals={false}
          />
        )}
      </div>
    </Message>
  );
}
