"use client";

import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { linkIssueCommitApi } from "@/lib/agent-api";
import { parseCommitRef } from "@/lib/commit-ref";
import { shortSha } from "@/lib/issue-code-work";
import { issueCodeWorkQueryKey } from "@/lib/use-pull-request-queries";
import { GitCommitIcon } from "@hugeicons/core-free-icons";

/**
 * Links a commit to an issue by hand (MIN-1069): the commit form of "Link to
 * a pull request", for a commit pushed without a pull request whose message
 * did not name the issue. The server reads the commit at the forge, refuses a
 * commit that a pull request linked to the issue carries, and moves the
 * status as a pushed commit would.
 */
export function LinkCommitDialog({
  issueId,
  open,
  onOpenChange,
}: {
  issueId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("IssueUI");
  const tPr = useTranslations("PullRequests");
  const tApi = useTranslations("ApiErrors");
  const tCommon = useTranslations("Common");
  const queryClient = useQueryClient();
  const inputId = useId();
  const errorId = useId();
  const closesId = useId();
  const [value, setValue] = useState("");
  const [closes, setCloses] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setValue("");
    setCloses(false);
    setError(null);
  }, [open]);

  const submit = async () => {
    if (!parseCommitRef(value)) {
      setError(tApi("commitInvalidRef"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await linkIssueCommitApi(issueId, value.trim(), closes);
      void queryClient.invalidateQueries({ queryKey: issueCodeWorkQueryKey(issueId) });
      toast.success(result.already
        ? t("commitAlreadyLinked", { sha: shortSha(result.commit.sha) })
        : t("commitLinkedToast", { sha: shortSha(result.commit.sha) }));
      onOpenChange(false);
    } catch (cause) {
      // The server's refusal is already written for the user.
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!busy) onOpenChange(next); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader icon={GitCommitIcon}>
          <DialogTitle>{tPr("linkCommit")}</DialogTitle>
          <DialogDescription>{t("linkCommitDescription")}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-2">
            <label htmlFor={inputId} className="text-sm font-medium">
              {t("linkCommitLabel")}
            </label>
            <Input
              id={inputId}
              name="commit"
              autoFocus
              required
              value={value}
              disabled={busy}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="font-mono text-xs"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              onChange={(event) => {
                setValue(event.target.value);
                if (error) setError(null);
              }}
            />
            {error && (
              <p id={errorId} role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id={closesId}
              name="closes"
              checked={closes}
              disabled={busy}
              onCheckedChange={(next) => setCloses(next === true)}
            />
            <label htmlFor={closesId} className="text-sm">
              {t("linkCommitCloses")}
            </label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
              {tCommon("cancel")}
            </Button>
            <Button type="submit" disabled={busy || !value.trim()}>
              {t("linkCommitSubmit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
