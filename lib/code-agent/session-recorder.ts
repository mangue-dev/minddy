import type { DesktopCodeBridge } from "@/lib/desktop/bridge";
import { hasBackgroundCommand } from "./background-commands";
import type { CodeEventMessage } from "./desktop";
import { CodeEventPersister } from "./event-persister";
import type { CodeEvent } from "./events";
import { CodeLiveTextPublisher, type CodeLiveItem, type CodeLivePublishResult } from "./live-text";
import type { CodeSession, CodeSessionDetail, CodeSessionStatus, UpdateCodeSessionInput } from "./sessions";
import { codeActivity, codeSessionPatch, codeSessionStatusOf, interruptedCodeTurn, lastCodeSeq, mergeCodeEvents } from "./session-state";

/**
 * Records the sessions this computer runs (MIN-1132). A recorder takes one
 * session's events as the desktop delivers them, saves the finished ones in
 * batches (at the end of a turn, and every few seconds while it runs) and
 * keeps the stored session current: status, heartbeat, the CLI's own session
 * id, branch and permission mode.
 *
 * Recorders live outside the chat: a conversation whose chat is closed keeps
 * being saved while its CLI runs. The chat holds the recorder of the session
 * it shows; `CodeSessionKeeper` opens those of the sessions nobody shows.
 */

/** Heartbeat while a turn runs; boards treat a session silent for 5 minutes as stopped. */
export const CODE_HEARTBEAT_MS = 60_000;

/**
 * How long live text waits for more before it is taken in. A CLI sends it a
 * few words at a time, and each arrival re-reads the whole conversation, here
 * and in the chat; shown text flows at its own pace (`lib/use-smooth-text.ts`),
 * so the wait does not show.
 */
export const CODE_TEXT_BATCH_MS = 100;

// A turn's start and what became of a message too, so that another device shows them at once.
const SAVES_AT_ONCE = new Set<CodeEvent["type"]>([
  "user_message", "message_read", "message_failed", "turn_started", "turn_finished", "question", "approval", "session", "background_command",
]);

export interface CodeRecorderDeps {
  bridge: Pick<DesktopCodeBridge, "attach" | "onEvent">;
  append(sessionId: string, events: CodeEvent[]): Promise<unknown>;
  update(sessionId: string, change: UpdateCodeSessionInput): Promise<CodeSession>;
  /**
   * How often a running turn's events are saved. A runner, only ever watched
   * from another device, saves more often than a desktop app.
   */
  persistIntervalMs?: number;
  /**
   * Sends the text being written to the owner's other devices (MIN-1213,
   * `live-text.ts`). Without it, they see each message once it is saved.
   */
  publishLive?(sessionId: string, items: CodeLiveItem[]): Promise<CodeLivePublishResult>;
}

/** What the chat draws; a new object each time something changed. */
export interface CodeRecorderState {
  session: CodeSession;
  events: CodeEvent[];
  /** The CLI's process is alive. */
  running: boolean;
}

type IncomingListener = (events: readonly CodeEvent[], ended: boolean) => void;
type SessionEventsListener = (
  session: CodeSession,
  events: readonly CodeEvent[],
  /** Where the session stands after these events, as saved. */
  status: CodeSessionStatus,
) => void;

/** What the person picks for the next turn, shown before it is saved. */
const PICKED = ["model", "effort", "fastMode", "permissionMode", "accountId"] as const satisfies ReadonlyArray<keyof CodeSession & keyof UpdateCodeSessionInput>;

export class CodeSessionRecorder {
  private current: CodeRecorderState;
  private readonly saver: CodeEventPersister;
  private readonly live: CodeLiveTextPublisher | null;
  private sentStatus: CodeSessionStatus | null;
  private lastStatus: CodeSessionStatus;
  private patches: Promise<unknown> = Promise.resolve();
  /** The changes not saved yet, in order. */
  private readonly unsaved = new Set<UpdateCodeSessionInput>();
  private heartbeat: ReturnType<typeof setInterval> | null = null;
  /** Live text received and not taken in yet, in order. */
  private incomingText: CodeEvent[] = [];
  private textTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly watchers = new Set<() => void>();
  private readonly listeners = new Set<IncomingListener>();

  constructor(private readonly deps: CodeRecorderDeps, detail: CodeSessionDetail) {
    this.current = { session: detail.session, events: detail.events, running: false };
    this.sentStatus = detail.session.status;
    this.lastStatus = detail.session.status;
    this.saver = new CodeEventPersister({
      persistedSeq: lastCodeSeq(detail.events),
      append: (batch) => deps.append(detail.session.id, batch),
      ...(deps.persistIntervalMs ? { intervalMs: deps.persistIntervalMs } : {}),
    });
    const publish = deps.publishLive;
    this.live = publish ? new CodeLiveTextPublisher({ publish: (items) => publish(detail.session.id, items) }) : null;
  }

  /** Where the session stands, from its events: what its saved status says. */
  get status(): CodeSessionStatus {
    return this.lastStatus;
  }

  /** The state for `useSyncExternalStore`. */
  readonly state = (): CodeRecorderState => this.current;

  readonly watch = (watcher: () => void): (() => void) => {
    this.watchers.add(watcher);
    return () => this.watchers.delete(watcher);
  };

  /** Hears each batch of new events, and the end of the CLI. */
  onIncoming(listener: IncomingListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** The `seq` the CLI's next event takes when it starts again. */
  get nextSeq(): number {
    this.takeText();
    return lastCodeSeq(this.current.events) + 1;
  }

  /**
   * Replays what the desktop holds beyond the events known here. A session it
   * does not hold has nothing to replay; `settle` closes the turn it may have
   * left open.
   */
  async attach(): Promise<void> {
    const held = await this.deps.bridge.attach(this.current.session.id, this.nextSeq - 1).catch(() => null);
    this.set({ running: held?.running ?? false });
    if (held && !(held.events.length > 0 && this.add(held.events))) this.report([]);
  }

  /**
   * Closes a session stored as working that the desktop no longer holds: its
   * open turn ends as interrupted and the session goes idle. Needs the saved
   * events as the server has them now. False when that could not be saved.
   */
  async settle(): Promise<boolean> {
    const held = await this.deps.bridge.attach(this.current.session.id, this.nextSeq - 1);
    if (held || this.current.running) return true;
    const { events, session } = this.current;
    const closing = interruptedCodeTurn(events, session.heartbeatAt);
    if (closing) this.add([closing]);
    else this.report([]);
    await this.saver.flush();
    await this.patches;
    return !this.saver.hasPending && this.sentStatus !== null;
  }

  receive(message: CodeEventMessage): void {
    // Its events say the CLI runs, before `attach` or a start answers: without
    // it, a working session was saved as idle until its next event.
    if (!message.ended) this.set({ running: true });
    if (!message.ended && message.events.length > 0 && message.events.every((event) => event.type === "text_delta")) {
      this.incomingText.push(...message.events);
      this.textTimer ??= setTimeout(() => this.takeText(), CODE_TEXT_BATCH_MS);
      return;
    }
    // Anything else shows at once, after the text that came before it.
    this.takeText();
    if (message.events.length > 0) this.add(message.events);
    if (!message.ended) return;
    this.live?.clear();
    this.set({ running: false });
    this.report([]);
    void this.saver.flush();
    for (const listener of this.listeners) listener([], true);
  }

  /** The CLI started, or still runs. */
  started(): void {
    this.set({ running: true });
  }

  /**
   * What the server holds, when read again. A copy read before the last change
   * known here only brings its events (MIN-1322). One of the same date is taken:
   * a pin or a reading leaves `updatedAt` as it was.
   */
  absorb(detail: CodeSessionDetail): void {
    const { session, events } = this.current;
    const older = Date.parse(detail.session.updatedAt) < Date.parse(session.updatedAt);
    this.set({ session: older ? session : this.withPicks(detail.session), events: mergeCodeEvents(events, detail.events) });
  }

  /**
   * A session as the server answered it, with what was picked since: an answer
   * to an earlier save would put the old choice back, and the next message
   * would leave with it (MIN-1280: on another account's plan).
   */
  private withPicks(session: CodeSession): CodeSession {
    const picks = [...this.unsaved].flatMap((change) => PICKED.filter((key) => change[key] !== undefined).map((key) => [key, change[key]]));
    return picks.length > 0 ? { ...session, ...Object.fromEntries(picks) } : session;
  }

  /** Saves changes to the session, one request after the other. */
  patch(change: UpdateCodeSessionInput): Promise<void> {
    this.unsaved.add(change);
    const next = this.patches.then(async () => {
      try {
        const saved = await this.deps.update(this.current.session.id, change);
        this.unsaved.delete(change);
        this.set({ session: this.withPicks(saved) });
      } catch {
        this.unsaved.delete(change);
        // The next change or heartbeat sends the current state again.
        if (change.status) this.sentStatus = null;
      }
    });
    this.patches = next;
    return next;
  }

  /** Shows a change before the server confirms it. */
  preview(change: Partial<Pick<CodeSession, "model" | "effort" | "fastMode" | "permissionMode" | "accountId">>): void {
    this.set({ session: { ...this.current.session, ...change } });
  }

  flush(): Promise<void> {
    return this.saver.flush();
  }

  dispose(): Promise<void> {
    this.takeText();
    if (this.heartbeat) clearInterval(this.heartbeat);
    this.heartbeat = null;
    this.live?.clear();
    return this.saver.dispose();
  }

  /** Takes in the live text received so far. */
  private takeText(): void {
    if (this.textTimer) clearTimeout(this.textTimer);
    this.textTimer = null;
    const text = this.incomingText;
    if (text.length === 0) return;
    this.incomingText = [];
    this.add(text);
  }

  private add(incoming: CodeEvent[]): boolean {
    const events = mergeCodeEvents(this.current.events, incoming);
    if (events === this.current.events) return false;
    this.set({ events });
    this.saver.add(incoming);
    this.live?.add(incoming);
    this.report(incoming);
    if (incoming.some((event) => SAVES_AT_ONCE.has(event.type) && !event.parent)) void this.saver.flush();
    for (const listener of this.listeners) listener(incoming, false);
    return true;
  }

  /** Saves the status and session fields new events imply. */
  private report(incoming: readonly CodeEvent[]): void {
    const status = codeSessionStatusOf(codeActivity(this.current.events));
    const effective: CodeSessionStatus = this.current.running || status === "error" ? status : "idle";
    const working = effective === "running" || effective === "waiting_input";
    this.lastStatus = effective;
    const change: UpdateCodeSessionInput = { ...codeSessionPatch(incoming) };
    if (effective !== this.sentStatus) {
      this.sentStatus = effective;
      change.status = effective;
      if (working) change.heartbeat = true;
    }
    if (Object.keys(change).length > 0) void this.patch(change);
    // A command left in the background runs on after the agent is done: the other devices know it does from the heartbeat.
    this.beat(working || (this.current.running && hasBackgroundCommand(this.current.events)));
  }

  /** The heartbeat tells the other devices that the agent, or a command it left in the background, still works. */
  private beat(working: boolean): void {
    if (working === (this.heartbeat !== null)) return;
    if (this.heartbeat) clearInterval(this.heartbeat);
    this.heartbeat = working ? setInterval(() => {
      // A status that could not be saved goes with it.
      const status = this.sentStatus === null ? codeSessionStatusOf(codeActivity(this.current.events)) : undefined;
      if (status) this.sentStatus = status;
      void this.patch({ heartbeat: true, ...(status ? { status } : {}) });
    }, CODE_HEARTBEAT_MS) : null;
  }

  private set(change: Partial<CodeRecorderState>): void {
    const keys = Object.keys(change) as Array<keyof CodeRecorderState>;
    if (keys.every((key) => this.current[key] === change[key])) return;
    this.current = { ...this.current, ...change };
    for (const watcher of this.watchers) watcher();
  }
}

/** The recorders of this page, one per session, fed by one subscription to the desktop. */
export class CodeSessionRecorders {
  private readonly open = new Map<string, { recorder: CodeSessionRecorder; holders: number }>();
  private unknown: ((sessionId: string) => void) | null = null;
  private readonly eventListeners = new Set<SessionEventsListener>();

  constructor(private readonly deps: CodeRecorderDeps) {
    deps.bridge.onEvent((message) => {
      const entry = this.open.get(message.sessionId);
      if (!entry) {
        if (!message.ended) this.unknown?.(message.sessionId);
        return;
      }
      entry.recorder.receive(message);
      if (message.ended) this.drop(message.sessionId);
    });
  }

  has(sessionId: string): boolean {
    return this.open.has(sessionId);
  }

  /** The session's recorder when this page already has one, to show its state before holding it. */
  peek(sessionId: string): CodeSessionRecorder | null {
    return this.open.get(sessionId)?.recorder ?? null;
  }

  /** Hears the sessions that run without a recorder. One listener: the keeper. */
  onUnknown(listener: (sessionId: string) => void): () => void {
    this.unknown = listener;
    return () => {
      if (this.unknown === listener) this.unknown = null;
    };
  }

  /** Hears the new events of every session recorded here, shown in a chat or not. */
  onEvents(listener: SessionEventsListener): () => void {
    this.eventListeners.add(listener);
    return () => this.eventListeners.delete(listener);
  }

  /** The session's recorder, kept at least until `release`. */
  hold(detail: CodeSessionDetail): { recorder: CodeSessionRecorder; release: () => void } {
    const id = detail.session.id;
    let entry = this.open.get(id);
    if (entry) {
      entry.recorder.absorb(detail);
    } else {
      entry = { recorder: this.create(detail), holders: 0 };
      this.open.set(id, entry);
    }
    const held = entry;
    held.holders += 1;
    void held.recorder.attach();
    let released = false;
    return {
      recorder: held.recorder,
      release: () => {
        if (released) return;
        released = true;
        held.holders -= 1;
        this.drop(id);
      },
    };
  }

  /** Records a running session no chat shows. */
  async adopt(detail: CodeSessionDetail): Promise<void> {
    if (this.open.has(detail.session.id)) return;
    const recorder = this.create(detail);
    this.open.set(detail.session.id, { recorder, holders: 0 });
    await recorder.attach();
    this.drop(detail.session.id);
  }

  /**
   * Closes a session a past run of the app left working. `detail` must come
   * straight from the server. False when that could not be saved.
   */
  async settle(detail: CodeSessionDetail): Promise<boolean> {
    const { recorder, release } = this.hold(detail);
    try {
      return await recorder.settle();
    } finally {
      release();
    }
  }

  flush(): void {
    for (const { recorder } of this.open.values()) void recorder.flush();
  }

  /** Saves what every recorder holds, for a runner that stops (MIN-1212). */
  async flushAll(): Promise<void> {
    await Promise.all([...this.open.values()].map(({ recorder }) => recorder.flush().catch(() => {})));
  }

  private create(detail: CodeSessionDetail): CodeSessionRecorder {
    const recorder = new CodeSessionRecorder(this.deps, detail);
    // The end of the CLI comes with no event, and changes where the session stands.
    recorder.onIncoming((events, ended) => {
      if (events.length === 0 && !ended) return;
      for (const listener of this.eventListeners) listener(recorder.state().session, events, recorder.status);
    });
    return recorder;
  }

  /** Lets go of a recorder nobody holds once its CLI stopped. */
  private drop(sessionId: string): void {
    const entry = this.open.get(sessionId);
    if (!entry || entry.holders > 0 || entry.recorder.state().running) return;
    this.open.delete(sessionId);
    void entry.recorder.dispose();
  }
}

const shared = new WeakMap<object, CodeSessionRecorders>();

/** The page's recorders for a bridge: the chat and the keeper share them. */
export function codeSessionRecorders(deps: CodeRecorderDeps): CodeSessionRecorders {
  let recorders = shared.get(deps.bridge);
  if (!recorders) {
    recorders = new CodeSessionRecorders(deps);
    shared.set(deps.bridge, recorders);
  }
  return recorders;
}
