import { stripModelSuffix } from "@/lib/ai-model-config";

/**
 * What a similarity means for each embedding model (MIN-1366).
 *
 * Cosine scores are not comparable between models: the pair one model rates
 * 0.45 another rates 0.36. Every floor that decides "close enough" therefore
 * belongs to the model that produced the vectors, never to the feature alone.
 */

/** `provider:model:dimensions`. Two versions are never compared, even at equal dimensions. */
export function indexVersion(provider: string, model: string, dimensions: number): string {
  return `${provider}:${stripModelSuffix(model)}:${dimensions}`;
}

export interface SimilarityFloors {
  /** A typed query against issues (`issue-semantic-search.ts`). Permissive: the lexical results stay beside it. */
  search: number;
  /**
   * An issue against another, for relations and Smart Assign. Issues of one
   * project share their vocabulary, so a low floor feeds the decision with
   * mere neighbours of the same area (MIN-775).
   */
  relation: number;
  /** A feedback post against another, before the duplicate decision. */
  feedbackDuplicate: number;
  /** The title a visitor is typing against public posts ("already exists"). */
  feedbackSuggestion: number;
}

/** Calibrated on `text-embedding-3-small`; also what an unlisted model gets. */
const DEFAULT_FLOORS: SimilarityFloors = {
  search: 0.3,
  relation: 0.45,
  feedbackDuplicate: 0.5,
  feedbackSuggestion: 0.4,
};

/**
 * Models with their own calibration, by id without provider prefix. On the same
 * texts, each floor keeps at least as many right pairs as the default one and
 * lets through about as few unrelated ones, at the dimensions the feature
 * uses: the model's native size for issues, 1536 for feedback.
 */
const FLOORS_BY_MODEL: Record<string, SimilarityFloors> = {
  "pplx-embed-v1-4b": { search: 0.2, relation: 0.36, feedbackDuplicate: 0.38, feedbackSuggestion: 0.28 },
};

/** The floors that read scores between vectors of `version` (an `indexVersion`). */
export function similarityFloors(version: string): SimilarityFloors {
  const model = version.split(":").slice(1, -1).join(":");
  return FLOORS_BY_MODEL[model.split("/").pop() ?? ""] ?? DEFAULT_FLOORS;
}
