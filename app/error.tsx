"use client";

import { CrashReport } from "@/components/crash-report";

/**
 * A render error, not an unreachable server (MIN-945). The signed-in app
 * catches its own crashes closer to where they happen
 * (`components/app-crash-boundary.tsx`); this one covers every other route,
 * where the reader may have no account to send a report from.
 */
export default function Error({ error }: { error: unknown }) {
  return <CrashReport error={error} placement="screen" />;
}
