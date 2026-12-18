import { z } from "zod";

import type { CodeEvent, CodeEventOf } from "./events";

/**
 * The text an agent is writing, followed live from the owner's other devices
 * (MIN-1213). Client-safe: the machine that runs the session, the server
 * route and the following page share it.
 *
 * `text_delta` events are never persisted: the final `text` replaces them.
 * The machine that runs the session (a runner or the desktop app) sends the
 * text being written to `POST /api/code-sessions/[id]/live` every
 * `CODE_LIVE_INTERVAL_MS`. The server seals each batch under a key derived
 * from the owner's own key and broadcasts it on the owner's private user
 * topic, where no one else listens. A following page fetches that key from
 * the same route, opens the batches in the browser and shows the text until
 * the saved `text` replaces it. Nothing is stored; a lost batch only delays
 * the text to the next snapshot or to the saved message.
 */

/** How often the running machine sends the text written since its last send. */
export const CODE_LIVE_INTERVAL_MS = 200;
/** How often a message is sent whole, so a page that joins late, or lost a batch, catches up. */
export const CODE_LIVE_SNAPSHOT_MS = 2_000;
/** Longest message sent whole; past it, only what is added, and a late page waits for the saved text. */
export const CODE_LIVE_SNAPSHOT_MAX_CHARS = 32_000;
/** Longest text one item carries. */
export const CODE_LIVE_ITEM_MAX_CHARS = 32_000;
/** Messages one batch carries at most. */
export const CODE_LIVE_ITEMS_MAX = 20;
/** Size of a batch the route accepts, as JSON text. */
export const CODE_LIVE_BODY_MAX_CHARS = 200_000;
/** The broadcast event on the user topic. */
export const CODE_LIVE_EVENT = "code_live";
/** Version of the sealed envelope and of the key derivation. */
export const CODE_LIVE_FORMAT = 1;

/**
 * Part of a message being written: `text` goes at offset `start` of the
 * message's text so far. `start` 0 carries the message whole. `seq` and `at`
 * are those of the message's first delta, which place it in the conversation.
 */
export const codeLiveItemSchema = z.object({
  messageId: z.string().min(1).max(200),
  parent: z.string().min(1).max(200).optional(),
  seq: z.number().int().nonnegative(),
  at: z.iso.datetime({ offset: true }),
  start: z.number().int().nonnegative().max(200_000),
  text: z.string().max(CODE_LIVE_ITEM_MAX_CHARS),
});

export type CodeLiveItem = z.infer<typeof codeLiveItemSchema>;

export const codeLiveBatchSchema = z.object({
  items: z.array(codeLiveItemSchema).min(1).max(CODE_LIVE_ITEMS_MAX),
});

/** What the broadcast carries: the session it is about, and the sealed batch. */
export const codeLiveEnvelopeSchema = z.object({
  v: z.literal(CODE_LIVE_FORMAT),
  sessionId: z.string().min(1).max(200),
  /** Version of the owner's key the batch's key derives from. */
  keyVersion: z.number().int().positive(),
  iv: z.string().regex(/^[A-Za-z0-9_-]{16}$/),
  /** AES-256-GCM ciphertext followed by its 16-byte tag, base64url. */
  data: z.string().min(22).max(400_000).regex(/^[A-Za-z0-9_-]+$/),
});

export type CodeLiveEnvelope = z.infer<typeof codeLiveEnvelopeSchema>;

/** The additional data each batch is bound to: a batch never opens for another session or owner. */
export function codeLiveAad(sessionId: string, ownerId: string, keyVersion: number): string {
  return `minddy-code-live-v${CODE_LIVE_FORMAT}:${sessionId.toLowerCase()}:${ownerId.toLowerCase()}:${keyVersion}`;
}

/** What the route answers the running machine. `off`: the instance has no key to seal with; stop sending. */
export type CodeLivePublishResult = "sent" | "off";

interface ProducerDraft {
  messageId: string;
  parent?: string;
  seq: number;
  at: string;
  text: string;
  sent: number;
  snapshotAt: number;
}

export interface CodeLivePublisherOptions {
  publish(items: CodeLiveItem[]): Promise<CodeLivePublishResult>;
  intervalMs?: number;
  now?(): number;
}

/**
 * Collects the deltas of one session and sends them in short batches, one
 * request at a time. Best-effort: a failed send is not retried, the next
 * snapshot covers it.
 */
export class CodeLiveTextPublisher {
  private readonly drafts = new Map<string, ProducerDraft>();
  private readonly dirty = new Set<string>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private sending = false;
  private off = false;

  constructor(private readonly options: CodeLivePublisherOptions) {}

  /** Takes the session's new events: deltas extend their message, a final text ends it. */
  add(events: readonly CodeEvent[]): void {
    if (this.off) return;
    for (const event of events) {
      if (event.type === "text_delta") this.extend(event);
      else if (event.type === "text") this.forget(event.messageId);
      else if (event.type === "turn_finished" && !event.parent) this.clear();
    }
    if (this.dirty.size > 0) this.schedule();
  }

  /** The CLI stopped: nothing more is coming. */
  clear(): void {
    this.drafts.clear();
    this.dirty.clear();
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private extend(event: CodeEventOf<"text_delta">): void {
    let draft = this.drafts.get(event.messageId);
    if (!draft) {
      draft = {
        messageId: event.messageId, ...(event.parent ? { parent: event.parent } : {}),
        seq: event.seq, at: event.at, text: "", sent: 0, snapshotAt: 0,
      };
      this.drafts.set(event.messageId, draft);
    }
    draft.text += event.delta;
    this.dirty.add(event.messageId);
  }

  private forget(messageId: string): void {
    this.drafts.delete(messageId);
    this.dirty.delete(messageId);
  }

  private schedule(): void {
    if (this.timer || this.sending) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.send();
    }, this.options.intervalMs ?? CODE_LIVE_INTERVAL_MS);
  }

  /** The items of the messages that moved since the last send. */
  private take(): CodeLiveItem[] {
    const now = this.options.now?.() ?? Date.now();
    const items: CodeLiveItem[] = [];
    for (const messageId of this.dirty) {
      if (items.length >= CODE_LIVE_ITEMS_MAX) break;
      this.dirty.delete(messageId);
      const draft = this.drafts.get(messageId);
      if (!draft || draft.text.length === draft.sent) continue;
      const whole = draft.text.length <= CODE_LIVE_SNAPSHOT_MAX_CHARS &&
        (draft.sent === 0 || now - draft.snapshotAt >= CODE_LIVE_SNAPSHOT_MS);
      const start = whole ? 0 : draft.sent;
      const text = draft.text.slice(start, start + CODE_LIVE_ITEM_MAX_CHARS);
      if (whole) draft.snapshotAt = now;
      draft.sent = start + text.length;
      // What did not fit goes in the next batch.
      if (draft.sent < draft.text.length) this.dirty.add(messageId);
      items.push({
        messageId, ...(draft.parent ? { parent: draft.parent } : {}),
        seq: draft.seq, at: draft.at, start, text,
      });
    }
    return items;
  }

  private async send(): Promise<void> {
    const items = this.take();
    if (items.length === 0) return;
    this.sending = true;
    try {
      if (await this.options.publish(items) === "off") {
        this.off = true;
        this.clear();
      }
    } catch {
      // Best-effort: the next snapshot or the saved text makes up for it.
    } finally {
      this.sending = false;
      if (this.dirty.size > 0) this.schedule();
    }
  }
}

/** A message being written, as a following page holds it. */
export interface CodeLiveDraft {
  messageId: string;
  parent?: string;
  seq: number;
  at: string;
  text: string;
}

export type CodeLiveDrafts = ReadonlyMap<string, CodeLiveDraft>;

/**
 * Applies a batch to the drafts a page holds. An item that starts past the
 * text held (a batch was lost, or the page joined late) waits for the next
 * snapshot. Returns `drafts` itself when nothing changed.
 */
export function applyCodeLiveItems(drafts: CodeLiveDrafts, items: readonly CodeLiveItem[]): CodeLiveDrafts {
  let next: Map<string, CodeLiveDraft> | null = null;
  for (const item of items) {
    const held = (next ?? drafts).get(item.messageId);
    let text: string;
    if (item.start === 0) text = item.text;
    else if (held && item.start <= held.text.length) text = held.text.slice(0, item.start) + item.text;
    else continue;
    if (held?.text === text) continue;
    next ??= new Map(drafts);
    next.set(item.messageId, {
      messageId: item.messageId, ...(item.parent ? { parent: item.parent } : {}),
      seq: item.seq, at: item.at, text,
    });
  }
  return next ?? drafts;
}

/**
 * Drops the drafts the saved events made useless: their message's final text
 * is saved, or a later top-level turn ended without it (the turn was cut).
 */
export function pruneCodeLiveDrafts(drafts: CodeLiveDrafts, saved: readonly CodeEvent[]): CodeLiveDrafts {
  if (drafts.size === 0) return drafts;
  const finished = new Set<string>();
  let lastTurnEnd = -1;
  for (const event of saved) {
    if (event.type === "text") finished.add(event.messageId);
    else if (event.type === "turn_finished" && !event.parent && event.seq > lastTurnEnd) lastTurnEnd = event.seq;
  }
  let next: Map<string, CodeLiveDraft> | null = null;
  for (const draft of drafts.values()) {
    if (finished.has(draft.messageId) || draft.seq < lastTurnEnd) {
      next ??= new Map(drafts);
      next.delete(draft.messageId);
    }
  }
  return next ?? drafts;
}

/** The drafts as the events the chat already draws a message being written from. */
export function codeLiveDraftEvents(drafts: CodeLiveDrafts): CodeEvent[] {
  return [...drafts.values()].filter((draft) => draft.text.length > 0).map((draft) => ({
    type: "text_delta", seq: draft.seq, at: draft.at, messageId: draft.messageId, delta: draft.text,
    ...(draft.parent ? { parent: draft.parent } : {}),
  }));
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

/** Imports the raw key the route gives the owner, for decryption only. */
export function importCodeLiveKey(raw: string): Promise<CryptoKey> {
  const bytes = fromBase64Url(raw);
  if (bytes.length !== 32) throw new Error("Invalid live key");
  return crypto.subtle.importKey("raw", bytes, { name: "AES-GCM" }, false, ["decrypt"]);
}

/**
 * Opens a broadcast batch with the session's key. Null for a batch that does
 * not open, or not as a batch: another session's, another owner's, altered.
 */
export async function openCodeLiveEnvelope(key: CryptoKey, envelope: CodeLiveEnvelope,
  ownerId: string): Promise<CodeLiveItem[] | null> {
  try {
    const plain = await crypto.subtle.decrypt({
      name: "AES-GCM", iv: fromBase64Url(envelope.iv),
      additionalData: new TextEncoder().encode(codeLiveAad(envelope.sessionId, ownerId, envelope.keyVersion)),
    }, key, fromBase64Url(envelope.data));
    const parsed = codeLiveBatchSchema.safeParse(JSON.parse(new TextDecoder().decode(plain)));
    return parsed.success ? parsed.data.items : null;
  } catch {
    return null;
  }
}
