"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { animate } from "framer-motion";
import { useTranslations } from "next-intl";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { useScrollFade } from "@/lib/use-scroll-fade";
import { KeepPlaceContext } from "./conversation-history";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react";

/**
 * Scrolling conversation thread.
 *
 * It never follows an answer while it is written: the view does not move a
 * single pixel, so the reader reads what they read, and the scroll-to-bottom
 * button says there is more below. The thread only moves on a user gesture:
 *
 * - opening a conversation shows its end, and keeps it in view while the
 *   thread finishes laying out;
 * - sending a message brings that message near the top of the view, with the
 *   rest of the view kept free under it (MIN-1323). The answer is written in
 *   that space, and can be read from its start without scrolling;
 * - the button goes to the end.
 *
 * The column it sits in scrolls it too: the composer is beside the thread, not
 * inside it, and a wheel gesture around the composer would otherwise do nothing
 * (MIN-1306).
 */

/** Tolerance (px) under which one considers oneself “at the bottom”: smooth scrolling
 * rarely stops at the pixel level, and the button would blink for half a pixel. */
const BOTTOM_SLACK = 24;

/** The space left above the message sent (px). Less than the gap between two
 *  messages plus the inner margin of a Copy button, so the one under the
 *  previous answer is out of view; enough to clear most of the 2rem edge fade. */
const SENT_PEEK = 28;

/** How long (ms) an opened thread is held on its end: its Markdown, images and
 *  file lists take their height after the first paint. */
const OPENING_MS = 1500;

/** The share of the view a sent message may take. A longer one shows its end,
 *  so its answer always has room under it. */
const SENT_SHARE = 0.5;

const SENT_SELECTOR = '[data-from="user"]';

/** The last message sent that is on screen: one folded away with the work of
 *  its turn is clipped by the block it sits in. */
function lastSentMessage(content: HTMLElement): { node: Element; block: Element } | null {
  for (const node of [...content.querySelectorAll(SENT_SELECTOR)].reverse()) {
    let block: Element = node;
    while (block.parentElement && block.parentElement !== content) block = block.parentElement;
    if (node.getBoundingClientRect().bottom <= block.getBoundingClientRect().bottom + 1) {
      return { node, block };
    }
  }
  return null;
}

/** The scroll position that shows a sent message with room for its answer. */
export function sentMessageTop(
  message: { top: number; bottom: number },
  viewHeight: number,
  first: boolean,
): number {
  const showsItsEnd = message.bottom - viewHeight * SENT_SHARE;
  // The first message has nothing to leave behind: it moves only if it is long.
  const top = first ? showsItsEnd : Math.max(message.top - SENT_PEEK, showsItsEnd);
  return Math.max(0, Math.round(top));
}

/** Whether something between `target` and `column` has its own content to
 *  scroll, such as a long draft or a list. It keeps the gesture even at its
 *  end, so that finishing a draft does not send the thread away. */
function scrollsItself(target: Element, column: Element): boolean {
  for (let node: Element | null = target; node && node !== column; node = node.parentElement) {
    if (node.scrollHeight > node.clientHeight && /^(auto|scroll)$/.test(getComputedStyle(node).overflowY)) {
      return true;
    }
  }
  return false;
}

/** The vertical distance (px) a wheel gesture asks for, 0 when it is a zoom
 *  or a horizontal gesture. */
function wheelDistance(event: WheelEvent, viewHeight: number): number {
  // Ctrl-wheel is also how trackpads report pinch-to-zoom.
  if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return 0;
  if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) return event.deltaY * 16;
  if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) return event.deltaY * viewHeight;
  return event.deltaY;
}

type ConversationContextValue = {
  scrollRef: RefObject<HTMLDivElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  /** Recalculates `isAtBottom` — plugged into scrolling AND content size. */
  measure: () => void;
  /** The same after the thread changed size, which one just opened follows. */
  settle: () => void;
  isAtBottom: boolean;
  scrollToBottom: () => void;
  /** Keeps the space reserved under the message sent right after a reflow.
   *  True when the view was still on that message, and stays on it. */
  settleSent: () => boolean;
  /** The reader scrolls: the thread lets go of the message sent. */
  release: () => void;
};

const ConversationContext = createContext<ConversationContextValue | null>(null);

function useConversationContext(): ConversationContextValue {
  const context = useContext(ConversationContext);
  if (!context) {
    throw new Error("Conversation parts must be used within <Conversation>");
  }
  return context;
}

export type ConversationProps = Omit<ComponentProps<"div">, "children" | "ref"> & {
  children: ReactNode;
  /** The conversation shown; `null` until a new one is stored. */
  conversationId: string | null;
  /** How many messages of the user show as a bubble: one more is a message sent. */
  sentCount: number;
  /** How many answers to a question were given, which show no bubble. */
  replyCount?: number;
};

export const Conversation = ({
  className,
  conversationId,
  sentCount,
  replyCount = 0,
  children,
  ...props
}: ConversationProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  /** The message sent last: where the view rests on it, where it glides from, and whether it still does. */
  const sent = useRef<{ top: number; from: number; first: boolean; held: boolean } | null>(null);
  const glide = useRef<{ stop: () => void } | null>(null);
  const blocksObserver = useRef<ResizeObserver | null>(null);
  /** The thread was just opened: `until` starts once it has something to show,
   *  `height` is the one it was last held on. */
  const opening = useRef<{ until: number | null; height: number } | null>(null);

  const measure = useCallback(() => {
    const node = scrollRef.current;
    // On its way to the message sent, the view is not “above the bottom”: the
    // button would flash.
    if (!node || glide.current) return;
    // Away from the end with nothing that grew: the reader left it.
    if (opening.current?.until != null && opening.current.height === node.scrollHeight &&
      node.scrollHeight - node.scrollTop - node.clientHeight > BOTTOM_SLACK) {
      opening.current = null;
    }
    if (sent.current && Math.abs(node.scrollTop - sent.current.top) > BOTTOM_SLACK) {
      sent.current.held = false;
    }
    setIsAtBottom(
      node.scrollHeight - node.scrollTop - node.clientHeight <= BOTTOM_SLACK
    );
  }, []);

  const release = useCallback(() => {
    glide.current?.stop();
    glide.current = null;
    opening.current = null;
    if (sent.current) sent.current.held = false;
  }, []);

  /** Reads where the message sent is now, and keeps a full view from there. */
  const reserve = useCallback(() => {
    const scroller = scrollRef.current;
    const content = contentRef.current;
    if (!scroller || !content || !sent.current) return;
    const message = lastSentMessage(content);
    if (!message) return;
    const origin = content.getBoundingClientRect().top;
    const rect = message.node.getBoundingClientRect();
    sent.current.top = sentMessageTop(
      { top: rect.top - origin, bottom: rect.bottom - origin },
      scroller.clientHeight,
      sent.current.first,
    );
    // `100%` is the height of the view: a composer that grows or shrinks needs
    // no new measure, and the browser never has to clamp the scroll position.
    content.style.minHeight = `calc(${sent.current.top}px + 100%)`;
  }, []);

  const settleSent = useCallback(() => {
    reserve();
    if (!sent.current?.held || !scrollRef.current) return false;
    if (!glide.current) scrollRef.current.scrollTop = sent.current.top;
    return true;
  }, [reserve]);

  /** What the last step left to correct (px): the browser rounds a scroll position, and there are many steps. */
  const misplaced = useRef(0);
  /** Earlier messages were mounted above `line` (conversation-history.tsx): what is read stays in place. */
  const keepPlace = useCallback((line: Element, top: number) => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const view = scroller.getBoundingClientRect();
    // Below what is read, they push nothing the reader looks at.
    if (top > view.top + view.height / 2) return;
    const place = top - misplaced.current;
    const added = line.getBoundingClientRect().top - place;
    // First the room under the message sent, or the scroll would stop short of
    // it. A glide moves with the message, not by `added`: the browser may have
    // made up for a part itself.
    const before = sent.current?.top ?? 0;
    reserve();
    if (sent.current) sent.current.from += sent.current.top - before;
    scroller.scrollTop += added;
    misplaced.current = line.getBoundingClientRect().top - place;
  }, [reserve]);

  const showEnd = useCallback(() => {
    release();
    blocksObserver.current?.disconnect();
    sent.current = null;
    if (contentRef.current) contentRef.current.style.minHeight = "";
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [release]);

  /** Holds a thread that was just opened on its end. A hidden or empty one waits. */
  const holdEnd = useCallback(() => {
    const node = scrollRef.current;
    if (!node || !opening.current) return;
    if (opening.current.until !== null && Date.now() > opening.current.until) {
      opening.current = null;
      return;
    }
    if (!node.clientHeight || !contentRef.current?.childElementCount) return;
    opening.current = { until: opening.current.until ?? Date.now() + OPENING_MS, height: node.scrollHeight };
    node.scrollTop = node.scrollHeight;
  }, []);

  const settle = useCallback(() => {
    holdEnd();
    measure();
  }, [holdEnd, measure]);

  const showSent = useCallback((first: boolean) => {
    const scroller = scrollRef.current;
    const content = contentRef.current;
    const message = content ? lastSentMessage(content) : null;
    if (!scroller || !content || !message) return showEnd();
    release();
    sent.current = { top: 0, from: scroller.scrollTop, first, held: true };
    reserve();
    // What is above can still change height, such as the work of the turn
    // before, which folds as this message leaves.
    blocksObserver.current?.disconnect();
    blocksObserver.current = new ResizeObserver(() => settleSent());
    for (const block of content.children) {
      blocksObserver.current.observe(block);
      if (block === message.block) break;
    }
    if (first || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      scroller.scrollTop = sent.current.top;
      return;
    }
    glide.current = animate(0, 1, {
      ...transitions.shell,
      onUpdate: (progress) => {
        // Read each time: the place to reach moves when a block above folds.
        if (sent.current) scroller.scrollTop = sent.current.from + (sent.current.top - sent.current.from) * progress;
      },
      onComplete: () => {
        glide.current = null;
        measure();
      },
    });
  }, [measure, release, reserve, settleSent, showEnd]);

  /** Shows the end of the thread that opens. The first message of a turn that
   *  just started keeps its room, as long as the end shows from there too. */
  const open = useCallback((starting: boolean) => {
    showEnd();
    const scroller = scrollRef.current;
    const content = contentRef.current;
    const message = starting && content ? lastSentMessage(content) : null;
    if (scroller && content && message && scroller.clientHeight) {
      const bottom = message.node.getBoundingClientRect().bottom - content.getBoundingClientRect().top;
      const top = sentMessageTop({ top: 0, bottom }, scroller.clientHeight, true);
      if (scroller.scrollHeight <= top + scroller.clientHeight) return showSent(true);
    }
    opening.current = { until: null, height: 0 };
    holdEnd();
  }, [holdEnd, showEnd, showSent]);

  const scrollToBottom = useCallback(() => {
    const node = scrollRef.current;
    if (!node) return;
    release();
    node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
  }, [release]);

  useEffect(() => {
    const root = rootRef.current;
    const column = root?.parentElement;
    if (!root || !column) return;
    const onWheel = (event: WheelEvent) => {
      const scroller = scrollRef.current;
      const target = event.target;
      // Over the thread itself, the browser scrolls it.
      if (!scroller || event.defaultPrevented || !(target instanceof Element) || root.contains(target)) return;
      const distance = wheelDistance(event, scroller.clientHeight);
      if (!distance || scrollsItself(target, column)) return;
      release();
      scroller.scrollTop += distance;
    };
    column.addEventListener("wheel", onWheel, { passive: true });
    return () => column.removeEventListener("wheel", onWheel);
  }, [release]);

  // useLayoutEffect → before painting, so no flash of the top of the thread.
  const shown = useRef<{ conversationId: string | null; sentCount: number; replyCount: number } | null>(null);
  const busy = Boolean(props["aria-busy"]);
  useLayoutEffect(() => {
    const before = shown.current;
    shown.current = { conversationId, sentCount, replyCount };
    // A new conversation that gets its id is still the one on screen.
    const same = before !== null &&
      (before.conversationId === conversationId || before.conversationId === null);
    if (!same) {
      open(sentCount === 1 && busy);
    } else if (opening.current && before.sentCount === 0 && sentCount > 0) {
      // The messages of the conversation that opens, read after it.
      open(sentCount === 1 && busy);
    } else if (sentCount === before.sentCount + 1) {
      showSent(sentCount === 1);
    } else if (sentCount > before.sentCount) {
      showEnd();
    } else if (replyCount > before.replyCount && scrollRef.current) {
      release();
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
    measure();
    // Only what the thread shows moves it, never the turn starting or ending.
  }, [conversationId, sentCount, replyCount]); // eslint-disable-line react-hooks/exhaustive-deps

  // Also runs when an <Activity> hides the thread: shown again, it opens anew.
  useLayoutEffect(() => () => {
    glide.current?.stop();
    glide.current = null;
    blocksObserver.current?.disconnect();
    shown.current = null;
  }, []);

  return (
    <ConversationContext.Provider
      value={{ scrollRef, contentRef, measure, settle, isAtBottom, scrollToBottom, settleSent, release }}
    >
      <div
        ref={rootRef}
        className={cn("relative flex-1 overflow-y-hidden", className)}
        role="log"
        {...props}
      >
        <KeepPlaceContext.Provider value={keepPlace}>{children}</KeepPlaceContext.Provider>
      </div>
    </ConversationContext.Provider>
  );
};

export type ConversationContentProps = ComponentProps<"div">;

export const ConversationContent = ({
  className,
  ...props
}: ConversationContentProps) => {
  const { scrollRef, contentRef, measure, settle, settleSent, release } = useConversationContext();
  const {
    ref: fadeRef,
    scrollProps: { onScroll: updateFade, style: fadeStyle },
  } = useScrollFade<HTMLDivElement>();
  const setScrollRef = useCallback(
    (node: HTMLDivElement | null) => {
      scrollRef.current = node;
      fadeRef(node);
    },
    [fadeRef, scrollRef],
  );
  // What the reader is looking at: the bottom, or the first visible message
  // and its offset. A width change (the panel switching compact ⇄ expanded)
  // reflows every message, and the thread would otherwise land elsewhere.
  // Recorded on scroll, one frame at a time; restored only when the WIDTH
  // changes, never when Numo's answer grows (the thread does not follow it).
  const reading = useRef<{ atBottom: boolean; node: Element | null; offset: number }>({
    atBottom: true,
    node: null,
    offset: 0,
  });
  const readingFrame = useRef<number | null>(null);
  const rememberReading = useCallback(() => {
    if (readingFrame.current !== null) return;
    readingFrame.current = requestAnimationFrame(() => {
      readingFrame.current = null;
      const scroller = scrollRef.current;
      const content = contentRef.current;
      if (!scroller || !content) return;
      const top = scroller.getBoundingClientRect().top;
      const atBottom =
        scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight <= BOTTOM_SLACK;
      let node: Element | null = null;
      let offset = 0;
      for (const child of content.children) {
        const rect = child.getBoundingClientRect();
        if (rect.bottom > top) {
          node = child;
          offset = rect.top - top;
          break;
        }
      }
      reading.current = { atBottom, node, offset };
    });
  }, [contentRef, scrollRef]);
  useEffect(() => () => {
    if (readingFrame.current !== null) cancelAnimationFrame(readingFrame.current);
  }, []);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    let width = scroller.clientWidth;
    const observer = new ResizeObserver(() => {
      settle();
      if (scroller.clientWidth === width) return;
      width = scroller.clientWidth;
      const { atBottom, node, offset } = reading.current;
      if (settleSent()) return;
      if (atBottom) scroller.scrollTop = scroller.scrollHeight;
      else if (node?.isConnected) {
        scroller.scrollTop += node.getBoundingClientRect().top - scroller.getBoundingClientRect().top - offset;
      }
    });
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [scrollRef, settle, settleSent]);

  const handleScroll = useCallback(() => {
    measure();
    updateFade();
    rememberReading();
  }, [measure, updateFade, rememberReading]);

  // The content grows UNDER the user while Numo writes: without observing its
  // waist, “am I down?” » would only refresh with the next gesture of
  // scrolling — and the back button at the bottom would never appear.
  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const observer = new ResizeObserver(settle);
    observer.observe(content);
    return () => observer.disconnect();
  }, [contentRef, settle]);

  return (
    <div
      ref={setScrollRef}
      onScroll={handleScroll}
      onWheel={release}
      onTouchMove={release}
      className="scrollbar-pane-inset h-full w-full overflow-y-auto"
      style={{
        scrollbarGutter: "stable both-edges",
        ...fadeStyle,
      }}
    >
      <div
        ref={contentRef}
        className={cn("flex flex-col gap-8 p-4", className)}
        {...props}
      />
    </div>
  );
};

export type ConversationScrollButtonProps = ComponentProps<typeof Button>;

export const ConversationScrollButton = ({
  className,
  ...props
}: ConversationScrollButtonProps) => {
  const tc = useTranslations("Common");
  const { isAtBottom, scrollToBottom } = useConversationContext();

  return (
    !isAtBottom && (
      <AppTooltip label={tc("scrollToBottom")}>
        <Button
          aria-label={tc("scrollToBottom")}
          className={cn(
            "absolute bottom-4 left-[50%] translate-x-[-50%] rounded-full",
            className
          )}
          onClick={scrollToBottom}
          size="icon"
          type="button"
          variant="outline"
          {...props}
        >
          <HugeiconsIcon icon={ArrowDown01Icon} className="size-4" />
        </Button>
      </AppTooltip>
    )
  );
};
