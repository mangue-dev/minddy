"use client";

import dynamic from "next/dynamic";

import { useAuthOptional } from "@/lib/auth-context";
import { useCodeBridge } from "@/lib/code-agent/use-code-desktop";

// The event format it reads weighs on the bundle: only the desktop app loads it.
const CodeSessionKeeper = dynamic(() => import("@/components/code-agent/code-session-keeper"), { ssr: false });
const CodePreferencesSync = dynamic(() => import("@/components/code-agent/code-preferences-sync"), { ssr: false });

/**
 * Records the code agent sessions this computer runs and keeps their picks on
 * the account, in the desktop app only (MIN-1132).
 */
export function DesktopCodeSessions() {
  const bridge = useCodeBridge();
  const userId = useAuthOptional()?.user?.id;
  if (!bridge || !userId) return null;
  return (
    <>
      <CodeSessionKeeper bridge={bridge} userId={userId} />
      {/* One per account: a change of account starts from the new account's picks. */}
      <CodePreferencesSync key={userId} />
    </>
  );
}
