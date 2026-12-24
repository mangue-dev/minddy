"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { SecurityCheckIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { GROUP_SURFACE } from "@/components/ui/card";
import type { CodeOpenApproval } from "@/lib/code-agent/session-state";

/**
 * A permission the CLI asks before running a tool (MIN-1132), in the
 * composer's place like a question. The person's choice goes back to the CLI
 * as it is; the card is that confirmation, so it asks nothing more.
 */
export function CodeApprovalCard({
  approval,
  onRespond,
}: {
  approval: CodeOpenApproval;
  onRespond: (decision: "allow" | "deny") => Promise<unknown>;
}) {
  const t = useTranslations("CodeAgent");
  const [pending, setPending] = useState<"allow" | "deny" | null>(null);

  const answer = async (decision: "allow" | "deny") => {
    setPending(decision);
    try {
      await onRespond(decision);
    } finally {
      setPending(null);
    }
  };

  return (
    <section
      aria-label={t("approvalTitle", { tool: approval.tool })}
      {...GROUP_SURFACE}
      className="flex flex-col gap-3 rounded-2xl bg-control p-4"
    >
      <div className="flex items-center gap-2 text-sm font-medium">
        <HugeiconsIcon icon={SecurityCheckIcon} className="size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 truncate">{t("approvalTitle", { tool: approval.tool })}</span>
      </div>
      {approval.summary.trim() ? (
        <pre className="content-selectable max-h-60 overflow-auto rounded-md bg-surface-sunken px-3 py-2 font-mono text-xs leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">
          {approval.summary}
        </pre>
      ) : null}
      {approval.truncated ? <p className="text-sm text-muted-foreground">{t("approvalTruncated")}</p> : null}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" disabled={pending !== null} onClick={() => void answer("deny")}>
          {t("approvalDeny")}
        </Button>
        {approval.truncated ? null : (
          <Button type="button" size="sm" disabled={pending !== null} onClick={() => void answer("allow")}>
            {t("approvalAllow")}
          </Button>
        )}
      </div>
    </section>
  );
}
