import type { FeatureTutorialId } from "@/lib/feature-tutorials";

/**
 * Which tutorial is open (MIN-1034).
 *
 * Several anchors can be on screen at once: the issue panel carries the plan
 * tab and the git menu. Each mounted anchor is a candidate; this store opens
 * one at a time and leaves a short pause after it closes, so two tutorials
 * never swap under the pointer.
 *
 * A module store rather than a provider: anchors live in dialogs, panels and
 * settings pages that share no parent below the app providers.
 */

/**
 * The pause after a tutorial closes, before an unrelated one may open. Short:
 * it only keeps two popovers from swapping under the pointer. A longer one
 * hid the tutorials of the next screen from someone moving at a normal pace
 * (create an issue, open it).
 */
export const TUTORIAL_COOLDOWN_MS = 4_000;

/** One mounted anchor. Two anchors of the same tutorial are two candidates. */
export interface TutorialCandidate {
  id: FeatureTutorialId;
  /**
   * The tutorial this one continues, on the same screen: it opens as soon as
   * the person closes that one, without the pause between unrelated tutorials.
   */
  after?: FeatureTutorialId;
}

let candidates: TutorialCandidate[] = [];
let active: TutorialCandidate | null = null;
let quietUntil = 0;
/** The tutorial the person closed last: its follow-up skips the pause. */
let lastClosed: FeatureTutorialId | null = null;
let wake: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function elect() {
  if (active) return;
  const wait = quietUntil - Date.now();
  if (wait > 0) {
    const followUp = candidates.find((candidate) => candidate.after && candidate.after === lastClosed);
    if (followUp) {
      active = followUp;
      emit();
      return;
    }
    // Candidates still waiting are served once the pause is over.
    if (!wake && candidates.length > 0) {
      wake = setTimeout(() => {
        wake = null;
        elect();
      }, wait);
    }
    return;
  }
  const next = candidates[0];
  if (!next) return;
  active = next;
  emit();
}

/** Offers an anchor; the returned function withdraws it. */
export function offerTutorial(candidate: TutorialCandidate): () => void {
  candidates.push(candidate);
  elect();
  return () => {
    candidates = candidates.filter((other) => other !== candidate);
    if (active === candidate) {
      // The anchor left the screen before the person answered: the tutorial
      // was not closed by them, so the next one need not wait.
      active = null;
      emit();
      elect();
    }
  };
}

/** Closes the open tutorial after the person answered it, and starts the pause. */
export function closeTutorial(candidate: TutorialCandidate): void {
  if (active !== candidate) return;
  active = null;
  quietUntil = Date.now() + TUTORIAL_COOLDOWN_MS;
  lastClosed = candidate.id;
  // Every anchor of a closed tutorial stops competing.
  candidates = candidates.filter((other) => other.id !== candidate.id);
  emit();
  elect();
}

export function subscribeTutorials(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function activeTutorial(): TutorialCandidate | null {
  return active;
}

export function resetTutorialQueueForTests(): void {
  candidates = [];
  active = null;
  quietUntil = 0;
  lastClosed = null;
  if (wake) clearTimeout(wake);
  wake = null;
  listeners.clear();
}
