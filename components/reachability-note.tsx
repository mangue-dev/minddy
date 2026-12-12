"use client";

import { useTranslations } from "next-intl";
import type { PublicReachability } from "@/lib/capabilities";
import type { MessageKey } from "@/lib/i18n-keys";
import { useOptionalRuntimeConfig } from "@/lib/runtime-config-provider";
import { cn } from "@/lib/utils";

/**
 * Who can open this instance's address (MIN-867). Public outside a runtime
 * configuration (an isolated test tree) and on an instance too old to say.
 */
export function usePublicReachability(): PublicReachability {
  return useOptionalRuntimeConfig()?.publicReachability ?? "public";
}

/** What the note is about: a link to open, or what reaches the instance from outside. */
export type ReachabilitySubject = "link" | "integration" | "feedback";

const NOTE = {
  link: { local: "link_local", network: "link_network" },
  integration: { local: "integration_local", network: "integration_network" },
  feedback: { local: "feedback_local", network: "feedback_network" },
} as const satisfies Record<
  ReachabilitySubject,
  Record<Exclude<PublicReachability, "public">, MessageKey<"Reachability">>
>;

/**
 * One sentence saying how far this instance's address reaches, where it
 * matters: under a link that is handed out, and where an app or a visitor
 * would have to reach the instance. Nothing on a public instance.
 */
export function ReachabilityNote({
  subject,
  className,
}: {
  subject: ReachabilitySubject;
  className?: string;
}) {
  const t = useTranslations("Reachability");
  const reachability = usePublicReachability();
  if (reachability === "public") return null;
  return (
    <p className={cn("text-sm text-muted-foreground", className)}>
      {t(NOTE[subject][reachability])}
    </p>
  );
}
