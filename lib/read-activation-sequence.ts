import { createUuid } from "@/lib/create-uuid";

let sequence = 0;

/** Persisted reads from an earlier page load cannot authorize this session. */
export const readActivationSession = createUuid();

/** Order read starts and view activations independently of wall-clock changes. */
export function nextReadActivationSequence(): number {
  return ++sequence;
}
