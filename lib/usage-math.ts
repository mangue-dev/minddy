/**
 * Money arithmetic shared by every usage budget check, the managed key caps and
 * the usage charts. A leaf module (no server-only imports): the billing screens
 * run it in the browser too.
 */

/** Ledger amounts are kept to the micro-dollar. */
export function roundUsd(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

/**
 * Whether a budget is spent: usage that reaches the included amount, not only
 * exceeds it. The server pre-flight, the background checks, the Numo turn gate
 * and the admin "blocked" flag all use this single comparison.
 */
export function isBudgetExhausted(usedUsd: number, includedUsd: number): boolean {
  return usedUsd >= includedUsd;
}
