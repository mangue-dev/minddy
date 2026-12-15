/**
 * A stand-in for `lib/use-ai-availability` where the account has AI
 * (MIN-851). Suites that render AI controls without the app's providers
 * (runtime config, auth, the AI keys query) use it to test the behaviour
 * with AI, which MIN-851 leaves unchanged:
 *
 *   vi.mock("@/lib/use-ai-availability", async () =>
 *     (await import("@/test/ai-available-mock")).aiAvailableModule);
 */
export const aiAvailableModule = {
  useAiAvailability: () => ({
    source: "own_key" as const,
    loading: false,
    serves: () => true,
    runs: () => true,
  }),
  useAiRoleAvailable: () => true,
  useAnyAiAvailable: () => true,
  useNumoAvailable: () => true,
  useDictationAvailable: () => true,
};
