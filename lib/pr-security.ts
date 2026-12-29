/**
 * The security scan of a pull request (MIN-1329), as both sides read it: the
 * kinds of flaw it looks for, the states of its row and the shape the API
 * returns. The scan flags; it never certifies, so no state says a pull
 * request is safe.
 */

/** The kinds of flaw the scan asks about, one question each. */
export const PR_SECURITY_KINDS = [
  "injection",
  "authentication",
  "access_control",
  "weak_check",
  "path_or_address",
  "redirect",
  "secret_exposure",
  "cryptography",
  "client_fields",
  "origin",
  "race_condition",
] as const;
export type PrSecurityKind = (typeof PR_SECURITY_KINDS)[number];

export function isPrSecurityKind(value: unknown): value is PrSecurityKind {
  return typeof value === "string" && (PR_SECURITY_KINDS as readonly string[]).includes(value);
}

/**
 * What the row says:
 * - `running`: the scan of the current commit has started;
 * - `flagged`: at least one finding is left to check;
 * - `clear`: nothing was flagged, or every finding was dismissed;
 * - `draft`: drafts are scanned once they are ready;
 * - `no_code`: the pull request changes no code file;
 * - `not_scanned`: the current commit was never scanned;
 * - `hidden`: everyone whose AI could run it hid the project;
 * - `no_ai`: nobody who could run it has AI available;
 * - `limited`: the daily limit is reached;
 * - `failed`: the scan stopped before the end.
 */
export type PrSecurityStatus =
  | "running"
  | "flagged"
  | "clear"
  | "draft"
  | "no_code"
  | "not_scanned"
  | "hidden"
  | "no_ai"
  | "limited"
  | "failed";

/** One flagged file, with every kind it was flagged for. */
export interface PrSecurityFinding {
  path: string;
  kinds: PrSecurityKind[];
  /** One or two sentences by a small language model; null when it gave none. */
  explanation: string | null;
  /** The language model could not find the problem either: worded with more care. */
  uncertain: boolean;
  dismissed: boolean;
}

export interface PrSecurity {
  /** False when no project of the viewer runs the scan: the row is hidden. */
  enabled: boolean;
  status: PrSecurityStatus;
  headSha: string | null;
  findings: PrSecurityFinding[];
  /** Code files that were read, and the ones that were not (too large, over the limit). */
  scannedFiles: number;
  missedFiles: number;
  /** The viewer may start a scan now: write access, an open pull request, nothing running. */
  canScan: boolean;
  /** The viewer may dismiss a finding. */
  canDismiss: boolean;
}

/** Findings still to check. */
export function openSecurityFindings(security: PrSecurity | null | undefined): PrSecurityFinding[] {
  return security?.status === "flagged" ? security.findings.filter((finding) => !finding.dismissed) : [];
}

/** The kinds as the prompts name them: English across UI locales, like the prompts. */
const KIND_NAMES: Record<PrSecurityKind, string> = {
  injection: "injection (SQL, command, HTML or template)",
  authentication: "missing or broken authentication",
  access_control: "missing access control on a record",
  weak_check: "security check weakened or removed",
  path_or_address: "file path or network address taken from outside",
  redirect: "open redirect",
  secret_exposure: "secret or private data exposed",
  cryptography: "weak cryptography or predictable random value",
  client_fields: "fields written straight from the client",
  origin: "origin of a request or message not checked",
  race_condition: "race condition on a check or a limit",
};

export function securityKindNames(kinds: readonly PrSecurityKind[]): string {
  return kinds.map((kind) => KIND_NAMES[kind]).join("; ");
}

/** What an agent reads before it trusts a finding: every prompt that carries one says it. */
export const PR_SECURITY_CAVEAT =
  "These findings come from a small, fast and cheap AI model that only read the diff. It is often wrong: " +
  "it reports problems that do not exist, misses real ones, and can point at the wrong file. " +
  "Do not trust it. Confirm each finding in the code first, following the data from where it enters to where it is used. " +
  "When one is a false positive, change nothing for it and say why.";
