import type { BuildKind } from "@/components/agent/build-actions";

/**
 * What the Agent button of a pull request offers (MIN-1206), the most pressing
 * first: its keys run that one. The fix shows while something blocks the pull
 * request, and the security findings while one is left to check (MIN-1329).
 */
export function pullRequestBuildKinds({ failing, flagged }: { failing: boolean; flagged: boolean }): readonly BuildKind[] {
  return [
    ...(failing ? ["fix" as const] : []),
    ...(flagged ? ["security" as const] : []),
    "review",
    "custom",
  ];
}
