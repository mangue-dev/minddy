"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { UserAvatarPicker } from "@/components/user-avatar-picker";
import { AUTH_SUBMIT_CLASS } from "@/components/auth/auth-chrome";
import { FirstRunLayer } from "@/components/first-run/first-run-layer";
import { useAuth } from "@/lib/auth-context";
import {
  ACQUISITION_DETAIL_MAX,
  ACQUISITION_SOURCES,
  acquisitionMetadata,
  acquisitionProperties,
  isAcquisitionSurveyHost,
  type AcquisitionSource,
} from "@/lib/acquisition-survey";
import { PROFILE_SETUP_META_KEY, suggestedName } from "@/lib/first-run";
import { useAnalytics } from "@/lib/use-analytics";
import { useMyAvatarSource, useRegenerateAvatar, useUploadAvatar } from "@/lib/use-my-avatar";

/**
 * The name and the picture of a new account (MIN-907), asked once, right
 * after the first sign-in, on every platform. Sign-up only asks for an
 * address and a password; an account from a sign-in service arrives with
 * the service's name in the field.
 */
export function ProfileSetupScreen({ onDone }: {
  /** Back from the tour: saving returns to it instead of the gate. */
  onDone?: () => void;
} = {}) {
  const t = useTranslations("Auth");
  const tCommon = useTranslations("Common");
  const { user, updateUserMetadata } = useAuth();
  const { track, setPersonProperties } = useAnalytics();
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const [name, setName] = useState(() => suggestedName(meta));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Asked once, on the first pass rather than when the tour sends the user
  // back here, and on the official minddy hosts only (MIN-1056). The screen
  // is client-only, so the hostname is known on first render.
  const [askSource] = useState(() => !onDone && isAcquisitionSurveyHost(window.location.hostname));
  const [source, setSource] = useState<AcquisitionSource | null>(null);
  const [sourceDetail, setSourceDetail] = useState("");
  const avatar = useMyAvatarSource();
  // The tour follows: its code loads while the name is typed.
  useEffect(() => {
    void import("@/components/first-run/onboarding-screen");
  }, []);
  const regenerate = useRegenerateAvatar();
  const upload = useUploadAvatar();

  const save = async () => {
    const next = name.trim();
    if (!next) return setError(t("nameRequired"));
    setError(null);
    setSaving(true);
    try {
      const acquisition = askSource ? acquisitionProperties(source, sourceDetail) : null;
      // Kept on the account whatever the cookie choice (MIN-1093); PostHog
      // still receives it only once analytics are accepted.
      await updateUserMetadata({
        full_name: next,
        display_name: next,
        [PROFILE_SETUP_META_KEY]: true,
        ...acquisitionMetadata(meta, acquisition),
      });
      track("profile_updated", { field: "name" });
      if (acquisition) setPersonProperties(undefined, acquisition);
      setSaving(false);
      onDone?.();
    } catch (err) {
      setError((err as Error).message || t("errorUnexpected"));
      setSaving(false);
    }
  };

  return (
    <FirstRunLayer label={t("signupIdentityTitle")}>
      <form
        className="space-y-6"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div className="text-center">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-balance">{t("signupIdentityTitle")}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("signupIdentitySubtitle")}</p>
        </div>
        <UserAvatarPicker
          source={avatar}
          uploadLabel={t("uploadAvatar")}
          generateLabel={t("newLoreleiAvatar")}
          uploading={upload.isPending}
          generating={regenerate.isPending}
          onUpload={(file) => {
            if (file.type && !file.type.startsWith("image/")) {
              toast.error(t("avatarInvalidFile"));
              return;
            }
            upload.mutate(file, { onError: (err) => toast.error((err as Error).message) });
          }}
          onGenerate={() => regenerate.mutate(undefined, { onError: (err) => toast.error((err as Error).message) })}
        />
        <div className="space-y-3">
          <Input
            id="profile-name"
            aria-label={t("fullName")}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "profile-error" : undefined}
            className="h-12 app-desktop:h-12 bg-control text-base"
            autoComplete="name"
            enterKeyHint="done"
            placeholder={t("fullNamePlaceholder")}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          {error ? (
            <p id="profile-error" role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          {askSource ? (
            <div className="space-y-2 pt-1 text-left">
              <label htmlFor="profile-acquisition" className="block text-sm font-medium">
                {t("acquisitionLabel")}
              </label>
              <Select value={source ?? undefined} onValueChange={(value) => setSource(value as AcquisitionSource)}>
                <SelectTrigger id="profile-acquisition" className="h-12 w-full bg-control text-base">
                  <SelectValue placeholder={t("acquisitionPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  {ACQUISITION_SOURCES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {t(`acquisition_${value}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {source === "other" ? (
                <>
                  <label htmlFor="profile-acquisition-detail" className="sr-only">
                    {t("acquisitionOtherLabel")}
                  </label>
                  <Input
                    id="profile-acquisition-detail"
                    className="h-12 app-desktop:h-12 bg-control text-base"
                    maxLength={ACQUISITION_DETAIL_MAX}
                    enterKeyHint="done"
                    placeholder={t("acquisitionOtherLabel")}
                    value={sourceDetail}
                    onChange={(event) => setSourceDetail(event.target.value)}
                  />
                </>
              ) : null}
            </div>
          ) : null}
          <Button type="submit" disabled={saving} className={AUTH_SUBMIT_CLASS}>
            {saving && <Spinner />}
            {tCommon("continue")}
          </Button>
        </div>
      </form>
    </FirstRunLayer>
  );
}
