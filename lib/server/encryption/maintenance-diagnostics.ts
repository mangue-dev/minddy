import "server-only";

const FAILURE_REASON = /^[a-z_]{1,40}$/;

/** Keep only fixed reason codes with positive counts, never free-form error text. */
function failureReasons(value: unknown): Record<string, number> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const reasons: Record<string, number> = {};
  for (const [reason, count] of Object.entries(value)) {
    if (FAILURE_REASON.test(reason) && Number.isSafeInteger(count) && (count as number) > 0) {
      reasons[reason] = count as number;
    }
  }
  return Object.keys(reasons).length > 0 ? reasons : null;
}

/** Inspect the route's fixed result keys, never worker exceptions or row content. */
export function maintenanceDiagnostics(result: Record<string, unknown>, signal: AbortSignal) {
  const failedDomains: string[] = [];
  const interruptedDomains: string[] = [];
  const failureReasonsByDomain: Record<string, Record<string, number>> = {};
  for (const [domain, value] of Object.entries(result)) {
    if (domain === "invitation_failed" && value === true) failedDomains.push("invitations");
    if (!value || typeof value !== "object" || Array.isArray(value)) continue;
    const batch = value as { failed?: unknown; interrupted?: unknown; failure_reasons?: unknown };
    if (batch.failed === true || typeof batch.failed === "number" && batch.failed > 0) {
      failedDomains.push(domain);
      const reasons = failureReasons(batch.failure_reasons);
      if (reasons) failureReasonsByDomain[domain] = reasons;
    }
    if (batch.interrupted === true) interruptedDomains.push(domain);
  }
  return {
    aborted: signal.aborted, failed_domains: failedDomains, interrupted_domains: interruptedDomains,
    ...(Object.keys(failureReasonsByDomain).length > 0 ? { failure_reasons: failureReasonsByDomain } : {}),
  };
}
