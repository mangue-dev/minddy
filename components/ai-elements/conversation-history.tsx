"use client";

import {
  Component, createContext, createRef, startTransition, useContext, useEffect, useState, type ReactNode,
} from "react";

/**
 * A long thread, mounted in steps (MIN-1376). Each message is a Markdown
 * document: a conversation mounted whole froze the page for as long as it was
 * long, when switching to it and when unfolding the work of a turn. What fills
 * the window mounts at once, and the rest follows a few items at a time.
 */

const FRAME_MS = 16;

/**
 * Called once items were added above `line`, whose top was at `top`: keeps on
 * screen what was there. Null outside a `Conversation`.
 */
export type KeepPlace = (line: Element, top: number) => void;
export const KeepPlaceContext = createContext<KeepPlace | null>(null);

/** How many items fill the window, when the shortest one takes `pitch` px. */
export const itemsPerWindow = (pitch: number) => Math.ceil(window.innerHeight / pitch);

export interface MountedRange {
  start: number;
  /** `Infinity` once new items at the end mount as they come. */
  end: number;
}

/**
 * The items to mount, which grows to all of them from the range `first` gives.
 * `delay` holds the first step back.
 */
export function useMountedRange(total: number, first: () => MountedRange, { step, delay = FRAME_MS }: {
  step: number; delay?: number;
}): [MountedRange, (range: MountedRange) => void] {
  const [initial] = useState(first);
  const [range, setRange] = useState(initial);
  useEffect(() => {
    if (range.start === 0 && range.end >= total) return;
    const timer = setTimeout(() => startTransition(() => setRange((current) => ({
      start: Math.max(0, current.start - step), end: current.end + step,
    }))), range === initial ? delay : FRAME_MS);
    return () => clearTimeout(timer);
  }, [range, initial, total, step, delay]);
  return [range, setRange];
}

interface EarlierItemsProps {
  start: number;
  keepPlace: KeepPlace | null;
}

/** Stands where the items still to mount will come, and reads the place to keep just before each step. */
class EarlierItems extends Component<EarlierItemsProps> {
  private readonly marker = createRef<HTMLSpanElement>();

  getSnapshotBeforeUpdate(before: EarlierItemsProps) {
    const line = before.start > this.props.start ? this.marker.current?.nextElementSibling : null;
    return line ? { line, top: line.getBoundingClientRect().top } : null;
  }

  componentDidUpdate(_props: EarlierItemsProps, _state: unknown, place: { line: Element; top: number } | null) {
    if (place) this.props.keepPlace?.(place.line, place.top);
  }

  render() {
    return this.props.start > 0 ? <span ref={this.marker} hidden /> : null;
  }
}

/** The mounted part of `items`, each of them keyed. */
export function MountedItems({ items, range }: { items: readonly ReactNode[]; range: MountedRange }) {
  const keepPlace = useContext(KeepPlaceContext);
  return <><EarlierItems start={range.start} keepPlace={keepPlace} />{items.slice(range.start, range.end)}</>;
}

/** The height (px) of the shortest message with the gap under it. */
const MESSAGE_PITCH = 60;
const EARLIER_MESSAGES = 4;

/** The messages and turns of a thread, which opens on the last ones. */
export function ConversationHistory({ conversationId, children }: {
  /** The conversation shown; `null` until a new one is stored. */
  conversationId: string | null;
  children: readonly ReactNode[];
}) {
  const inConversation = useContext(KeepPlaceContext) !== null;
  const total = children.length;
  const last = (): MountedRange => ({
    start: inConversation ? Math.max(0, total - itemsPerWindow(MESSAGE_PITCH)) : 0, end: Infinity,
  });
  const [range, setRange] = useMountedRange(total, last, { step: EARLIER_MESSAGES });
  const [shown, setShown] = useState({ conversationId, empty: total === 0 });
  // Another conversation, or the messages of the one that opens, read after it.
  const opens = (shown.conversationId !== null && shown.conversationId !== conversationId) || (shown.empty && total > 0);
  if (opens || shown.conversationId !== conversationId) {
    setShown({ conversationId, empty: total === 0 });
    if (opens) setRange(last());
  }
  return <MountedItems items={children} range={range} />;
}
