import type { DesktopCodeBridge } from "@/lib/desktop/bridge";
import { codeAccountsOf } from "./accounts";
import { CODE_USAGE_KEEP_MS, codePlanKey, type CodeCliUsage, type CodeMachineUsage } from "./usage";

/** Time after a turn ends before its plan is read: several can end together. */
const TURN_DELAY_MS = 1_500;

export interface CodeUsagePublisherDeps {
  bridge: Pick<DesktopCodeBridge, "clis" | "usage" | "onEvent">;
  send(usage: CodeMachineUsage): Promise<unknown>;
}

/**
 * Sends the plans of this computer's coding agents to its owner's other
 * devices (MIN-1431), from the desktop app and from a runner: when a turn
 * ends, and when one of those devices asks. Never on a timer of its own: each
 * read starts a CLI.
 */
export class CodeUsagePublisher {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private running: Promise<void> | null = null;
  private stopped = false;
  /** By plan: one failed read does not take it off the other devices. */
  private readonly last = new Map<string, { usage: CodeCliUsage; at: number }>();

  constructor(private readonly deps: CodeUsagePublisherDeps) {}

  /** Follows the turns that end; returns what stops it. */
  start(): () => void {
    const off = this.deps.bridge.onEvent((message) => {
      if (!message.events.some((event) => event.type === "turn_finished")) return;
      if (this.timer) clearTimeout(this.timer);
      this.timer = setTimeout(() => void this.publish(), TURN_DELAY_MS);
    });
    return () => {
      this.stopped = true;
      off();
      if (this.timer) clearTimeout(this.timer);
    };
  }

  /** Reads every plan and sends them. A call made while one runs shares it. */
  publish(): Promise<void> {
    this.running ??= this.read().catch(() => {
      // The next turn or request reads them again.
    }).finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private async read(): Promise<void> {
    const { bridge, send } = this.deps;
    if (!bridge.usage) return;
    const accounts = (await bridge.clis()).filter((status) => status.installed)
      .flatMap((status) => codeAccountsOf(status).filter((account) => account.signedIn !== false)
        .map((account) => ({ cli: status.cli, accountId: account.id })));
    const plans: CodeMachineUsage = {};
    // One CLI at a time: a small machine may hold ten accounts.
    for (const { cli, accountId } of accounts) {
      if (this.stopped) return;
      const key = codePlanKey(cli, accountId);
      // Null for a failed read as for an account without a plan.
      const usage = await bridge.usage(cli, accountId).catch(() => null);
      if (usage) this.last.set(key, { usage, at: Date.now() });
      const kept = this.last.get(key);
      if (kept && Date.now() - kept.at < CODE_USAGE_KEEP_MS) plans[key] = kept.usage;
    }
    if (!this.stopped) await send(plans);
  }
}
