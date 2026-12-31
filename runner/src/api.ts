import type { CodeSendAttachment, CodeSessionDeletion } from "@/lib/code-agent/desktop";
import type { CodeEvent } from "@/lib/code-agent/events";
import type { CodeLiveItem, CodeLivePublishResult } from "@/lib/code-agent/live-text";
import type {
  CodeCommandResult, CodeHeartbeat, CodeMachineCommand, CodeMachinePlatform, CodeMachineRequest, CodeMachineRequestAnswer,
} from "@/lib/code-agent/remote";
import {
  RUNNER_OUTDATED, RUNNER_VERSION_HEADER, type RunnerPairing,
} from "@/lib/code-agent/runner-protocol";
import type {
  CodeSession, CodeSessionDetail, CodeSessionPage, UpdateCodeSessionInput,
} from "@/lib/code-agent/sessions";
import type { CodeMachineUsage } from "@/lib/code-agent/usage";
import type { AttachmentInput } from "@/lib/types";
import type { CodeWorktreeWork, CodeWorktreeWorkQuery } from "@/lib/code-agent/worktree-cleanup";

/** The largest event number `code_session_events.seq` holds: reading after it returns none. */
const LAST_EVENT_SEQ = 2_147_483_647;

/**
 * The runner's client of its instance (MIN-1212). Every request carries the
 * machine token and the runner's version; the routes take it on the runner's
 * own routes only. The token never leaves this module: it goes in a header
 * to the instance it was issued by, never in a URL nor a log.
 */

/** The instance no longer takes this runner's version: `minddy-runner update` fixes it. */
export class RunnerOutdatedError extends Error {
  constructor(readonly minimum: string | null, readonly latest: string | null) {
    super(RUNNER_OUTDATED);
  }
}

/** The instance refused a request, with its HTTP status. */
export class RunnerHttpError extends Error {
  constructor(readonly status: number, reason: string | null) {
    super(`HTTP ${status}${reason ? `: ${reason}` : ""}`);
  }
}

/** The token was refused: the machine was removed from minddy, or its token revoked. */
export class RunnerRevokedError extends Error {
  constructor() {
    super("runner_revoked");
  }
}

/** Where a project's repository is cloned from, as the instance knows it. */
export interface RunnerRepository {
  fullName: string;
  defaultBranch: string | null;
  https: string;
  ssh: string;
}

type Fetch = typeof fetch;

async function body(response: Response): Promise<Record<string, unknown> | null> {
  const text = await response.text();
  try {
    const value: unknown = text ? JSON.parse(text) : null;
    return value && typeof value === "object" ? value as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

async function failure(response: Response): Promise<Error> {
  const data = await body(response);
  if (response.status === 426 || data?.error === RUNNER_OUTDATED) {
    return new RunnerOutdatedError(
      typeof data?.minimum === "string" ? data.minimum : null,
      typeof data?.latest === "string" ? data.latest : null,
    );
  }
  if (response.status === 401) return new RunnerRevokedError();
  return new RunnerHttpError(response.status, typeof data?.error === "string" ? data.error : null);
}

/** Exchanges a pairing code for this machine's token; no token is needed. */
export async function pairRunner(origin: string, input: {
  code: string;
  platform: CodeMachinePlatform;
  version: string;
}, fetchImpl: Fetch = fetch): Promise<RunnerPairing> {
  const response = await fetchImpl(`${origin}/api/code-runners/pair`, {
    method: "POST",
    headers: { "Content-Type": "application/json", [RUNNER_VERSION_HEADER]: input.version },
    body: JSON.stringify(input),
    redirect: "error",
    signal: AbortSignal.timeout(30_000),
  });
  if (response.status === 404) throw new Error("invalid_code");
  if (!response.ok) throw await failure(response);
  const data = await body(response);
  if (typeof data?.token !== "string" || typeof data.deviceId !== "string") throw new Error("Unexpected pairing answer");
  return { token: data.token, deviceId: data.deviceId, ...(accountLabel(data.account) ? { account: accountLabel(data.account)! } : {}) };
}

/** The account's label as printed in a terminal: one line, without control characters. */
function accountLabel(value: unknown): string | null {
  // oxlint-disable-next-line no-control-regex -- control characters are exactly what a terminal must not receive.
  return typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f-\u009f]/g, "").trim().slice(0, 200) || null : null;
}

export interface ClaimedWork {
  commands: CodeMachineCommand[];
  requests: CodeMachineRequest[];
  deletions: CodeSessionDeletion[];
}

export class RunnerApi {
  constructor(private readonly options: {
    origin: string;
    token: string;
    deviceId: string;
    version: string;
    fetch?: Fetch;
  }) {}

  get origin(): string {
    return this.options.origin;
  }

  get deviceId(): string {
    return this.options.deviceId;
  }

  /** A request to the instance, authenticated as this machine. */
  async request(pathOrUrl: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<Response> {
    const url = pathOrUrl.startsWith("/") ? `${this.options.origin}${pathOrUrl}` : pathOrUrl;
    // The token goes to its own instance only.
    if (new URL(url).origin !== this.options.origin) throw new Error("Refused: another server");
    const { timeoutMs = 30_000, headers, ...rest } = init;
    return (this.options.fetch ?? fetch)(url, {
      ...rest,
      redirect: "error",
      signal: rest.signal ?? AbortSignal.timeout(timeoutMs),
      headers: {
        ...(rest.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(headers as Record<string, string> | undefined),
        Authorization: `Bearer ${this.options.token}`,
        [RUNNER_VERSION_HEADER]: this.options.version,
      },
    });
  }

  private async json<T>(path: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<T> {
    const response = await this.request(path, init);
    if (!response.ok) throw await failure(response);
    return (await body(response)) as T;
  }

  private devicePath(suffix = ""): string {
    return `/api/code-devices/${encodeURIComponent(this.options.deviceId)}${suffix}`;
  }

  /** Online, with what the machine can do; answers the latest runner version the instance knows. */
  async heartbeat(heartbeat: CodeHeartbeat): Promise<{ latest: string | null }> {
    const data = await this.json<{ latest?: unknown }>(this.devicePath(), {
      method: "PUT", body: JSON.stringify(heartbeat),
    });
    return { latest: typeof data?.latest === "string" ? data.latest : null };
  }

  /** What the machine's CLIs used of their plans, for its owner's devices (MIN-1431). An older instance has no such route. */
  async sendUsage(plans: CodeMachineUsage): Promise<void> {
    await this.json(this.devicePath("/usage"), { method: "PUT", body: JSON.stringify({ plans }) });
  }

  /**
   * Signs the machine out: its token and what its CLIs held of minddy end,
   * and it leaves its owner's list. True when nothing is left to end there.
   */
  async remove(): Promise<boolean> {
    try {
      const response = await this.request(this.devicePath(), { method: "DELETE", timeoutMs: 10_000 });
      return response.ok || response.status === 401 || response.status === 404;
    } catch {
      return false;
    }
  }

  /** Whether the instance refuses this machine's token. Unreachable is not a refusal. */
  async revoked(): Promise<boolean> {
    return this.workingSessions().then(() => false, (error: unknown) => error instanceof RunnerRevokedError);
  }

  /** Going away: the machine stays listed, offline. */
  async leave(): Promise<void> {
    await this.request(this.devicePath("/leave"), { method: "POST", timeoutMs: 5_000 }).catch(() => {});
  }

  /**
   * The commands and requests sent to this machine, and the CLI sessions of
   * deleted conversations (MIN-1361), waiting up to `waitS` seconds for one.
   */
  async claim(waitS: number): Promise<ClaimedWork> {
    const data = await this.json<Partial<ClaimedWork>>(
      this.devicePath(`/commands?deletions=1&wait=${waitS}`), { method: "POST", timeoutMs: (waitS + 20) * 1000 });
    return { commands: data?.commands ?? [], requests: data?.requests ?? [], deletions: data?.deletions ?? [] };
  }

  /** This machine deleted these conversations' CLI sessions. */
  async confirmDeletions(sessionIds: readonly string[]): Promise<void> {
    await this.json(this.devicePath("/deletions"), { method: "POST", body: JSON.stringify({ sessionIds }) });
  }

  /** Answers a request of the owner: a folder listing, or the folder it linked. */
  async answer(requestId: string, answer: CodeMachineRequestAnswer): Promise<void> {
    await this.json(`/api/code-machine-requests/${encodeURIComponent(requestId)}`, {
      method: "PATCH", body: JSON.stringify(answer),
    });
  }

  async finish(commandId: string, result: CodeCommandResult): Promise<void> {
    await this.json(`/api/code-commands/${encodeURIComponent(commandId)}`, {
      method: "PATCH", body: JSON.stringify(result),
    });
  }

  /** Says that a command waits for its repository's clone, or no longer does. An older instance refuses it. */
  async reportClone(commandId: string, cloning: boolean): Promise<void> {
    await this.json(`/api/code-commands/${encodeURIComponent(commandId)}`, {
      method: "PATCH", body: JSON.stringify({ status: "taken", cloning }),
    });
  }

  /** A session and every saved event, page after page. */
  async session(id: string): Promise<CodeSessionDetail> {
    const page = (afterSeq: number) => this.json<CodeSessionPage>(
      `/api/code-sessions/${encodeURIComponent(id)}?afterSeq=${afterSeq}`);
    // From before the first event, whose number is 0: the message that opened the conversation.
    const first = await page(-1);
    const events = [...first.events];
    for (let next = first.nextAfterSeq; next !== null;) {
      const more = await page(next);
      events.push(...more.events);
      next = more.nextAfterSeq;
    }
    return { session: first.session, events };
  }

  /**
   * A session without its events, asked from past the last one an event
   * number can be (a 32-bit column), and whether it may start another turn
   * here: a teammate's no longer does once they lost their access (MIN-1275).
   */
  async sessionSummary(id: string): Promise<{ session: CodeSession; mayRun: boolean }> {
    const page = await this.json<CodeSessionPage>(
      `/api/code-sessions/${encodeURIComponent(id)}?afterSeq=${LAST_EVENT_SEQ}`);
    return { session: page.session, mayRun: page.mayRun !== false };
  }

  async appendEvents(id: string, events: CodeEvent[]): Promise<number> {
    const data = await this.json<{ added: number }>(`/api/code-sessions/${encodeURIComponent(id)}/events`, {
      method: "POST", body: JSON.stringify({ events }),
    });
    return data.added;
  }

  /**
   * Sends the text being written to the owner's other devices (MIN-1213). An
   * instance without the route, or without a key to seal it, answers `off`.
   */
  async publishLive(id: string, items: CodeLiveItem[]): Promise<CodeLivePublishResult> {
    const response = await this.request(`/api/code-sessions/${encodeURIComponent(id)}/live`, {
      method: "POST", body: JSON.stringify({ items }), timeoutMs: 10_000,
    });
    if (response.status === 404 || response.status === 405) return "off";
    if (!response.ok) throw await failure(response);
    return (await body(response))?.live === false ? "off" : "sent";
  }

  /** Saves where a session stands; `mayRun` is false when its running turn must stop. */
  async updateSession(id: string, patch: UpdateCodeSessionInput): Promise<{ session: CodeSession; mayRun: boolean }> {
    const data = await this.json<{ session: CodeSession; mayRun?: boolean }>(`/api/code-sessions/${encodeURIComponent(id)}`, {
      method: "PATCH", body: JSON.stringify(patch),
    });
    return { session: data.session, mayRun: data.mayRun !== false };
  }

  /** The sessions saved as working on this machine, teammates' ones included: a past run left them open. */
  async workingSessions(): Promise<CodeSession[]> {
    const query = new URLSearchParams({ workingOn: this.options.deviceId });
    return (await this.json<{ sessions: CodeSession[] }>(`/api/code-sessions?${query}`)).sessions;
  }

  async worktreeWork(worktrees: readonly CodeWorktreeWorkQuery[]): Promise<Record<string, CodeWorktreeWork>> {
    if (worktrees.length === 0) return {};
    return (await this.json<{ work: Record<string, CodeWorktreeWork> }>("/api/code-sessions/worktrees", {
      method: "POST", body: JSON.stringify({ worktrees }),
    })).work;
  }

  /** Posts JSON to an absolute URL of the instance (minddy's MCP token for a CLI). */
  async post(url: string, payload: unknown): Promise<{ status: number; body: unknown }> {
    const response = await this.request(url, { method: "POST", body: JSON.stringify(payload), timeoutMs: 20_000 });
    return { status: response.status, body: await body(response) };
  }

  /** Where to clone a project's repository from; null when the project has none linked. */
  async repository(projectId: string): Promise<RunnerRepository | null> {
    const response = await this.request(`/api/code-runners/projects/${encodeURIComponent(projectId)}/repository`);
    if (response.status === 404) return null;
    if (!response.ok) throw await failure(response);
    const data = await body(response);
    if (typeof data?.https !== "string" || typeof data.ssh !== "string" || typeof data.fullName !== "string") return null;
    return {
      fullName: data.fullName,
      defaultBranch: typeof data.defaultBranch === "string" ? data.defaultBranch : null,
      https: data.https,
      ssh: data.ssh,
    };
  }

  /** The owner's projects that link this repository. */
  async projectsOf(provider: "github" | "gitlab", repository: string): Promise<string[]> {
    const query = new URLSearchParams({ provider, repository });
    return (await this.json<{ projectIds: string[] }>(`/api/code-runners/projects?${query}`)).projectIds;
  }

  /**
   * The files its owner sent with a message, read back from their chat
   * storage. With the session, its owner's: a teammate's on a shared runner (MIN-1215).
   */
  async files(files: readonly AttachmentInput[], sessionId?: string): Promise<CodeSendAttachment[]> {
    return Promise.all(files.map(async (file) => {
      const query = new URLSearchParams({ path: file.storage_path, ...(sessionId ? { session: sessionId } : {}) });
      const response = await this.request(`/api/code-runners/files?${query}`, { timeoutMs: 120_000 });
      if (!response.ok) throw new Error(`${file.file_name}: HTTP ${response.status}`);
      return {
        storage_path: file.storage_path,
        file_name: file.file_name,
        mime_type: file.mime_type || "application/octet-stream",
        data: new Uint8Array(await response.arrayBuffer()),
      };
    }));
  }
}
