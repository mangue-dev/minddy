"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Key02Icon, ViewIcon, ViewOffIcon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { REDACTED_MARK } from "@/lib/redaction-mark";
import { ssoEnvLine } from "@/lib/feedback/env-lines";
import {
  integrationKeyEnvLine,
  isIntegrationKind,
} from "@/lib/feedback/integration-contract";
import { CopyStateIcon, CopyStatus } from "@/components/ui/copy-state-icon";
import { useCopyFeedback } from "@/lib/use-copy-feedback";
import type { ToolCallItem } from "@/lib/tool-call-view";
import { toast } from "sonner";
import { resultObject, resultRecord } from "@/lib/numo-tool-results";

/**
 * A credential Numo just created never goes through Numo's reply (MIN-343).
 *
 * A new `mdy_` key or a feedback board's SSO secret reaches the browser with
 * the tool result, live, and nowhere else: the loop redacts it before writing
 * `assistant_messages` and before handing the result to the model. The model
 * never sees it and cannot repeat it, so this card shows it, once.
 *
 * It shows a `.env` line (`MINDDY_API_KEY=…`) rather than the bare value:
 * that is what the settings show and what the integration documentation
 * expects. A reloaded thread holds only `[redacted]`, so the card is gone.
 */

/** The secret a tool result carries, while it is still live: a reloaded
 * thread reads `[redacted]`, and no card shows. */
export function liveSecretOf(
  toolName: string,
  result: unknown
): { envLine: string } | null {
  const r = resultRecord(result);
  if (!r) return null;

  if (toolName === "create_integration") {
    const key = r.key;
    if (typeof key !== "string" || !key || key.includes(REDACTED_MARK)) return null;
    const kind = resultObject(r, "integration")?.kind;
    return {
      envLine: integrationKeyEnvLine(isIntegrationKind(kind) ? kind : "issues", key),
    };
  }

  if (toolName === "configure_feedback_board") {
    const secret = r.sso_secret;
    if (typeof secret !== "string" || !secret || secret.includes(REDACTED_MARK)) {
      return null;
    }
    return { envLine: ssoEnvLine(secret) };
  }

  return null;
}

/** Track newly available credentials by call ID, never by credential material. */
export function liveSecretRevealKey(calls: readonly ToolCallItem[]): string | undefined {
  const ids = calls.filter((call) =>
    call.status === "complete" && call.success !== false && liveSecretOf(call.name, call.result),
  ).map((call) => call.id);
  return ids.length > 0 ? JSON.stringify(ids) : undefined;
}

export function SecretCallout({ envLine }: { envLine: string }) {
  const t = useTranslations("ToolCall");
  const [reveal, setReveal] = useState(false);
  const tc = useTranslations("Common");
  const { state, copied, copy } = useCopyFeedback(1500);

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-primary/25 bg-primary/5 p-3">
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <HugeiconsIcon icon={Key02Icon} className="size-3.5 shrink-0" />
        {t("secretShownOnce")}
      </p>
      <div className="flex items-center gap-2">
        <Input
          readOnly
          type={reveal ? "text" : "password"}
          value={envLine}
          className="font-mono text-xs"
        />
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={reveal ? t("secretHide") : t("secretReveal")}
          onClick={() => setReveal((r) => !r)}
        >
          {reveal ? <HugeiconsIcon icon={ViewOffIcon} className="size-4" /> : <HugeiconsIcon icon={ViewIcon} className="size-4" />}
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("secretCopy")}
          onClick={async () => {
            if (!(await copy(envLine))) toast.error(tc("copyFailed"));
          }}
        >
          <CopyStateIcon copied={copied} checkClassName="text-emerald-500" />
        </Button>
        <CopyStatus state={state} copiedLabel={tc("copied")} />
      </div>
      <p className="text-xs text-muted-foreground">{t("secretStoreServerSide")}</p>
    </div>
  );
}
