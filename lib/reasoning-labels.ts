import type { useTranslations } from "next-intl";

import { isReasoningLevel, type ReasoningLevel } from "./agent-reasoning";
import type { MessageKey } from "./i18n-keys";

/** The catalog label of each reasoning level. */
export const REASONING_LABEL_KEYS: Record<ReasoningLevel, MessageKey<"Agent">> = {
  off: "reasoningOff",
  minimal: "reasoningMinimal",
  low: "reasoningLow",
  medium: "reasoningMedium",
  high: "reasoningHigh",
  xhigh: "reasoningXhigh",
  max: "reasoningMax",
};

/** A coding CLI's thinking level in the interface's words when it is a known one, else as the CLI names it. */
export function codeEffortLabel(effort: string, t: ReturnType<typeof useTranslations<"Agent">>): string {
  return isReasoningLevel(effort) ? t(REASONING_LABEL_KEYS[effort]) : effort;
}
