import type { CodeAgentCapabilities, CodeAgentCli } from "@/lib/code-agent/capabilities";
import type {
  CodeCliStatus, CodeLoginResult, CodeRepoChoice, CodeRepoState, CodeWorktreeRemoval, CodeWorktreeState,
} from "@/lib/code-agent/desktop";
import type { DesktopIpcHandlers } from "@/lib/desktop/ipc-main";
import type { CodeSessionManager } from "./code-agent/session-manager";

interface CodeDependencies {
  detect: (refresh: boolean) => Promise<CodeCliStatus[]>;
  deviceId: () => string;
  login: (cli: CodeAgentCli) => Promise<CodeLoginResult>;
  repoState: (projectId: string) => CodeRepoState | null;
  /** Shows the native folder dialog; resolves to the picked folder or null. */
  pickFolder: () => Promise<string | null>;
  linkRepo: (projectId: string, picked: string | null) => Promise<CodeRepoChoice>;
  forgetRepo: (projectId: string) => void;
  sessions: Pick<CodeSessionManager,
    "capabilities" | "start" | "send" | "interrupt" | "respond" | "live" | "attach" | "close">;
  worktree: (sessionId: string) => Promise<CodeWorktreeState | null>;
  removeWorktree: (sessionId: string, force: boolean) => Promise<CodeWorktreeRemoval>;
}

type CodeChannel =
  | "minddy:code:clis"
  | "minddy:code:device"
  | "minddy:code:capabilities"
  | "minddy:code:login"
  | "minddy:code:repo:get"
  | "minddy:code:repo:choose"
  | "minddy:code:repo:forget"
  | "minddy:code:start"
  | "minddy:code:send"
  | "minddy:code:interrupt"
  | "minddy:code:respond"
  | "minddy:code:live"
  | "minddy:code:attach"
  | "minddy:code:close"
  | "minddy:code:worktree:get"
  | "minddy:code:worktree:remove";

/**
 * The code agent's channels (MIN-1132), for pages of the selected server. A
 * path never crosses them: the repository is picked in a native dialog, and
 * the binary, its arguments and the folder it runs in are decided here.
 */
export function codeHandlers<E>(deps: CodeDependencies): Pick<DesktopIpcHandlers<E>, CodeChannel> {
  return {
    "minddy:code:clis": (_event, refresh) => deps.detect(refresh),
    "minddy:code:device": () => {
      try {
        return deps.deviceId();
      } catch {
        return null;
      }
    },
    "minddy:code:capabilities": async (_event, cli, projectId): Promise<CodeAgentCapabilities | null> => {
      try {
        return await deps.sessions.capabilities(cli, projectId);
      } catch {
        return null;
      }
    },
    "minddy:code:login": (_event, cli) => deps.login(cli),
    "minddy:code:repo:get": (_event, projectId) => deps.repoState(projectId),
    "minddy:code:repo:choose": async (_event, projectId) => deps.linkRepo(projectId, await deps.pickFolder()),
    "minddy:code:repo:forget": (_event, projectId) => deps.forgetRepo(projectId),
    "minddy:code:start": (_event, input) => deps.sessions.start(input),
    "minddy:code:send": (_event, input) => deps.sessions.send(input),
    "minddy:code:interrupt": (_event, sessionId) => deps.sessions.interrupt(sessionId),
    "minddy:code:respond": (_event, input) => deps.sessions.respond(input),
    "minddy:code:live": () => deps.sessions.live(),
    "minddy:code:attach": (_event, input) => deps.sessions.attach(input.sessionId, input.afterSeq),
    "minddy:code:close": (_event, sessionId) => deps.sessions.close(sessionId),
    "minddy:code:worktree:get": async (_event, sessionId) => {
      try {
        return await deps.worktree(sessionId);
      } catch {
        return null;
      }
    },
    "minddy:code:worktree:remove": async (_event, input): Promise<CodeWorktreeRemoval> => {
      try {
        return await deps.removeWorktree(input.sessionId, input.force);
      } catch (error) {
        return { status: "failed", ...(error instanceof Error ? { message: error.message.slice(0, 2_000) } : {}) };
      }
    },
  };
}
