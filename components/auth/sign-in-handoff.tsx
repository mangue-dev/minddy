"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { RedirectingScreen } from "@/components/auth/redirecting-screen";
import { cn } from "@/lib/utils";
import { endSignInHandoff, signInHandoffPending, waitForHandoffContent } from "@/lib/sign-in-handoff";

/** How long the mark takes to fade into the page. */
const FADE_MS = 200;

/**
 * The sign-in screen's mark, kept over the signed-in app until the page it
 * landed on shows its content (lib/sign-in-handoff.ts). Renders nothing on
 * any other load.
 */
export function SignInHandoff() {
  const t = useTranslations("Auth");
  const [phase, setPhase] = useState<"idle" | "covering" | "leaving">("idle");

  // Before paint, so the mark the sign-in screen showed never blinks out.
  useLayoutEffect(() => {
    if (signInHandoffPending()) setPhase("covering");
  }, []);

  useEffect(() => {
    if (phase === "covering") {
      return waitForHandoffContent(() => {
        endSignInHandoff();
        setPhase("leaving");
      });
    }
    if (phase === "leaving") {
      const timer = setTimeout(() => setPhase("idle"), FADE_MS);
      return () => clearTimeout(timer);
    }
  }, [phase]);

  // Leaving the app before the page showed (a sign-out) must not leave the
  // document covered.
  useEffect(() => () => endSignInHandoff(), []);

  if (phase === "idle") return null;
  return (
    <RedirectingScreen
      label={t("redirecting")}
      continued
      className={cn("transition-opacity duration-200 ease-out", phase === "leaving" && "pointer-events-none opacity-0")}
    />
  );
}
