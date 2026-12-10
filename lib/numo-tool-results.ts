/**
 * Tolerant readers for the result fields the client reads by name (MIN-1118).
 * A result comes from the live stream, the journal or a stored row, possibly
 * written by an older release: it may be a string, lack a field or be cut.
 * Each reader returns `undefined` or `null` rather than throwing.
 *
 * Client-safe: no server imports.
 */

/** The result as a plain object, or `undefined` for anything else. */
export function resultRecord(result: unknown): Record<string, unknown> | undefined {
  return result && typeof result === "object" && !Array.isArray(result)
    ? result as Record<string, unknown>
    : undefined;
}

/** A nested object of the result (`issue`, `objective`, `routine`, `view`...). */
export function resultObject(result: unknown, key: string): Record<string, unknown> | undefined {
  return resultRecord(resultRecord(result)?.[key]);
}

/** The account settings an `update_account_settings` result echoes back. */
export function settingsEcho(result: unknown): Record<string, unknown> | undefined {
  return resultObject(result, "settings");
}

/** The fields of a seed proposal result; `proposal.issues` is validated by the card. */
export function seedProposalFields(
  result: unknown,
): { projectId: string; proposal: { issues: unknown[] } & Record<string, unknown> } | null {
  const record = resultRecord(result);
  if (typeof record?.project_id !== "string") return null;
  const proposal = resultRecord(record.proposal);
  const issues = proposal?.issues;
  if (!proposal || !Array.isArray(issues) || issues.length === 0) return null;
  return { projectId: record.project_id, proposal: proposal as { issues: unknown[] } & Record<string, unknown> };
}
