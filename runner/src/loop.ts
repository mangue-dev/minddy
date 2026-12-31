import { existsSync } from "node:fs";
import { homedir } from "node:os";

import { readyCodeClis, type CodeReadyAccounts } from "@/lib/code-agent/accounts";
import { isAcpCli } from "@/lib/code-agent/acp-profiles";
import type { CodeAgentCli } from "@/lib/code-agent/capabilities";
import { deleteCodeCliSessions } from "@/lib/code-agent/cli-deletions";
import type { CodeSessionDeletion } from "@/lib/code-agent/desktop";
import { CodeFolderNotFoundError, listCodeFolder } from "@/lib/code-agent/engine/folders";
import { codeRepoPath, linkCodeRepo } from "@/lib/code-agent/engine/repo-store";
import { stopAllCodeProcesses } from "@/lib/code-agent/engine/process";
import { clearCodeQueue, endsCodeTurn, queueCodeMessage, queuedCodeMessages, takeQueuedCodeMessage } from "@/lib/code-agent/message-queue";
import {
  CODE_CLONE_REPORT_MS, CODE_DEVICE_HEARTBEAT_MS, readCodeRepoFolders, type CodeCommandResult, type CodeHeartbeat, type CodeMachineCommand,
  type CodeMachinePlatform, type CodeMachineRequest, type CodeMachineRequestAnswer,
} from "@/lib/code-agent/remote";
import { runCodeCommand } from "@/lib/code-agent/remote-commands";
import { compareVersions } from "@/lib/code-agent/runner-version";
import { CodeSessionRecorders } from "@/lib/code-agent/session-recorder";
import { codeActivity } from "@/lib/code-agent/session-state";
import type { CodeSession, UpdateCodeSessionInput } from "@/lib/code-agent/sessions";
import { CodeUsagePublisher } from "@/lib/code-agent/usage-publisher";
import { removeFinishedCodeWorktrees } from "@/lib/code-agent/worktree-cleanup";
import { RunnerHttpError, RunnerOutdatedError, RunnerRevokedError, type RunnerApi } from "./api";
import type { RunnerMachine } from "./engine";
import type { RunnerLog } from "./log";
import { ensureRepository, type RepositoryDeps } from "./repos";
import { EXIT_RESTART, EXIT_STOP } from "./service";

/**
 * The runner at work (MIN-1212), what the desktop app's session keeper does
 * in its window: says the machine is online every minute with what it can
 * do, takes the commands the owner's other devices send it (a long poll),
 * and those of the teammates it is shared with (MIN-1215), runs them with
 * the shared code, answers their requests (its folders, a repository to
 * link), records every session it runs, sends the queued messages as turns
 * end, sends its agents' plans when a turn ends or a device asks (MIN-1431),
 * settles what a past run left open and removes the worktrees whose work is
 * over.
 *
 * Its conversations run side by side, with no limit but the machine's own:
 * the commands of one conversation run in the order they were sent, those of
 * different conversations at once, and a repository is cloned once however
 * many conversations wait for it.
 */

/** How long one claim waits on the instance for a command. */
const CLAIM_WAIT_S = 25;
/** After a claim that failed. */
const CLAIM_RETRY_MS = 5_000;
/** Its conversations are only ever watched from another device: their replies are saved soon. */
const RUNNER_PERSIST_INTERVAL_MS = 1_500;
/** A runner too old for its instance asks again this rarely, after an update maybe. */
const OUTDATED_RETRY_MS = 10 * 60_000;
const CAPABILITIES_EVERY_MS = 30 * 60_000;
/** One that did not answer is asked again sooner: it may be signed in since. */
const CAPABILITIES_RETRY_MS = 5 * 60_000;
/** A heartbeat waits this long for them: the machine would read as offline behind an agent that never answers. */
const CAPABILITIES_WAIT_MS = 20_000;
/** An instance that does not know every agent is asked again this often, after an update maybe. */
const AGENTS_RETRY_MS = 30 * 60_000;
const CLEANUP_FIRST_MS = 2 * 60_000;
const CLEANUP_EVERY_MS = 6 * 60 * 60_000;
const SETTLE_RETRY_MS = 60_000;
/** A waiting update looks this often whether the machine is idle. */
const UPDATE_IDLE_CHECK_MS = 30_000;
/** A newer version is mentioned in the log at most this often. */
const NEWER_NOTICE_MS = 24 * 60 * 60_000;

export interface RunnerLoopDeps {
  api: RunnerApi;
  machine: RunnerMachine;
  version: string;
  platform: CodeMachinePlatform;
  log: RunnerLog;
  repositories: Omit<RepositoryDeps, "repository">;
  /** Installs the latest runner; true when the new version is in place. */
  update(): Promise<{ ok: boolean; message?: string }>;
  /** Called once the runner must end: removed from minddy, or updated. */
  exit(code: number): void;
  sleep?(ms: number): Promise<void>;
  /** Where browsing the machine's folders starts; the account's home folder by default. */
  home?: string;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The instance no longer gives this machine the conversation: its owner lost the project too, or it was deleted. */
function isLost(error: unknown): boolean {
  return error instanceof RunnerHttpError && (error.status === 403 || error.status === 404);
}

export class RunnerLoop {
  readonly recorders: CodeSessionRecorders;
  private readonly usage: CodeUsagePublisher;
  private stopped = false;
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();
  private readonly cleanups: (() => void)[] = [];
  /** The commands of each conversation, one after another; an update has its own line. */
  private readonly queues = new Map<string, Promise<void>>();
  /** A clone in progress, by project: the conversations that need it wait for the same one. */
  private readonly clones = new Map<string, ReturnType<typeof ensureRepository>>();
  private deletions: Promise<void> = Promise.resolve();
  private sentCapabilities: string | null = null;
  private capabilitiesAt = 0;
  private capabilitiesClis = "";
  private capabilities: NonNullable<CodeHeartbeat["capabilities"]> | null = null;
  /** The added agent whose models those of `acp` are: never told as another one's. */
  private capabilitiesAgent: string | null | undefined;
  private readingCapabilities: Promise<void> | null = null;
  private newerNoticeAt = 0;
  /** When the instance last refused a heartbeat with agents it does not know: it is older than this runner. */
  private agentsRefusedAt = 0;
  /** The update command waiting for the machine to be idle. */
  private pendingUpdate: string | null = null;

  constructor(private readonly deps: RunnerLoopDeps) {
    const { api, machine } = deps;
    this.recorders = new CodeSessionRecorders({
      bridge: machine.bridge,
      append: (sessionId, events) => api.appendEvents(sessionId, events),
      update: (sessionId, change) => this.save(sessionId, change),
      publishLive: (sessionId, items) => api.publishLive(sessionId, items),
      persistIntervalMs: RUNNER_PERSIST_INTERVAL_MS,
    });
    this.usage = new CodeUsagePublisher({ bridge: machine.bridge, send: (plans) => api.sendUsage(plans) });
  }

  private sleep(ms: number): Promise<void> {
    return (this.deps.sleep ?? wait)(ms);
  }

  private later(ms: number, run: () => void): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      if (!this.stopped) run();
    }, ms);
    this.timers.add(timer);
  }

  start(): void {
    // A session the runner did not start here (none, unless it restarted mid-turn) is adopted.
    this.cleanups.push(this.recorders.onUnknown((sessionId) => void this.adopt(sessionId)));
    // A queued message leaves when the turn before it ends.
    this.cleanups.push(this.recorders.onEvents((session, events) => {
      if (endsCodeTurn(events) === "sent" && queuedCodeMessages(session.id).length > 0) void this.sendNext(session.id);
    }));
    this.cleanups.push(this.usage.start());
    void this.beat();
    void this.claimLoop();
    void this.settle();
    this.later(CLEANUP_FIRST_MS, () => void this.cleanUp());
  }

  /** Stops taking work, saves what the sessions hold, stops the CLIs and says the machine left. */
  async stop(): Promise<void> {
    if (this.stopped) return;
    this.stopped = true;
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
    for (const cleanup of this.cleanups.splice(0)) cleanup();
    await Promise.race([this.recorders.flushAll(), wait(5_000)]);
    await Promise.race([this.deps.machine.sessions.closeAll(), wait(3_000)]);
    await Promise.race([stopAllCodeProcesses(), wait(7_000)]);
    await this.deps.api.leave();
  }

  /** Saves where a conversation stands, and stops it when the instance says it may no longer run here. */
  private async save(sessionId: string, change: UpdateCodeSessionInput): Promise<CodeSession> {
    try {
      const { session, mayRun } = await this.deps.api.updateSession(sessionId, change);
      if (!mayRun) void this.endLost(sessionId);
      return session;
    } catch (error) {
      if (isLost(error)) void this.endLost(sessionId);
      throw error;
    }
  }

  /** Stops a conversation whose starter lost the project or this machine: its turn, and the messages waiting for it. */
  private async endLost(sessionId: string): Promise<void> {
    clearCodeQueue(sessionId);
    this.deps.log(`Conversation ${sessionId} stopped: its owner can no longer use this machine for its project.`);
    await this.deps.machine.bridge.close(sessionId).catch(() => {});
  }

  /**
   * After a stop: one sent because its starter lost the project or this
   * machine ends the whole conversation, with the commands it left in the
   * background (MIN-1335), which stopping its turn leaves running.
   */
  private async endIfLost(sessionId: string): Promise<void> {
    try {
      const { mayRun } = await this.deps.api.sessionSummary(sessionId);
      if (!mayRun) await this.endLost(sessionId);
    } catch (error) {
      // Any other failure: the next heartbeat of a conversation still alive is answered the same.
      if (isLost(error)) await this.endLost(sessionId);
    }
  }

  /**
   * Sends a conversation's next queued message, with the settings its owner
   * has chosen by now: they may have picked a stricter permission mode since,
   * or lost their access to this machine, and then nothing more is sent.
   */
  private async sendNext(sessionId: string): Promise<void> {
    const { bridge } = this.deps.machine;
    const next = takeQueuedCodeMessage(sessionId);
    if (!next) return;
    const requeue = () => queueCodeMessage(sessionId, next.text, { first: true, attachments: next.attachments });
    try {
      const { session, mayRun } = await this.deps.api.sessionSummary(sessionId);
      if (!mayRun) {
        await this.endLost(sessionId);
        return;
      }
      const attachments = await this.deps.api.files(next.attachments ?? [], sessionId);
      const accepted = await bridge.send({
        sessionId, text: next.text, model: session.model, effort: session.effort,
        fast: session.fastMode, permissionMode: session.permissionMode, accountId: session.accountId,
        ...(attachments.length ? { attachments } : {}),
      });
      if (!accepted) requeue();
    } catch {
      requeue();
    }
  }

  private async adopt(sessionId: string): Promise<void> {
    if (this.recorders.has(sessionId)) return;
    try {
      await this.recorders.adopt(await this.deps.api.session(sessionId));
    } catch {
      // Its next event tries again.
    }
  }

  private async heartbeat(): Promise<CodeHeartbeat> {
    const { bridge } = this.deps.machine;
    // An instance that predates the ACP agents (MIN-1281) refuses a heartbeat that names one: it is told of the others.
    const all = Date.now() - this.agentsRefusedAt >= AGENTS_RETRY_MS;
    const { clis, accounts } = readyCodeClis((await bridge.clis({ refresh: true, all: true })).filter(({ cli }) => all || !isAcpCli(cli)));
    const repoProjects = await bridge.repoProjects?.().catch(() => []) ?? [];
    const heartbeat: CodeHeartbeat = {
      clis, accounts, platform: this.deps.platform, version: this.deps.version, clones: true,
      repoProjects, ...await readCodeRepoFolders((projectId) => bridge.repo(projectId), repoProjects),
    };
    // The first added agent speaks for `acp`: another one in its place has other models.
    const read = [...clis, accounts.acp?.[0]?.id].join(",");
    if (!this.readingCapabilities && (Date.now() - this.capabilitiesAt >= CAPABILITIES_EVERY_MS || read !== this.capabilitiesClis)) {
      this.capabilitiesAt = Date.now();
      this.capabilitiesClis = read;
      this.readingCapabilities = this.readCapabilities(clis, accounts).finally(() => {
        this.readingCapabilities = null;
      });
    }
    let waited: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([this.readingCapabilities, new Promise<void>((resolve) => {
      waited = setTimeout(resolve, this.readingCapabilities ? CAPABILITIES_WAIT_MS : 0);
    })]);
    clearTimeout(waited);
    if (this.capabilities) {
      const capabilities = Object.fromEntries(Object.entries(this.capabilities).filter(([cli]) => (clis as string[]).includes(cli)
        && (cli !== "acp" || accounts.acp?.[0]?.id === this.capabilitiesAgent)));
      const serialized = JSON.stringify(capabilities);
      if (serialized !== this.sentCapabilities) {
        heartbeat.capabilities = capabilities;
        this.sentCapabilities = serialized;
      }
    }
    return heartbeat;
  }

  private async readCapabilities(clis: readonly CodeAgentCli[], accounts: CodeReadyAccounts): Promise<void> {
    const capabilities: NonNullable<CodeHeartbeat["capabilities"]> = {};
    let agent: string | null | undefined;
    for (const cli of clis) {
      // The first account that is ready speaks for the CLI: a main one signed out lists no models.
      const declared = await this.deps.machine.bridge.capabilities(cli, null, accounts[cli]?.[0]?.id ?? null).catch(() => null);
      if (cli === "acp") agent = accounts.acp?.[0]?.id;
      if (declared) capabilities[cli] = declared;
      else this.capabilitiesAt = Date.now() - CAPABILITIES_EVERY_MS + CAPABILITIES_RETRY_MS;
    }
    this.capabilities = capabilities;
    this.capabilitiesAgent = agent;
  }

  private async beat(): Promise<void> {
    await this.report();
    if (!this.stopped) this.later(CODE_DEVICE_HEARTBEAT_MS, () => void this.beat());
  }

  /** One heartbeat: also sent at once when a project's repository was just linked. */
  private async report(): Promise<void> {
    const heartbeat = await this.heartbeat().catch(() => null);
    if (!heartbeat) return;
    try {
      const { latest } = await this.deps.api.heartbeat(heartbeat);
      if (latest && compareVersions(this.deps.version, latest) < 0 && Date.now() - this.newerNoticeAt >= NEWER_NOTICE_MS) {
        this.newerNoticeAt = Date.now();
        this.deps.log(`minddy-runner ${latest} is available (this is ${this.deps.version}). Update it from minddy, or run: minddy-runner update`);
      }
    } catch (error) {
      // Sent again whole with the next heartbeat.
      this.sentCapabilities = null;
      if (this.fatal(error)) return;
      if (error instanceof RunnerHttpError && error.status === 400 && heartbeat.clis.some(isAcpCli)) {
        this.agentsRefusedAt = Date.now();
        await this.report();
      }
    }
  }

  /** Ends the runner when its token was refused; true when it did. */
  private fatal(error: unknown): boolean {
    if (!(error instanceof RunnerRevokedError)) return false;
    this.deps.log("This machine was removed from minddy, or its token was revoked. Pair it again: minddy-runner pair <code>");
    // Pairing again is the only way back: the service must not start it again and again.
    void this.stop().finally(() => this.deps.exit(EXIT_STOP));
    return true;
  }

  private async claimLoop(): Promise<void> {
    while (!this.stopped) {
      let commands: CodeMachineCommand[];
      let requests: CodeMachineRequest[];
      let deletions: CodeSessionDeletion[];
      try {
        ({ commands, requests, deletions } = await this.deps.api.claim(CLAIM_WAIT_S));
      } catch (error) {
        if (this.stopped || this.fatal(error)) return;
        if (error instanceof RunnerOutdatedError) {
          this.deps.log(`This minddy no longer takes runner ${this.deps.version}${error.minimum ? ` (minimum ${error.minimum})` : ""}. Run: minddy-runner update`);
          await this.sleep(OUTDATED_RETRY_MS);
        } else {
          await this.sleep(CLAIM_RETRY_MS);
        }
        continue;
      }
      for (const command of commands) this.take(command);
      if (deletions.length > 0) this.deletions = this.deletions.then(() => this.deleteCliSessions(deletions));
      // Apart from the commands: a listing does not wait for a clone to end.
      for (const request of requests) {
        // Its reading is the answer.
        if (request.kind === "usage") {
          void this.usage.publish();
          continue;
        }
        void this.answer(request).then((answer) => this.deps.api.answer(request.id, answer)).catch(() => {});
      }
    }
  }

  /** Deletes the CLI sessions of deleted conversations; one that stays is handed over again later. */
  private async deleteCliSessions(deletions: readonly CodeSessionDeletion[]): Promise<void> {
    if (this.stopped) return;
    const gone = await deleteCodeCliSessions(this.deps.machine.bridge, deletions);
    this.deps.log(`Deleted the CLI sessions of ${gone.length} of ${deletions.length} deleted conversation${deletions.length === 1 ? "" : "s"}.`);
    if (gone.length > 0) await this.deps.api.confirmDeletions(gone).catch(() => {});
  }

  /**
   * Answers a request of the owner (MIN-1212): the subfolders of a folder, or
   * a folder linked to a project, in git or not (MIN-1291). The log names
   * neither: they are the owner's own folders.
   */
  async answer(request: Exclude<CodeMachineRequest, { kind: "usage" }>): Promise<CodeMachineRequestAnswer> {
    try {
      if (request.kind === "browse") {
        return { status: "done", listing: await listCodeFolder(request.path, { home: this.deps.home ?? homedir() }) };
      }
      if (!existsSync(request.path)) return { status: "failed", reason: "not_found" };
      const linked = await linkCodeRepo(this.deps.repositories.config, request.projectId, request.path);
      if (linked.status !== "chosen") return { status: "failed", reason: "failed" };
      this.deps.log(`Linked a folder to project ${request.projectId}.`);
      // The other devices see the project ready here without waiting for the next heartbeat.
      void this.report();
      return { status: "done", folderName: linked.folderName };
    } catch (error) {
      return { status: "failed", reason: error instanceof CodeFolderNotFoundError ? "not_found" : "failed" };
    }
  }

  /**
   * The commands of one conversation run one after another, in the order
   * they were sent; those of different conversations do not wait for each other.
   */
  take(command: CodeMachineCommand): void {
    const line = command.sessionId ?? "update";
    const queued = (this.queues.get(line) ?? Promise.resolve()).then(async () => {
      if (this.stopped) return;
      const result = await this.run(command);
      if (result === null) return;
      this.deps.log(`${command.kind} ${command.id}: ${result.status === "done" ? "done" : `failed (${result.reason ?? "failed"})`}`);
      await this.deps.api.finish(command.id, result).catch(() => {});
      if (command.kind === "interrupt") await this.endIfLost(command.sessionId);
    });
    this.queues.set(line, queued);
    void queued.finally(() => {
      if (this.queues.get(line) === queued) this.queues.delete(line);
    });
  }

  /** Clones a project's repository, or waits for the clone already under way. */
  private clone(projectId: string): ReturnType<typeof ensureRepository> {
    const running = this.clones.get(projectId);
    if (running) return running;
    this.deps.log(`Cloning the repository of project ${projectId}…`);
    const started = ensureRepository(projectId, {
      ...this.deps.repositories, repository: (id) => this.deps.api.repository(id),
    }).finally(() => this.clones.delete(projectId));
    this.clones.set(projectId, started);
    return started;
  }

  /**
   * Clones the repository a command needs, and says so to its sender for as
   * long as it takes (MIN-1344): a first clone can last minutes, with nothing
   * else to show for it. Only a clone that ended well is reported over; the
   * command's own report tells of a failed one.
   */
  private async cloneFor(commandId: string, projectId: string): ReturnType<typeof ensureRepository> {
    const { api, log } = this.deps;
    // One report at a time: a late "still cloning" must not follow the last one.
    let reports = Promise.resolve();
    const report = (cloning: boolean) => {
      reports = reports.then(() => api.reportClone(commandId, cloning)).catch(() => {});
      return reports;
    };
    void report(true);
    const timer = setInterval(() => void report(true), CODE_CLONE_REPORT_MS);
    try {
      const repository = await this.clone(projectId);
      clearInterval(timer);
      await (repository.ok ? report(false) : reports);
      // Git's words stay here: they can name the owner's folders, and a teammate may have sent the command.
      if (!repository.ok && repository.message) log(repository.message);
      return repository;
    } finally {
      clearInterval(timer);
    }
  }

  /** Runs one command; null when its report comes later (an update waiting for the machine to be idle). */
  async run(command: CodeMachineCommand): Promise<CodeCommandResult | null> {
    if (command.kind === "update") {
      this.pendingUpdate = command.id;
      this.later(0, () => void this.updateWhenIdle());
      return null;
    }
    // An update waits for the running conversations to end: none starts meanwhile.
    if (command.kind === "start" && this.pendingUpdate) return { status: "failed", reason: "busy" };
    const { api, machine } = this.deps;
    try {
      if (command.kind === "start" || command.kind === "send") {
        const { session } = await api.session(command.sessionId);
        // A conversation without the project's folder needs no clone (MIN-1308).
        if (session.projectId && !session.withoutFolder && !codeRepoPath(this.deps.repositories.config, session.projectId)) {
          const repository = await this.cloneFor(command.id, session.projectId);
          if (!repository.ok) return { status: "failed", reason: repository.reason };
        }
      }
      return await runCodeCommand(command, {
        bridge: machine.bridge, recorders: this.recorders, read: (id) => api.session(id),
        readFiles: (files) => api.files(files, command.sessionId),
      });
    } catch {
      return { status: "failed", reason: "failed" };
    }
  }

  private async updateWhenIdle(): Promise<void> {
    const commandId = this.pendingUpdate;
    if (!commandId || this.stopped) return;
    if (this.working()) {
      this.later(UPDATE_IDLE_CHECK_MS, () => void this.updateWhenIdle());
      return;
    }
    this.deps.log("Updating minddy-runner…");
    const outcome = await this.deps.update();
    this.pendingUpdate = null;
    await this.deps.api.finish(commandId, outcome.ok ? { status: "done" } : { status: "failed", reason: "failed" }).catch(() => {});
    if (!outcome.ok) {
      this.deps.log(`The update failed${outcome.message ? `: ${outcome.message}` : "."}`);
      return;
    }
    this.deps.log("Updated. Restarting.");
    await this.stop();
    // The service starts the new version.
    this.deps.exit(EXIT_RESTART);
  }

  /**
   * A turn runs on one of the machine's sessions. A CLI waiting between turns
   * does not count: it resumes its session after the restart.
   */
  working(): boolean {
    return this.deps.machine.sessions.live().some((sessionId) => {
      const recorder = this.recorders.peek(sessionId);
      return recorder ? codeActivity(recorder.state().events).turnActive : true;
    });
  }

  private async settle(): Promise<void> {
    let settled = true;
    try {
      for (const session of await this.deps.api.workingSessions()) {
        if (this.stopped) return;
        settled = await this.recorders.settle(await this.deps.api.session(session.id)) && settled;
      }
    } catch {
      settled = false;
    }
    if (!settled) this.later(SETTLE_RETRY_MS, () => void this.settle());
  }

  private async cleanUp(): Promise<void> {
    try {
      const removed = await removeFinishedCodeWorktrees(this.deps.machine.bridge, (worktrees) => this.deps.api.worktreeWork(worktrees));
      if (removed > 0) this.deps.log(`Removed ${removed} finished worktree${removed === 1 ? "" : "s"}.`);
    } catch {
      // The next round tries again.
    }
    this.later(CLEANUP_EVERY_MS, () => void this.cleanUp());
  }
}
