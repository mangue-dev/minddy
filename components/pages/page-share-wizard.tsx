"use client";

import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Comment01Icon,
  GlobeIcon,
  Key02Icon,
  PencilEdit02Icon,
  Share03Icon,
  ViewIcon,
} from "@hugeicons/core-free-icons";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { type SceneIcon } from "@/components/illustrations/iso-icon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { CopyStateIcon, CopyStatus } from "@/components/ui/copy-state-icon";
import { Input } from "@/components/ui/input";
import { WizardChoiceCard } from "@/components/wizard/wizard-choice-card";
import { WizardDialog, type WizardStep } from "@/components/wizard/wizard-dialog";
import { updatePageShareApi, type PageShareState } from "@/lib/pages-api";
import { MIN_SHARE_PASSWORD_LENGTH } from "@/lib/share-password";
import type { PageShare, ShareAccess } from "@/lib/types";
import { useCopyFeedback } from "@/lib/use-copy-feedback";
import { useNativeShare } from "@/lib/use-native-share";

function sceneIcon(icon: IconSvgElement): SceneIcon {
  return function HugeiconsSceneIcon({ className, style }) {
    return <HugeiconsIcon icon={icon} className={className} style={style} />;
  };
}

const KeySceneIcon = sceneIcon(Key02Icon);
const GlobeSceneIcon = sceneIcon(GlobeIcon);
const ReadSceneIcon = sceneIcon(ViewIcon);
const CommentSceneIcon = sceneIcon(Comment01Icon);
const EditSceneIcon = sceneIcon(PencilEdit02Icon);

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
  const linkCopy = useCopyFeedback();
  const nativeShare = useNativeShare();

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
    ...(database || descendantCount > 0 ? (["scope"] as const) : []),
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
  const copyLink = async () => {
    if (shareUrl && !(await linkCopy.copy(shareUrl))) toast.error(tc("copyFailed"));
  };

  const submitLabel = (id: StepId) => (id === lastQuestion ? t("title") : undefined);
  const stepDefs: Record<StepId, WizardStep<StepId>> = {
    level: {
      id: "level",
      title: t("wizardLevelTitle"),
      subtitle: t("description", { name: title }),
      wide: true,
      submitLabel: submitLabel("level"),
      content: (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" role="radiogroup" aria-label={t("wizardLevelTitle")}>
          <WizardChoiceCard
            selected={level === "password"}
            icon={KeySceneIcon}
            label={t("levelPassword")}
            description={t("levelPasswordDescription")}
            onSelect={() => setLevel("password")}
          />
          <WizardChoiceCard
            selected={level === "public"}
            icon={GlobeSceneIcon}
            label={t("levelPublic")}
            description={t("levelPublicDescription")}
            onSelect={() => setLevel("public")}
          />
        </div>
      ),
    },
    access: {
      id: "access",
      title: t("wizardAccessTitle"),
      subtitle: t("wizardAccessSubtitle"),
      wide: true,
      content: (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3" role="radiogroup" aria-label={t("wizardAccessTitle")}>
          <WizardChoiceCard
            selected={access === "read"}
            icon={ReadSceneIcon}
            label={t("accessRead")}
            description={t("accessReadDescription")}
            onSelect={() => setAccess("read")}
          />
          <WizardChoiceCard
            selected={access === "comment"}
            icon={CommentSceneIcon}
            label={t("accessComment")}
            description={t("accessCommentDescription")}
            onSelect={() => setAccess("comment")}
          />
          <WizardChoiceCard
            selected={access === "edit"}
            icon={EditSceneIcon}
            label={t("accessEdit")}
            description={t("accessEditDescription")}
            onSelect={() => setAccess("edit")}
          />
        </div>
      ),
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
      content: database ? (
        <p className="text-sm text-muted-foreground">{t("databaseChildren")}</p>
      ) : (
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
        <div className="flex flex-wrap items-center gap-2">
          <Input
            readOnly
            aria-label={t("copyLink")}
            value={shareUrl}
            onFocus={(event) => event.currentTarget.select()}
            className="min-w-40 flex-1 font-mono text-xs"
          />
          <Button type="button" variant="outline" className="shrink-0" onClick={copyLink}>
            <CopyStateIcon copied={linkCopy.copied} checkClassName="text-success" />
            {t("copyLink")}
          </Button>
          {nativeShare.canShare && (
            <Button
              type="button"
              variant="outline"
              className="shrink-0"
              onClick={() => void nativeShare.share({ title, url: shareUrl })}
            >
              <HugeiconsIcon icon={Share03Icon} />
              {tc("share")}
            </Button>
          )}
          <CopyStatus state={linkCopy.state} copiedLabel={t("linkCopied")} failedLabel={tc("copyFailed")} />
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
