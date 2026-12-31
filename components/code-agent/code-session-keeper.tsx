"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { readyCodeClis } from "@/lib/code-agent/accounts";
import { deleteCodeCliSessions } from "@/lib/code-agent/cli-deletions";
import { endsCodeTurn, queueCodeMessage, takeQueuedCodeMessage } from "@/lib/code-agent/message-queue";
import { codeSendAttachments } from "@/lib/code-agent/send-files";
import { cleanUpCodeWorktrees, codeWorktreesQueryKey } from "@/lib/code-agent/use-code-worktrees";
import { useCodeSessionNotices } from "@/lib/code-agent/use-code-session-notices";
import {
  CODE_DEVICE_HEARTBEAT_MS, CODE_MACHINE_PLATFORMS, readCodeRepoFolders, type CodeHeartbeat, type CodeMachineCommand,
} from "@/lib/code-agent/remote";
import { runCodeCommand } from "@/lib/code-agent/remote-commands";
import { CodeUsagePublisher } from "@/lib/code-agent/usage-publisher";
import { answerCodeRequestHere, watchCodeRepos } from "@/lib/code-agent/use-code-desktop";
import {
  answerCodeMachineRequestApi, claimCodeCommandsApi, confirmCodeDeletionsApi, fetchWorkingCodeSessions, finishCodeCommandApi, isCodeSessionLost, leaveCodeDeviceApi, sendCodeHeartbeatApi, sendCodeUsageApi,
} from "@/lib/code-sessions-api";
import { desktopBridgePlatform, getDesktopBridge, type DesktopCodeBridge } from "@/lib/desktop/bridge";
import { CODE_COMMANDS_KEY } from "@/lib/query-keys";
import { codeRecordersFor, codeSessionQuery } from "@/lib/use-code-session";

/** Time before a session that could not be read is tried again. */
const RETRY_MS = 5_000;
/** Time before the sessions a past run left working are looked up again. */
const SETTLE_RETRY_MS = 60_000;
/** The worktrees' cleanup: a while after the app starts, then every few hours. */
const CLEANUP_FIRST_MS = 2 * 60_000;
const CLEANUP_EVERY_MS = 6 * 60 * 60_000;
/** What the CLIs declare is read again this often, and sent when it changed. */
const CAPABILITIES_EVERY_MS = 30 * 60_000;
/** The commands are claimed on each broadcast, and this often in case one was missed. */
const COMMANDS_POLL_MS = 30_000;

/** What the shell says about itself: its platform and version, for the account's list of machines. */
function shellIdentity(): Pick<CodeHeartbeat, "platform" | "version"> {
  const desktop = getDesktopBridge();
  if (!desktop) return {};
  const platform = desktopBridgePlatform(desktop, navigator.platform);
  const version = /^\d+\.\d+\.\d+/.test(desktop.version) ? desktop.version : undefined;
  return {
    ...(platform && (CODE_MACHINE_PLATFORMS as readonly string[]).includes(platform)
      ? { platform: platform as NonNullable<CodeHeartbeat["platform"]> } : {}),
    ...(version ? { version } : {}),
  };
}

/**
 * Says that this computer is online while the app is open (MIN-1200): its
 * ready CLIs, and what they declare when that changed, so the account's other
 * devices can drive its conversations and show their model picker; its
 * platform, version and the projects whose folder is linked (MIN-1212), again
 * as soon as one changes: an agent must not replace a folder the server does
 * not know of yet (MIN-1292). Says it left when the page goes away: it stays
 * listed, offline.
 */
function useCodeDevicePresence(bridge: DesktopCodeBridge, deviceId: string | null) {
  useEffect(() => {
    if (!deviceId) return;
    let stopped = false;
    let sentCapabilities: string | null = null;
    let readAt = 0;
    let readClis = "";
    const beat = async () => {
      try {
        const statuses = await bridge.clis({ all: true });
        const { clis, accounts } = readyCodeClis(statuses);
        const heartbeat: CodeHeartbeat = { clis, ...(bridge.accounts ? { accounts } : {}), ...shellIdentity(), clones: false };
        const repoProjects = await bridge.repoProjects?.().catch(() => null);
        if (repoProjects) {
          heartbeat.repoProjects = repoProjects;
          Object.assign(heartbeat, await readCodeRepoFolders((projectId) => bridge.repo(projectId), repoProjects));
        }
        // The first added agent speaks for `acp`: another one in its place has other models.
        const read = [...clis, accounts.acp?.[0]?.id].join(",");
        if (Date.now() - readAt >= CAPABILITIES_EVERY_MS || read !== readClis) {
          readAt = Date.now();
          readClis = read;
          const capabilities: NonNullable<CodeHeartbeat["capabilities"]> = {};
          for (const cli of clis) {
            // The first account that is ready speaks for the CLI: a main one signed out lists no models.
            const declared = await bridge.capabilities(cli, null, accounts[cli]?.[0]?.id ?? null).catch(() => null);
            if (declared) capabilities[cli] = declared;
          }
          const serialized = JSON.stringify(capabilities);
          if (serialized !== sentCapabilities) {
            heartbeat.capabilities = capabilities;
            sentCapabilities = serialized;
          }
        }
        if (stopped) return;
        await sendCodeHeartbeatApi(deviceId, heartbeat).catch(() => {
          // Sent again whole with the next heartbeat.
          sentCapabilities = null;
        });
      } catch {
        // The next heartbeat tries again.
      }
    };
    void beat();
    const timer = setInterval(() => void beat(), CODE_DEVICE_HEARTBEAT_MS);
    const unwatch = watchCodeRepos(() => void beat());
    const leave = () => leaveCodeDeviceApi(deviceId);
    window.addEventListener("pagehide", leave);
    return () => {
      stopped = true;
      clearInterval(timer);
      unwatch();
      window.removeEventListener("pagehide", leave);
      // Signed out, or another account: this one no longer runs here.
      leave();
    };
  }, [bridge, deviceId]);
}

/**
 * Keeps recording the code agent sessions this computer runs while no chat
 * shows them (MIN-1132): a conversation closed mid-turn, or every running one
 * after the page reloads. When the app starts, it also closes those a past
 * run left working. Shows the native banners of the account's conversations
 * (`use-code-session-notices.ts`). Sends each queued message when the turn
 * before it ends. Removes the worktrees whose work is over
 * (`worktree-cleanup.ts`), and the CLI sessions of deleted conversations
 * (`cli-deletions.ts`). Sends the agents' plans to the account's other
 * devices (`usage-publisher.ts`). Renders nothing; mounted once, in the desktop app.
 */
export default function CodeSessionKeeper({ bridge, userId }: { bridge: DesktopCodeBridge; userId: string }) {
  const client = useQueryClient();
  const [deviceId, setDeviceId] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    void bridge.deviceId().then((id) => {
      if (current) setDeviceId(id);
    }, () => {});
    return () => {
      current = false;
    };
  }, [bridge]);

  useCodeDevicePresence(bridge, deviceId);

  // The plans of this computer's agents, for the account's other devices: when a turn ends, or when one asks (MIN-1431).
  const usage = useRef<CodeUsagePublisher | null>(null);
  useEffect(() => {
    if (!deviceId) return;
    const publisher = new CodeUsagePublisher({ bridge, send: (plans) => sendCodeUsageApi(deviceId, plans) });
    usage.current = publisher;
    const stop = publisher.start();
    return () => {
      usage.current = null;
      stop();
    };
  }, [bridge, deviceId, userId]);

  // The commands the account's other devices sent to the sessions of this
  // computer: each is claimed once, then run in order and reported.
  const inbox = useQuery({
    queryKey: [...CODE_COMMANDS_KEY, deviceId ?? "", userId],
    queryFn: () => claimCodeCommandsApi(deviceId!, bridge.deleteSession !== undefined),
    enabled: deviceId !== null,
    refetchInterval: COMMANDS_POLL_MS,
    staleTime: 0,
    gcTime: 0,
    // Claimed commands are handed out once: a refetch never brings them back.
    structuralSharing: false,
  });
  const commandQueue = useRef<Promise<void>>(Promise.resolve());
  const seenCommands = useRef(new Set<string>());
  const seenRequests = useRef(new Set<string>());
  useEffect(() => {
    const claimed: CodeMachineCommand[] = (inbox.data?.commands ?? []).filter((command) => !seenCommands.current.has(command.id));
    if (claimed.length === 0) return;
    for (const command of claimed) seenCommands.current.add(command.id);
    const recorders = codeRecordersFor(bridge);
    const read = (sessionId: string) => client.fetchQuery(codeSessionQuery(client, sessionId));
    commandQueue.current = commandQueue.current.then(async () => {
      for (const command of claimed) {
        // The desktop app updates through its own updater, never on a command.
        const result = command.kind === "update"
          ? { status: "failed" as const, reason: "unsupported" as const }
          : await runCodeCommand(command, { bridge, recorders, read });
        await finishCodeCommandApi(command.id, result).catch(() => {});
      }
    });
  }, [inbox.data, bridge, client]);

  // The conversations deleted from any device: their CLI sessions, on this computer, go too (MIN-1361).
  const deletionQueue = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => {
    const deletions = inbox.data?.deletions ?? [];
    if (!deviceId || deletions.length === 0) return;
    deletionQueue.current = deletionQueue.current.then(async () => {
      const gone = await deleteCodeCliSessions(bridge, deletions);
      if (gone.length > 0) await confirmCodeDeletionsApi(deviceId, gone);
    }).catch(() => {});
  }, [inbox.data, bridge, deviceId]);

  // What an agent running here asked of this computer (MIN-1292): the project's folder, linked at once,
  // while its own command may still be waiting for it. Or what another device shows: the agents' plans.
  useEffect(() => {
    if (!deviceId) return;
    for (const request of inbox.data?.requests ?? []) {
      if (seenRequests.current.has(request.id)) continue;
      seenRequests.current.add(request.id);
      if (request.kind === "usage") {
        void usage.current?.publish();
        continue;
      }
      void answerCodeRequestHere(bridge, request)
        .then((answer) => answerCodeMachineRequestApi(deviceId, request.id, answer)).catch(() => {});
    }
  }, [inbox.data, bridge, deviceId]);

  useCodeSessionNotices(bridge, userId);

  // A queued message leaves when the turn before it ends, the conversation on screen or not.
  useEffect(() => codeRecordersFor(bridge).onEvents((session, events) => {
    if (endsCodeTurn(events) !== "sent") return;
    const next = takeQueuedCodeMessage(session.id);
    if (!next) return;
    const requeue = () => queueCodeMessage(session.id, next.text, { first: true, attachments: next.attachments });
    void codeSendAttachments(next.attachments ?? [])
      .then((attachments) => bridge.send({
        sessionId: session.id, text: next.text, model: session.model, effort: session.effort,
        fast: session.fastMode, permissionMode: session.permissionMode, ...(bridge.accounts ? { accountId: session.accountId } : {}),
        ...(attachments.length ? { attachments } : {}),
      }))
      .then((accepted) => {
        // Not taken (the CLI stopped meanwhile): it waits at the head of the queue again.
        if (!accepted) requeue();
      }, requeue);
  }), [bridge]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const clean = async () => {
      try {
        if (await cleanUpCodeWorktrees(bridge) > 0) await client.invalidateQueries({ queryKey: codeWorktreesQueryKey });
      } catch {
        // The next round tries again.
      }
      if (!stopped) timer = setTimeout(() => void clean(), CLEANUP_EVERY_MS);
    };
    timer = setTimeout(() => void clean(), CLEANUP_FIRST_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [bridge, client, userId]);

  useEffect(() => {
    const recorders = codeRecordersFor(bridge);
    const tried = new Map<string, number>();
    let stopped = false;

    const keep = async (sessionId: string) => {
      const last = tried.get(sessionId);
      if (recorders.has(sessionId) || (last !== undefined && Date.now() - last < RETRY_MS)) return;
      tried.set(sessionId, Date.now());
      try {
        const detail = await client.fetchQuery(codeSessionQuery(client, sessionId));
        if (stopped) return;
        // Left running by the account signed in before this one.
        if (detail.session.owner.id !== userId) await bridge.close(sessionId);
        else await recorders.adopt(detail);
      } catch (error) {
        if (isCodeSessionLost(error)) await bridge.close(sessionId).catch(() => {});
        // Offline: its next event tries again, and the desktop replays the rest.
      }
    };

    const stopListening = recorders.onUnknown((sessionId) => void keep(sessionId));
    void bridge.live().then((running) => {
      for (const sessionId of running) void keep(sessionId);
    }, () => {});

    let retry: ReturnType<typeof setTimeout> | undefined;
    const settle = async () => {
      let settled = true;
      try {
        const deviceId = await bridge.deviceId();
        if (!deviceId) return;
        for (const session of await fetchWorkingCodeSessions(deviceId)) {
          const detail = await client.fetchQuery(codeSessionQuery(client, session.id));
          if (stopped) return;
          settled = await recorders.settle(detail) && settled;
        }
      } catch {
        settled = false;
      }
      if (!settled && !stopped) retry = setTimeout(() => void settle(), SETTLE_RETRY_MS);
    };
    void settle();

    const saveHidden = () => {
      if (document.visibilityState === "hidden") recorders.flush();
    };
    const saveAll = () => recorders.flush();
    document.addEventListener("visibilitychange", saveHidden);
    window.addEventListener("pagehide", saveAll);
    return () => {
      stopped = true;
      clearTimeout(retry);
      stopListening();
      document.removeEventListener("visibilitychange", saveHidden);
      window.removeEventListener("pagehide", saveAll);
    };
  }, [bridge, client, userId]);

  return null;
}
