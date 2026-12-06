"use client";

import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Copy01Icon,
  GlobeIcon,
  Key02Icon,
  PencilEdit02Icon,
  Share03Icon,
  ViewIcon,
} from "@hugeicons/core-free-icons";
import { useId } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { type SceneIcon } from "@/components/illustrations/iso-icon";
import { Button } from "@/components/ui/button";
import { CopyStateIcon, CopyStatus } from "@/components/ui/copy-state-icon";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { SplitButton } from "@/components/ui/split-button";
import { Switch } from "@/components/ui/switch";
import { WizardChoiceCard } from "@/components/wizard/wizard-choice-card";
import type { ShareAccess } from "@/lib/types";
import { useCopyFeedback } from "@/lib/use-copy-feedback";
import { useNativeShare } from "@/lib/use-native-share";

// The controls the share wizard and the link's settings have in common
// (MIN-1065): the same question is asked the same way in both.

function sceneIcon(icon: IconSvgElement): SceneIcon {
  return function HugeiconsSceneIcon({ className, style }) {
    return <HugeiconsIcon icon={icon} className={className} style={style} />;
  };
}

const KeySceneIcon = sceneIcon(Key02Icon);
const GlobeSceneIcon = sceneIcon(GlobeIcon);
const ReadSceneIcon = sceneIcon(ViewIcon);
const EditSceneIcon = sceneIcon(PencilEdit02Icon);

/** Who opens the link: with a password, or anyone who has it. */
export function ShareLevelChoice({
  level,
  onChange,
  detailed = false,
}: {
  level: "password" | "public";
  onChange: (level: "password" | "public") => void;
  /** The wizard explains each option; the settings only name them. */
  detailed?: boolean;
}) {
  const t = useTranslations("PublishPage");
  return (
    <div className="grid grid-cols-2 gap-3 app-mobile:grid-cols-1" role="radiogroup" aria-label={t("wizardLevelTitle")}>
      <WizardChoiceCard
        selected={level === "password"}
        icon={KeySceneIcon}
        label={t("levelPassword")}
        description={detailed ? t("levelPasswordDescription") : undefined}
        compact={!detailed}
        onSelect={() => onChange("password")}
      />
      <WizardChoiceCard
        selected={level === "public"}
        icon={GlobeSceneIcon}
        label={t("levelPublic")}
        description={detailed ? t("levelPublicDescription") : undefined}
        compact={!detailed}
        onSelect={() => onChange("public")}
      />
    </div>
  );
}

/**
 * What the link's visitors can do, asked as a project invitation asks it
 * (components/project-members.tsx): reading or editing, and commenting as an
 * option of reading.
 */
export function ShareAccessChoice({
  access,
  onChange,
  detailed = false,
  disabled = false,
}: {
  access: ShareAccess;
  onChange: (access: ShareAccess) => void;
  detailed?: boolean;
  disabled?: boolean;
}) {
  const t = useTranslations("PublishPage");
  const commentId = useId();
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 app-mobile:grid-cols-1" role="radiogroup" aria-label={t("accessLabel")}>
        <WizardChoiceCard
          selected={access !== "edit"}
          icon={ReadSceneIcon}
          label={t("accessRead")}
          description={detailed ? t("accessReadDescription") : undefined}
          compact={!detailed}
          onSelect={() => {
            if (!disabled && access === "edit") onChange("read");
          }}
        />
        <WizardChoiceCard
          selected={access === "edit"}
          icon={EditSceneIcon}
          label={t("accessEdit")}
          description={detailed ? t("accessEditDescription") : undefined}
          compact={!detailed}
          onSelect={() => {
            if (!disabled && access !== "edit") onChange("edit");
          }}
        />
      </div>
      {access !== "edit" && (
        <div className="flex items-center justify-between gap-3 px-1">
          <label htmlFor={commentId} className="text-sm">{t("accessComment")}</label>
          <Switch
            id={commentId}
            checked={access === "comment"}
            disabled={disabled}
            onCheckedChange={(checked) => onChange(checked ? "comment" : "read")}
          />
        </div>
      )}
    </div>
  );
}

/**
 * The link and the way to hand it over. Where the device has a share sheet,
 * sending is the button and copying its option; elsewhere copying is the
 * button.
 */
export function ShareLinkField({ url, title }: { url: string; title: string }) {
  const t = useTranslations("PublishPage");
  const tc = useTranslations("Common");
  const linkCopy = useCopyFeedback();
  const nativeShare = useNativeShare();
  const copy = async () => {
    // The confirmation is the live region below: a modal hides the toaster
    // from screen readers.
    if (!(await linkCopy.copy(url))) toast.error(tc("copyFailed"));
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        readOnly
        aria-label={t("linkTitle")}
        value={url}
        onFocus={(event) => event.currentTarget.select()}
        className="min-w-40 flex-1 font-mono text-xs"
      />
      {nativeShare.canShare ? (
        <SplitButton
          type="button"
          variant="outline"
          className="shrink-0"
          menuLabel={t("shareOptions")}
          onClick={() => void nativeShare.share({ title, url })}
          menu={
            <DropdownMenuItem
              onSelect={() => {
                // The menu closes on the choice: nothing on screen says it worked.
                void linkCopy.copy(url).then((copied) => {
                  if (copied) toast.success(t("linkCopied"));
                  else toast.error(tc("copyFailed"));
                });
              }}
            >
              <HugeiconsIcon icon={Copy01Icon} />
              {t("copyLink")}
            </DropdownMenuItem>
          }
        >
          <HugeiconsIcon icon={Share03Icon} />
          {tc("share")}
        </SplitButton>
      ) : (
        <Button type="button" variant="outline" className="shrink-0" onClick={() => void copy()}>
          <CopyStateIcon copied={linkCopy.copied} checkClassName="text-success" />
          {t("copyLink")}
        </Button>
      )}
      <CopyStatus state={linkCopy.state} copiedLabel={t("linkCopied")} failedLabel={tc("copyFailed")} />
    </div>
  );
}
