"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AuthColumn } from "@/components/auth/auth-chrome";
import { RedirectingScreen } from "@/components/auth/redirecting-screen";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/user-avatar";
import { sanitizeInternalRedirectPath } from "@/lib/auth-redirect";
import { getDesktopBridge } from "@/lib/desktop/bridge";
import { LOCAL_INSTANCE_ORIGIN } from "@/lib/desktop/local-account";
import { forgetLocalSignOut, readLocalSignOut } from "@/lib/desktop/local-sign-out";
import { hasMfaEnabled } from "@/lib/mfa";
import { getSupabase } from "@/lib/supabase";

/**
 * How long the page waits for the app's session and the app's first page
 * before it says so (MIN-1163). The app's own sign-in takes a few seconds at
 * most; a slower answer means it is stuck, and a blank screen with no way out
 * is worse than a message.
 */
export const LOCAL_SIGN_IN_TIMEOUT_MS = 30_000;

type Phase =
  /** Not the app's own instance, or no account the app manages: the forms show. */
  | { kind: "idle" }
  /** The app's session is on its way, then the app's first page. */
  | { kind: "busy" }
  /** The owner signed out on purpose (`lib/desktop/local-sign-out.ts`). */
  | { kind: "signedOut"; name: string | null; avatar: string | null }
  /** The app did not answer in time, or its session was refused. */
  | { kind: "failed" };

/**
 * Signs the desktop app's own local account in (MIN-781).
 *
 * On the minddy the app installed on this computer, nobody should type an
 * email or a password: the app manages that account and hands this page a
 * session (`bridge.localSession`), which the Supabase client adopts like any
 * sign-in. Everywhere else the bridge answers null and the forms stay.
 *
 * On the managed instance's own address the forms are covered while the app
 * answers, so they do not flash before the redirect. They stay covered on
 * that address (MIN-1163): its owner never chose a password and sign-ups are
 * closed there, so the forms lead nowhere. After a sign-out the cover says so
 * and offers one button to sign in again; a sign-in that does not finish in
 * time turns into a message with a retry, never an endless loading screen.
 * Both offer the way to another server, minddy Cloud included.
 */
export function DesktopLocalSignIn({ onCover }: { onCover?: (covering: boolean) => void }) {
  const t = useTranslations("Auth");
  const tCommon = useTranslations("Common");
  const tWelcome = useTranslations("DesktopWelcome");
  const router = useRouter();
  // Read at call time: the sign-in starts once per page, whatever re-renders.
  const routerRef = useRef(router);
  routerRef.current = router;
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  /** Numbers each attempt: only the latest one may change the screen. */
  const attempt = useRef(0);

  const signIn = useCallback(async () => {
    const bridge = getDesktopBridge();
    if (!bridge?.localSession) return;
    const covering = window.location.origin === LOCAL_INSTANCE_ORIGIN;
    const current = ++attempt.current;
    const live = () => current === attempt.current;
    // On the app's own address a failure is a message; elsewhere the forms
    // stay the way in.
    const fail = () => {
      if (live()) setPhase(covering ? { kind: "failed" } : { kind: "idle" });
    };
    if (covering) setPhase({ kind: "busy" });
    // Cleared by the next attempt or the end of the page; a hand-off that
    // lands elsewhere unmounts this screen first.
    const timer = window.setTimeout(fail, LOCAL_SIGN_IN_TIMEOUT_MS);
    const settle = (next: Phase) => {
      window.clearTimeout(timer);
      if (live()) setPhase(next);
    };
    try {
      const session = await bridge.localSession();
      if (!live()) return;
      if (!session) {
        // An installation the person chose rather than one the app made:
        // it keeps its own accounts and its forms.
        settle({ kind: "idle" });
        return;
      }
      setPhase({ kind: "busy" });
      const supabase = getSupabase();
      const { error } = await supabase.auth.setSession(session);
      if (!live()) return;
      if (error) {
        window.clearTimeout(timer);
        fail();
        return;
      }
      // The app turns off a second factor enrolled before the instance stopped
      // offering it (MIN-1164) before it answers. Should one remain, the proxy
      // would send every page back here: the form underneath asks for its code
      // rather than this screen waiting for a page that never comes.
      const { data: signedIn } = await supabase.auth.getSession();
      if (hasMfaEnabled(signedIn.session?.user?.app_metadata)) {
        const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (!live()) return;
        if (assurance?.currentLevel !== "aal2" && assurance?.nextLevel === "aal2") {
          settle({ kind: "idle" });
          return;
        }
      }
      forgetLocalSignOut();
      routerRef.current.replace(sanitizeInternalRedirectPath(new URLSearchParams(window.location.search).get("redirect")));
      // The timer stays: a page that bounces back here ends on the message.
    } catch {
      window.clearTimeout(timer);
      fail();
    }
  }, []);

  useEffect(() => {
    const bridge = getDesktopBridge();
    if (!bridge?.localSession) return;
    const signedOut = window.location.origin === LOCAL_INSTANCE_ORIGIN ? readLocalSignOut() : null;
    if (signedOut) setPhase({ kind: "signedOut", name: signedOut.name, avatar: signedOut.avatar });
    else void signIn();
    return () => {
      // Any answer that arrives after the page is gone changes nothing.
      attempt.current += 1;
    };
  }, [signIn]);

  const covering = phase.kind !== "idle";
  useEffect(() => {
    onCover?.(covering);
  }, [covering, onCover]);

  if (phase.kind === "idle") return null;
  if (phase.kind === "busy") return <RedirectingScreen label={t("localSignIn")} className="z-[60]" />;

  const bridge = getDesktopBridge();
  const changeServer = bridge?.openServerPicker ? (
    <div className="flex justify-center">
      <Button variant="ghost" size="sm" className="rounded-full text-muted-foreground" onClick={() => bridge.openServerPicker?.()}>
        {t("localChangeServer")}
      </Button>
    </div>
  ) : null;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-background">
      <AuthColumn inDesktopApp footer={changeServer}>
        {phase.kind === "signedOut" ? (
          <div className="flex flex-col items-center gap-6 text-center">
            <h1 className="font-display text-2xl font-semibold tracking-tight">{t("localSignedOutTitle")}</h1>
            <Button
              className="h-11 w-full gap-2.5 rounded-full"
              onClick={() => {
                forgetLocalSignOut();
                void signIn();
              }}
            >
              {/* The account's face before its name; decorative, the name says who. */}
              {phase.avatar ? <UserAvatar seed={phase.avatar} alt="" className="size-6" /> : null}
              {phase.name ? t("localSignInAs", { name: phase.name }) : tCommon("readSignInAgain")}
            </Button>
          </div>
        ) : (
          <div role="alert" className="flex flex-col items-center gap-6 text-center">
            <div className="space-y-2">
              <h1 className="font-display text-2xl font-semibold tracking-tight">{t("localSignInFailedTitle")}</h1>
              <p className="text-sm leading-relaxed text-muted-foreground">{t("localSignInFailedBody")}</p>
            </div>
            <div className="flex w-full flex-col gap-2">
              <Button className="h-11 w-full rounded-full" onClick={() => void signIn()}>
                {tCommon("retry")}
              </Button>
              {bridge?.openLocalLog && (
                <Button variant="outline" className="h-11 w-full rounded-full" onClick={() => bridge.openLocalLog?.()}>
                  {tWelcome("viewLog")}
                </Button>
              )}
            </div>
          </div>
        )}
      </AuthColumn>
    </div>
  );
}
