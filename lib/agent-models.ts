/**
 * Curated display labels for a handful of well-known models (MIN-46). The
 * model pickers search the whole OpenRouter index and format other names with
 * `formatModelName`; this list only supplies nicer labels for these ids
 * (see `lib/model-display.ts`). Client and server safe.
 */
export interface AgentModelOption {
  /** OpenRouter id in `provider/model` form. */
  id: string;
  /** Label displayed in the picker. */
  label: string;
}

export const AGENT_ALLOWED_MODELS: AgentModelOption[] = [
  { id: "deepseek/deepseek-v4-flash", label: "DeepSeek V4 Flash" },
  { id: "anthropic/claude-sonnet-5", label: "Claude Sonnet 5" },
  { id: "anthropic/claude-opus-4.8", label: "Claude Opus 4.8" },
];
