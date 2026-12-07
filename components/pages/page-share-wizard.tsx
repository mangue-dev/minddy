"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ShareAccessChoice, ShareLevelChoice, ShareLinkField } from "@/components/pages/share-choices";
import { ShareBoardSwitch } from "@/components/share-board-switch";
import { WizardDialog, type WizardStep } from "@/components/wizard/wizard-dialog";
import { updatePageShareApi, type PageShareState } from "@/lib/pages-api";
import { MIN_SHARE_PASSWORD_LENGTH } from "@/lib/share-password";
import type { PageShare, ShareAccess } from "@/lib/types";

type StepId = "level" | "access" | "password" | "scope" | "done";

/**
 * Sharing a page or a database for the first time (MIN-1065), as a wizard:
 * one question per step, in the order the answers depend on each other.
 *
 *   who opens the link → what they can do → the password → the sub-pages → the link
 *
 * A link anyone can open only reads, so it skips the two middle steps; a page
 * without sub-pages skips theirs. Nothing is created before the last question
 * is answered: closing the wizard on the way shares nothing. The link that
 * exists afterwards is managed in the Share dialog
 * (components/pages/page-publish-dialog.tsx) and from the project's Shared
 * items settings.
 */
export function PageShareWizard({
  projectId,
  pageId,
  title,
  descendantCount,
  database = false,
  open,
  onOpenChange,
}: {
  projectId: string;
  pageId: string;
  title: string;
  /** The number of live pages below this one: the sub-pages step says it. */
  descendantCount: number;
  /** A database's entries always leave with it. */
  database?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("PublishPage");
  const tc = useTranslations("Common");
  const queryClient = useQueryClient();

  const [level, setLevel] = useState<"password" | "public">("password");
  const [access, setAccess] = useState<ShareAccess>("read");
  const [password, setPassword] = useState("");
  const [includeChildren, setIncludeChildren] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [working, setWorking] = useState(false);
  const [share, setShare] = useState<PageShare | null>(null);

  // A wizard opened again starts over: the last one's answers were about
  // another link, or another page.
  useEffect(() => {
    if (!open) return;
    setLevel("password");
    setAccess("read");
    setPassword("");
    setIncludeChildren(false);
    setStepIndex(0);
    setShare(null);
  }, [open, pageId]);

  const steps: StepId[] = [
    "level",
    ...(level === "password" ? (["access", "password"] as const) : []),
    ...(!database && descendantCount > 0 ? (["scope"] as const) : []),
    "done",
  ];
  const lastQuestion = steps[steps.length - 2];

  const create = async () => {
    setWorking(true);
    try {
      const next = await updatePageShareApi(projectId, pageId, {
        level,
        ...(level === "password" ? { access, password: password.trim() } : {}),
        ...(database ? {} : { include_children: includeChildren }),
      });
      setShare(next);
      queryClient.setQueryData<PageShareState>(["page-share", pageId], { share: next, guests: [] });
      void queryClient.invalidateQueries({ queryKey: ["page-share-live", projectId] });
      void queryClient.invalidateQueries({ queryKey: ["project-shares", projectId] });
      setStepIndex(steps.length - 1);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setWorking(false);
    }
  };

  const shareUrl = share ? `${window.location.origin}/p/${share.token}` : "";

  const submitLabel = (id: StepId) => (id === lastQuestion ? t("title") : undefined);
  const stepDefs: Record<StepId, WizardStep<StepId>> = {
    level: {
      id: "level",
      title: t("wizardLevelTitle"),
      subtitle: t("description", { name: title }),
      wide: true,
      submitLabel: submitLabel("level"),
      content: (
        <ShareLevelChoice level={level} onChange={setLevel} detailed />
      ),
    },
    access: {
      id: "access",
      title: t("wizardAccessTitle"),
      subtitle: t("wizardAccessSubtitle"),
      wide: true,
      content: <ShareAccessChoice access={access} onChange={setAccess} detailed />,
    },
    password: {
      id: "password",
      title: t("wizardPasswordTitle"),
      subtitle: t("wizardPasswordSubtitle"),
      submitLabel: submitLabel("password"),
      submitDisabled: password.trim().length < MIN_SHARE_PASSWORD_LENGTH,
      content: (
        <div className="space-y-1.5">
          <Input
            type="password"
            autoComplete="new-password"
            autoFocus
            aria-label={t("passwordPlaceholder")}
            minLength={MIN_SHARE_PASSWORD_LENGTH}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={t("passwordPlaceholder")}
          />
          <p className="text-xs text-muted-foreground">{t("passwordMinHint")}</p>
        </div>
      ),
    },
    scope: {
      id: "scope",
      title: t("wizardScopeTitle"),
      submitLabel: submitLabel("scope"),
      content: (
        <label className="flex items-start gap-2.5">
          <Checkbox
            checked={includeChildren}
            onCheckedChange={(checked) => setIncludeChildren(checked === true)}
            className="mt-0.5"
          />
          <span className="flex flex-col gap-0.5">
            <span className="text-sm">{t("includeChildren")}</span>
            {/* A count, never a bare box: it is the only way to know what leaves. */}
            <span className="text-xs text-muted-foreground">
              {includeChildren
                ? t("childrenIncluded", { count: descendantCount })
                : t("childrenExcluded", { count: descendantCount })}
            </span>
          </span>
        </label>
      ),
    },
    done: {
      id: "done",
      title: t("wizardDoneTitle"),
      subtitle: level === "password" ? t("wizardDonePassword") : t("hintPublic"),
      lockBack: true,
      submitLabel: tc("close"),
      content: (
        <div className="flex flex-col gap-5">
          <ShareLinkField url={shareUrl} title={title} />
          <ShareBoardSwitch projectId={projectId} kind="page" targetId={pageId} enabled={shareUrl !== ""} />
        </div>
      ),
    },
  };

  return (
    <WizardDialog
      open={open}
      onOpenChange={onOpenChange}
      label={t("title")}
      steps={steps.map((id) => stepDefs[id])}
      stepIndex={stepIndex}
      onStepIndexChange={setStepIndex}
      submitting={working}
      onSubmit={(id) => {
        if (id === "done") onOpenChange(false);
        else if (id === lastQuestion) void create();
        else setStepIndex((index) => index + 1);
      }}
    />
  );
}
