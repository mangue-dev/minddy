# Numo reasoning levels, provider by provider

> **Date**: 2026-07-29, reviewed on 2026-10-05, 2026-10-16, 2026-10-28, 2026-11-01 and 2026-11-15 · **Tickets**: MIN-122, MIN-721, MIN-826, MIN-1001
>
> What the user chooses, what really goes on the wire, and what happens
> when the model in front does not accept it.

These levels were introduced for Numo's code worker. MIN-721 removed that
worker: the levels now apply to Numo conversations (the composer selector and
the instance default) and to the AI features that share `lib/ai-chat.ts`.
The code worker's run and preference tables were dropped with it.

## What changed on 2026-08-11: the levels are those of the MODELS

The original four tiers (`off` / `low` / `medium` / `high`) were the
same for all models. They are no longer, because the models do not
are not: OpenRouter publishes the accepted levels **model by model** in
`/models` (object `reasoning`, field `supported_efforts`) — 128 models out of 406 in
declare one, and two of them are rarely the same:

| Model | What he accepts |
| --- | --- |
| `openai/gpt-5.1` | `low` · `medium` · `high` · `none` |
| `openai/gpt-5.1-codex-max` | `low` · `medium` · `high` · **`xhigh`**, and `mandatory` (no “no reasoning”) |
| `google/gemini-3.6-flash` | **`minimal`** · `low` · `medium` · `high`, `mandatory` |
| `anthropic/claude-*` | he reasons, but publishes **no** enumeration |

Direct BYOK providers have no index either. Their levels come from the
documented per-model rules in `nativeModelReasoning` (`lib/ai-chat.ts`), the
same rules the translator applies, so the picker never offers a level the
request would drop (MIN-826). A model with `reasoning: null` has no level at
all and the Numo slider stays on "Off": a non-reasoning OpenRouter model, an
OpenAI chat model (`gpt-4o`), a non-thinking Gemini, and every model of an
endpoint without a reasoning field (OpenCode gateways, generic).

The internal vocabulary therefore expands to that of OpenRouter — `off`, `minimal`,
`low`, `medium`, `high`, `xhigh`, `max` — except for one word: their `none` is our
`off`, which says a little more (do not send **any** fields).

Three consequences, all in [lib/agent-reasoning.ts](../lib/agent-reasoning.ts):

- **the selector lists what the chosen model accepts** (`reasoningLevelsFor`),
  and falls back on the four histories when the model publishes nothing — a
  Direct BYOK, a non-index model. A level that we do not know how to name is thrown
  by reading the index rather than guessing;
- **a level that no longer holds is lowered** (`nearestReasoningLevel`): first
  downward, never above what was requested — unless the model has
  nothing cheaper;
- **`xhigh` and `max` only go to OpenRouter.** This is its vocabulary, and it
  the flap itself on what the model accepts. The compat diapers do not
  only know that of the OpenAI API: we therefore fold BEFORE sending, because
  that a refused field returns to 400 and kills the round.

The `CHECK` constraint of the two columns concerned has been extended accordingly
(`supabase/migrations/20261212090000_agent_reasoning_levels_widen.sql`): this is a
pure enlargement, no existing lines to rewrite.

## The principle in one sentence

**A single internal vocabulary: `effort`.** Levels are expressed in
`AiChatRequest.reasoning`, then translated at the last moment: `reasoning` at
OpenRouter, `reasoning_effort` at OpenAI/Gemini and `thinking` model-aware at
Anthropic. The contract and the translation live in
[lib/ai-chat.ts](../lib/ai-chat.ts); [lib/agent-reasoning.ts](../lib/agent-reasoning.ts)
no longer carries a decision specific to a surface.

## The table

| Provider | Endpoint | Levels (picker = wire) | At `off` |
| --- | --- | --- | --- |
| **OpenRouter** (quota minddy + BYOK) | `openrouter.ai/api/v1/chat/completions` | `reasoning: { effort, exclude: false }`, levels published per model | `reasoning: { enabled: false }` |
| **OpenAI** (BYOK) | `api.openai.com/v1/chat/completions` | `reasoning_effort` on reasoning models only (o-series, GPT-5): `low`/`medium`/`high`, plus `minimal` on GPT-5 | `"none"` on GPT-5.1+; GPT-5 and o-series always reason |
| **Anthropic** (BYOK) | native `api.anthropic.com/v1/messages` | adaptive families: `thinking: { type: "adaptive", display: "summarized" }` + `output_config: { effort }` (`low`…`max`, no `xhigh` on 4.6); 4.5: `budget_tokens` | `thinking: { type: "disabled" }`; Opus/Sonnet 5.5, Fable, Mythos: effort `low` |
| **Google / Gemini** (BYOK) | `…/v1beta/openai/chat/completions` | `reasoning_effort`: 2.5 Flash / Pro and Gemini 3 `low`/`medium`/`high`, Gemini 3 Pro `low`/`high` | `"none"` on 2.5 Flash; 2.5 Pro and Gemini 3 always reason |
| **OpenCode, generic, local** | gateway or base URL entered | *(none)*: no level offered | nothing |

**`off` means off** where the model allows it (MIN-826). It used to send no
field, which ran most models at their default effort: on OpenRouter a
DeepSeek V4.1 Flash call still produced 38 reasoning tokens at "off", and
OpenAI GPT-5.x and Gemini 2.5 Flash default to `medium`. The Numo slider
keeps "Off" as its first stop; on a model that must reason,
`resolveNumoTurnConfiguration` runs its lowest level instead. When a catalog
did not say a model must reason, the provider's 400 ("Reasoning is
mandatory…", "cannot be turned off") is replayed once without the field by
`repairRejectedAiChatBody`.

Claude Opus 5.5, Sonnet 5.5, Fable 5.1, and Mythos 5.1 reject forced tool use
on every request. The shared chat adapter downgrades forced `tool_choice` to
`auto` on those families; non-forced choices remain unchanged. A forced tool
call also drops a manual thinking budget ("Thinking may not be enabled when
tool_choice forces tool use"). See the
[Anthropic thinking reference](https://platform.claude.com/docs/en/build-with-claude/thinking).

OpenAI GPT-5.6 / GPT-6 Sol-Luna exception: as soon as Chat Completions
contains function tools, the adapter sends `reasoning_effort: "none"`,
regardless of the level chosen. OpenAI rejects this combination with active
effort for GPT-5.6 and documents Chat Completions function calling for GPT-6
Sol and GPT-6 Luna only with `none`
(see [Using GPT-6](https://developers.openai.com/api/docs/guides/latest-model)).
GPT-6 Astra, GPT-6.1 Sol and GPT-6.1 Terra require Responses for tool calling
and reject `none`; the adapter leaves them untouched and their tool requests
fail upstream.

### Smart Fill structured output

Smart Fill has a 2048-token output budget and a 20-second LLM deadline.
Its forced tool call opts into `preferNonReasoning`: the cached OpenRouter
metadata must report a reasoning object with `mandatory: false` before the
request explicitly sends `reasoning: { enabled: false }`. This differs from
`effort: "off"`, which still omits reasoning fields and keeps model defaults.
The shared chat contract exposes this explicit setting as
`AiChatRequest.reasoning.enabled: false` for OpenRouter only.

Metadata is checked against the resolved runtime model, including an account's
BYOK override and routing suffix. Available metadata, including stale entries,
is read synchronously; the existing catalog loader refreshes in the background
without delaying generation. The catalog is cached per function instance, so
the decision runner starts loading it while the decision model answers, and an empty cache
waits at most `COLD_CATALOG_WAIT_MS` (1.5 seconds) inside the 20-second
deadline before the request is sent. A catalog still missing after that wait,
or mandatory/unknown reasoning, retains the existing low-effort request for
that call and logs `reasoning_metadata_unavailable`. A failed refresh leaves cached metadata usable. Direct BYOK
providers keep their provider-specific effort translation.

Since MIN-1001 this policy is the default of `forcedToolCall`: a caller that
names no `reasoning` gets `preferNonReasoning` with a `low` fallback, so Smart
Assign, Feedback Review, conversation titles, dictation cleanup, CSV mapping
and the page import plan no longer run at the model's family default. A call
that needs judgment names its level (`brief-to-issues.ts`,
`pr-state-actions.ts` and `ai-instruction-proposals.ts` ask for `low`).

The forced tool helper reports `request_timeout` when its deadline interrupts
the request or response body. Invalid response JSON remains
`response_json_invalid`; missing expected tools report `output_truncated` for
a `length` finish reason or `expected_tool_missing` otherwise. These are fixed
codes without response content or exception messages. A deadline never
triggers a retry, and an unsuccessful fill still permits issue creation.
See the [MIN-674 incident review](audits/min-674-smart-fill.md).

When that LLM fallback fails after a low-confidence decision-model answer,
Smart Fill keeps the answers whose own confidence meets `jev_confidence_floor` and
fills only those fields. The runner offers this through the opt-in
`keepConfidentModelAnswers` input; issue assignment and Feedback Review still
receive `null`. The runner logs `llm_failed` with the fallback reason, run ID
and kept field names, and Smart Fill logs its outcome (`no_decision`,
`model_partial` or an empty patch) and gate skips (`platform_disabled`,
`budget_exhausted`, `context_unavailable`). These lines contain no issue
text, answers or exception messages. See the
[MIN-687 incident review](audits/min-687-smart-fill.md).

**The default is `medium`** (“Standard” in the UI): Numo thinks a little
before acting. `off` was the default on the day of delivery of
MIN-122, to not change anything in the existing behavior while observing the
field on the real; this was not the best setting for the user.
The default lives in one place, `DEFAULT_REASONING_LEVEL`
([lib/agent-reasoning.ts](../lib/agent-reasoning.ts)), which the Numo
conversation configuration
([lib/server/assistant/conversation-config.ts](../lib/server/assistant/conversation-config.ts))
and the instance model settings read.

### Why the credits remain silent

Its base URL is an unknown server (vLLM, LM Studio, an in-house proxy, etc.). The
*documented* compat layers ignore unknown fields; a strict waiter, he,
answers **400**, and an unrecoverable 400 kills the turn. Sending a field to an
endpoint about which we know nothing bets the user's turn on an
assumption. We don't do it.

## Anthropic and Gemini particularities

Anthropic is the one provider not reached through an OpenAI-compatible layer.
Its compatibility endpoint cannot carry Claude's reasoning, as checked against
the API with a BYOK key on 2026-10-27: `thinking: { type: "adaptive" }`
returns 400 "Adaptive thinking is not available via the OpenAI compatibility
endpoint" on every model (every Numo turn on Claude 4.7+ and Claude 5 failed),
and `reasoning_effort` / `output_config.effort` are accepted and ignored.

`fetchAiChat` therefore converts the chat body to the native Messages API and
converts the reply back (`lib/server/anthropic-messages.ts`): system messages
are hoisted, tool calls become `tool_use` / `tool_result` blocks, images and
PDFs become `image` / `document` blocks, `response_format` with a JSON schema
becomes `output_config.format`, and the event stream becomes chat chunks.
Thinking summaries stream as `delta.reasoning`, the field the Numo reasoning
feed already reads. Callers see no difference. The native API accepts tool
history without the earlier thinking blocks, which the chat history does not
keep. Every request also sets top-level `cache_control` (automatic prompt
caching of the system prompt and tools Numo resends each round), and a system
text part that carries `cache_control` keeps it as its own block (see
[Prompt caching and cost](#prompt-caching-and-cost)). Numo now
sends images and PDFs to Claude, which every current model reads.

Thinking takes its share of `max_tokens`: when adaptive thinking runs, the
ceiling is lifted to at least 16,000 tokens (only generated tokens are billed).
`temperature` is dropped on Claude 4.7 and later, which reject it.

Gemini 3 returns a `thought_signature` in each tool call's `extra_content`
and expects it back on the next round. The loop keeps `extra_content` on the
stored tool calls; the translator strips it for every other provider.
Gemini thought summaries need `extra_body.google.thinking_config`, which is
not sent yet, so Gemini's reasoning feed stays empty, as OpenAI's does
(Chat Completions returns no reasoning text).

The loop reads `delta.reasoning` (OpenRouter, the Anthropic transport) and
`delta.reasoning_content` (DeepSeek-style upstreams behind OpenCode or vLLM).

## What each level means in concrete terms

`effort` is a relative cursor, not a token budget: it is the provider who
decides how many reflection tokens it grants, and this varies from model to model
the other. What minddy guarantees is monotony — `low` < `medium` < `high` —
and the fact that `off` doesn't ask for anything.

| Level | What it changes | What it costs |
| --- | --- | --- |
| `off` | The model responds directly. | Nothing more. |
| `low` | A short thought before acting. | +1024 cap tokens. |
| `medium` | The model takes the time to prepare her work. | +2048. |
| `high` | The longest thinking, for difficult tasks. | +4096. |

The “cost” column is the increase in the internal ceiling `maxOutputTokens`
(`reasoningMaxTokens`): **reflection tokens are counted towards the cap
output and its alias provider** by the compat layers. Without this increase, at `high`, the reflection would eat
most of the 8192 in the OpenRouter/Anthropic profile and would truncate the response **and
the tool-calls** of the round.

## `high` and the minddy quota

**The four levels are open to all**, minddy quota included. The subscription is
paid: it must be usable in its entirety.

A “`high` limit reserved for BYOK” existed for a while, then was removed — it does not
protected from nothing. Reflection tokens are billed from the monthly plan usage budget
(`plan.includedUsageUsd`), but this budget is **already** a hard limit: Numo
refuses a turn when it is exhausted, and the spend guard protects the
OpenRouter key. A `high` therefore consumes the budget faster —
which is the business of the one who paid for it - without ever being able to exceed it.
Restricting the level in addition was a rule to be explained in exchange for nothing.

**Nothing to correct on the counting side** — observed on real OpenRouter calls
(2026-07-29, `anthropic/claude-sonnet-4.5`):

```
prompt_tokens: 52 · completion_tokens: 170 · total_tokens: 222   (52 + 170 = 222)
completion_tokens_details.reasoning_tokens: 103
cost: 0.002706
```

`reasoning_tokens` is a **detail of** `completion_tokens`, not a counter to
side: the reflection tokens are therefore already in `completion_tokens` **and** in
`usage.cost`. `parseOpenRouterUsage` ([lib/server/ai-usage.ts](../lib/server/ai-usage.ts))
has nothing to change — neither for the quota (counted in USD), nor for the display of
tokens.

The additional cost is real and can be seen: on the same short prompt, `off` cost
$0.000165 and `low` $0.002592. It is not limited by a level ceiling (the
four are open to all, minddy quota included) but by the usage budget
itself.

## When the model is not capable

Two behaviors remain possible, and they are distinguished **only at execution**:

1. **The field is ignored.** The turn takes place normally, without reflection. Nothing
   indicates it — otherwise the thread will not display any “Reasoning” lines.
2. **The field is rejected (400).** Known case: OpenAI + a non-reasoning model
   (`gpt-4o`, `gpt-4o-mini`). A 400 cannot be taken back: without guardrails, it
   would cause the turn to fail.

The main safeguard is now static: the credits remain silent, and the
known providers all go through the model-aware translator. A field rejection of
reasoning is not restarted silently, because this would make one believe that the
chosen level has been applied. Only the output ceiling alias can be retried,
once, after a 400 which explicitly names this alias as unsupported.

**If an endpoint silently ignores the field** (level chosen, no effect
observable), the correct answer is to **remove its capacity from the register** rather than
to lie in the UI.

## What the user sees

The reasoning **is not streamed** as answer text: that drowned the progress of
the work under pages of monologue. Numo shows it in a compact, collapsible
reasoning block (`components/agent/reasoning-block.tsx`) that anyone can unfold
to read the trace.

The level is resolved when the turn is admitted and passed with it
(`reasoningLevel` in
[lib/server/assistant/conversation-config.ts](../lib/server/assistant/conversation-config.ts)),
like the model: an explicit conversation choice wins, otherwise the instance
default applies, and a level the model no longer accepts is lowered with
`nearestReasoningLevel`.

## The compaction reasoning

The **compaction** call (the summary of the history's older middle) never
takes the conversation's reasoning level: it is a mechanical summary, and
reflection would only be cost. It sends `reasoning: { enabled: false }`; a
model that must reason refuses with a 400 and `fetchAiChat` replays the
request at `low` effort. Its default could be its highest level, which spent
the whole output ceiling on some models and left no summary (MIN-1385). The
ceiling is 8,192 tokens for the same reason. After a failed summary the turn
goes on uncompacted, and the next attempt waits for 2 model calls, then 4, 8
and at most 16, instead of sending the same transcript before every call.

## Prompt caching and cost

Every text task runs the model of the `assistant_model` role (MIN-954), which
an instance may point at a large model. The cost rules below therefore hold
whatever the model (MIN-1001):

- **Numo's prompt is ordered for caching.** A provider reuses a prompt prefix
  only while it is byte-identical. `buildSystemPrompt` puts the static rules
  first and the project's structure (members, objectives, categories, wiki
  map) after them; what changes from turn to turn follows in a second part
  (`buildProjectSnapshotBlock` for status counts and recent issues, then
  access, project AI instructions, admin, memory, journal, routine blocks) and
  the minute-precision clock closes it (`lib/server/numo/turns.ts`).
  Providers with automatic prefix caching (OpenAI, DeepSeek, Gemini) reuse the
  stable part from the order alone.
- **Explicit breakpoints where the provider needs them.** On the native
  Anthropic transport and on OpenRouter models whose catalog entry reports
  prompt caching, the stable part carries `cache_control`, so the next turn
  reads it from cache even though its clock differs. On OpenRouter, each round
  also marks the latest user message (`withHistoryCacheBreakpoint` in
  `lib/server/assistant/loop.ts`), so every tool round after the first reads
  the history from cache. That makes two of the four breakpoints Anthropic
  accepts. The native transport needs no second one: its top-level
  `cache_control` caches up to the last block.
- **Tool definitions are most of the prefix.** The 114 conversation tools
  weigh about five times the system prompt. Text repeated on every tool
  points to the prompt instead of restating it: `PROJECT_ID_DESCRIPTION` in
  `lib/server/assistant/tools.ts` and `MENTIONS_IN_MARKDOWN` in
  `lib/server/assistant/tools/schemas.ts` refer to the
  "Action targets" and Mentions rules, the `plan` field to the Plans section.
  Zod-generated schemas go through `withoutUuidPatterns`
  (`lib/server/json-schema-compact.ts`): `format: "uuid"` stays, its regex
  goes, and the server still validates every argument with Zod. A tool whose
  description also serves MCP clients (`create_routine`) keeps its full text,
  and the prompt rule drops what it repeats.
- **Rarely used tools load on demand.** Over 60 days of production, 1,037
  tool calls used 56 of the 114 tools and the top 20 made 88 % of them. A
  turn keeps every filter of `offeredTools` (`lib/server/numo/turns.ts`) for
  its pool, then sends only `CORE_TOOL_NAMES` and the tools this conversation
  already loaded or called (`lib/server/assistant/tool-loading.ts`), about a
  third of the tool text. The rest stays behind `search_tools`, which the
  loop answers itself (`processChat` in `lib/server/assistant/loop.ts`): it
  matches names, a family or keywords among the deferred tools only, adds
  them at the end of the list from the next round on, and returns the family
  rules the prompt left out (`toolRulesFor`). A "More tools" catalog in the
  stable prompt lists each family in one line. A direct call to a deferred
  tool loads it too; a call to a tool outside the pool is refused. The tool
  row of `search_tools` stores `metadata.loaded` (encrypted with the row,
  restored by hydration), which the next turn reads back (`loadedToolNames`).
  Tools come first in a provider's cached prefix, so a load rewrites the cache
  once, on the round that follows it. The catalog lists the whole deferrable
  pool and never changes in a conversation, so the next turn reads the cache
  again (checked live on preview, 2026-11-15: about 34K prompt tokens per
  call on Claude Haiku 5.5, against at least 61K in production before).
- **One-shot calls ask for the cheapest reasoning.** `forcedToolCall` defaults
  to no optional reasoning (see [Smart Fill structured output](#smart-fill-structured-output));
  the feedback voice pass and the compaction summary send
  `reasoning: { enabled: false }`, replayed at `low` effort by
  `fetchAiChat` on a model that must reason; web search sends `minimal` on
  OpenRouter, as the FAQ box does, because its request has no such replay.
  Its native search on a personal key sends `enabled: false` to Claude
  (translated to `low` effort on a model that must think) and `low` to
  OpenAI, whose web search tool refuses `minimal`.
- **Output ceilings fit the answer, reasoning included.** Only generated
  tokens are billed, so a ceiling never costs on a short reply, but a cut
  reply is paid and thrown away: every decision answered by the language model
  allows 4,096 tokens (`DECISION_MAX_TOKENS`), as does a `forcedToolCall` that
  sets no ceiling; only the Auto router's one-word answer keeps 256. A Numo round starts at
  4,096 plus the level's headroom; when a reply is cut off or its tool call arguments are not valid JSON, the
  correction doubles that base (8,192, then 16,384, kept for the rest of the
  job and stored in the turn checkpoint) and tells the model to split long
  content across several calls, rather than resending the same request.
- **Smart Fill skips the decision model.** It asks one yes/no per category,
  and its confidence is the weakest verdict, so on production over the 60
  days to 2026-11-15 about 87 % of its decisions fell under the floor and paid
  the LLM after waiting for the decision model, while the shadow samples of
  the confident rest agreed with the LLM in a quarter of cases at best.
  `DEFAULT_LLM_FIRST_USE_CASES` in `lib/server/decisions/runner.ts` lists it
  while `jev_llm_first` is unset; setting that key (even to `none`) replaces
  the list. Relation decisions stay on the decision model: about half pass
  the floor, and the decision model costs less than half of the LLM there.
  Read the ledger by joining `jev_decision` rows to the LLM row of the same
  `run_id`: a run with both paid both engines.
- **Every paid call is in the ledger.** `forcedToolCall`, `requestEmbeddings`,
  `embedTexts` and `generateShortTitle` take a required ledger record, so an
  unrecorded call does not compile; `lib/server/ai-usage-coverage.test.ts`
  checks that every other module calling a provider writes `ai_usage` or
  hands what it spent to its caller. Each row carries the provider's
  `cached_tokens` and `cache_write_tokens` with its cost. The merge commit
  message (`pr-state-actions.ts`) ran on the shared anonymous key and was
  billed to no one: it now bills the member who merges, under the
  `merge_message` feature, after their budget check. Calls on a member's own
  key stay out of the ledger by design (`keyMode: "byok"`).
- **No call for an answer already known.** Relation verdicts on pairs no
  vector covers are filed under a version derived from the text's
  fingerprint (`fingerprintVersion` in `lib/server/issue-relation-inference.ts`),
  so the next save reuses them until the text changes. The landing demo keeps
  the ticket of each example sentence per locale, day and model in memory
  (`lib/server/demo-dictation.ts`). The Smart Fill schema lists only the
  categories and objectives the prompt names (`MAX_CONTEXT_ITEMS`).

```bash
npx vitest run lib/server/assistant/prompt-cache.test.ts lib/server/feedback/forced-tool-call.test.ts
```

## Check

```bash
npx vitest run lib/agent-reasoning.test.ts lib/ai-chat.test.ts lib/server/anthropic-messages.test.ts
```

### What was verified on real (2026-07-29)

Direct probe on `openrouter.ai/api/v1/chat/completions` with the platform key,
by replaying the body that `streamCompletionOnce` constructs:

| Level | `reasoning_tokens` | Received reasoning deltas | Cost |
| --- | --- | --- | --- |
| `off` | 0 | none | $0.000165 |
| `low` | 81 | 304 characters, 1.3 sec | $0.002592 |
| `high` | 83 | 311 characters, 1.7 sec | $0.002727 |

Three things confirmed at once: the field is **transmitted**, it is
**respected**, and the trace returns fine in `delta.reasoning`, so the loop
timer has something to measure. `off` produced no reflection tokens on that
model only because it does not reason by default; see the `off` rule above.

### What was verified on real (2026-10-28, Anthropic BYOK)

Through `fetchAiChat` and the native transport, with a BYOK key: Claude Opus
5.5 at `low` answered a counting problem with 155 output tokens and a short
thinking summary, at `max` with 520 tokens and a summary five times longer,
and at `off` with no thinking. Opus 4.7, Opus 4.6 (`xhigh` folded to
`high`) and Haiku 4.5 (manual budget) answered with their summaries streamed;
a tool round trip, forced tool calls without streaming, an image, and a 404
passed through in the chat error shape all behaved.

### What remains to be seen by provider

BYOK **OpenAI and Gemini direct** have not been probed (no key on hand):
their rules follow the providers' documentation (developers.openai.com
reasoning guide, ai.google.dev OpenAI compatibility and thinking pages). The
ones to confirm first: a GPT-5.x turn at "off" (`"none"`), a Gemini 3 turn
with two tool rounds (the `thought_signature` echo).
