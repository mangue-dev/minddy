import "server-only";

/**
 * The durable Numo turn service, split by reason to change (MIN-1119). This
 * module only re-exports the public names, so callers import from one place.
 *
 * - `turn-types`: the turn row, intent and checkpoint types, and shared errors.
 * - `turn-admission`: `admitNumoTurn`, the one path that admits a request as a turn.
 * - `turn-store`: reads and writes of the turn row and the final message.
 * - `turn-journal`: the durable emitter that journals replay-safe activity.
 * - `turn-input`: the system prompt and history a turn runs on.
 * - `turn-tool-ledger`: the replay-safe record of each tool call.
 * - `turn-budget`: the usage budget gate before each generation.
 * - `turn-stop`: stop requests and the in-process stop registry.
 * - `turn-execution`: claiming and running a turn, and what follows it.
 * - `turn-queue`: the background drain, retries and stuck-turn report.
 *
 * Content protection for everything these modules store or read lives in
 * `conversation-content`.
 */
export {
  ConversationBusyError,
  admitNumoTurn,
  baseTurnIntent,
  beginNumoTurn,
  isConversationBusyError,
  storedConversationTitle,
} from "./turn-admission";
export { createDurableNumoEmitter } from "./turn-journal";
export {
  NUMO_TURN_ATTEMPTS_SPENT_MESSAGE,
  NUMO_TURN_MAX_ATTEMPTS,
  executeNumoTurn,
  numoUsageSeq,
} from "./turn-execution";
export {
  NUMO_TURN_STUCK_AFTER_MS,
  drainNumoTurns,
  retryNumoTurn,
  runHandedOffNumoTurn,
} from "./turn-queue";
export { requestNumoRequestStop, requestNumoTurnStop } from "./turn-stop";
export { hydrateNumoTurn } from "./turn-store";
export type {
  BeginNumoTurnInput,
  ExecuteNumoTurnResult,
  NumoTurn,
  NumoTurnCheckpoint,
  NumoTurnIntent,
} from "./turn-types";
