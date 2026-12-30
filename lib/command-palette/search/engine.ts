/**
 * Search engine of the command palette: one relevance score per row, so the
 * best answer comes first whatever its type.
 *
 * Two things make a score:
 * - TEXT, how well the query names the row (0 to 1000). Every typed word must
 *   be found somewhere: title, keywords, context (project, type) or
 *   description. The title counts most, a whole phrase more than scattered
 *   words, the start of a word more than its middle, and a typo least.
 * - PRIORS, what is known besides the text (type, current project, use,
 *   freshness). They multiply the text score by a bounded factor, so they
 *   settle close calls and never lift a weak match above a clear one.
 *
 * An identifier typed in full (`exactKeywords`) comes before everything.
 */

// =============================================================================
// TYPES
// =============================================================================

/** What the engine reads of a row. Rows are treated as immutable. */
export interface SearchableItem {
  id: string;
  title: string;
  description?: string;
  /** Other names of the row: synonyms, identifier, branch… */
  keywords?: string[];
  /**
   * Where the row belongs, such as its project. Narrows a query that also
   * names the row ("acme settings"), and is a weak answer on its own.
   */
  contextKeywords?: string[];
  /** Typed in full, any of these puts the row first. */
  exactKeywords?: string[];
  contextId?: string;
  subContextId?: string;
  /** Last change, in ms: fresher rows win close calls. */
  updatedAt?: number;
  /** Relative adjustment of the row itself, e.g. -0.15 for a closed issue. */
  searchBoost?: number;
}

/** Context for search boosting */
export interface SearchContext {
  currentContextId?: string;
  currentSubContextId?: string;
}

/** Usage statistics for an item */
export interface UsageStats {
  count: number;
  lastUsed: number;
}

export interface SearchOptions<T> {
  context?: SearchContext;
  usageStats?: ReadonlyMap<string, UsageStats>;
  /** Type of the row: its label is searchable context, its boost a prior. */
  categoryOf?: (item: T) => { label: string; boost?: number } | undefined;
  now?: number;
}

// =============================================================================
// CONSTANTS
// =============================================================================

/**
 * Stop words to skip when matching abbreviations.
 * Common liaison words in every supported product language.
 */
const STOP_WORDS = new Set([
  // French
  "de", "du", "des", "le", "la", "les", "un", "une",
  "et", "ou", "dans", "sur", "pour", "par", "avec",
  "au", "aux", "ce", "cette", "ces", "en", "a", "à",
  // English
  "the", "a", "an", "and", "or", "in", "on", "for",
  "by", "with", "to", "of", "at", "from", "as", "is",
  // German
  "der", "die", "das", "den", "dem", "ein", "eine", "einer",
  "und", "oder", "im", "auf", "fur", "von", "mit", "zu", "zum", "zur", "aus",
  // Brazilian Portuguese
  "o", "os", "as", "um", "uma", "e", "ou", "em", "no", "na", "nos", "nas",
  "para", "por", "com", "do", "da", "dos", "das", "ao", "aos",
  // Italian
  "il", "lo", "i", "gli", "un", "uno", "e", "o", "su", "per", "da", "di",
  "del", "della", "dei", "degli", "delle", "al", "allo", "alla", "ai", "agli", "alle",
  "nel", "nello", "nella", "nei", "negli", "nelle", "con",
  // Spanish
  "el", "los", "las", "unos", "unas", "y", "o", "en", "sobre", "para", "por",
  "con", "del", "al", "desde", "como", "es",
]);

/** Text scores, best first. Only their order and rough distance matter. */
const TEXT = {
  TITLE_EXACT: 1000,
  TITLE_START: 880,
  TITLE_PHRASE: 800,
  TITLE_WORD: 760,
  TITLE_WORD_START: 720,
  KEYWORD_EXACT: 650,
  ACRONYM: 620,
  KEYWORD_WORD: 600,
  KEYWORD_START: 540,
  ACRONYM_START: 440,
  TITLE_INSIDE: 320,
  DESCRIPTION: 220,
  CONTEXT_ONLY: 80,
} as const;

/** Added in proportion to the title's words that were typed: shorter titles first. */
const COVERAGE = 30;
/**
 * Kept by a row found through a corrected typo: the best one stays below any
 * row that contains the words as typed, boosts included.
 */
const TYPO_FACTOR = 0.2;
/** Kept by a row that matches every word only with its context, or but for a stop word. */
const CONTEXT_FACTOR = 0.97;
const EXACT_IDENTIFIER = 10_000;

/** Priors, as shares of the text score. */
const PRIOR = {
  CURRENT_CONTEXT: 0.05,
  CURRENT_SUB_CONTEXT: 0.04,
  USAGE: 0.2,
  FRESHNESS: 0.04,
} as const;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const FRESHNESS_HALF_LIFE = 14 * DAY;

// =============================================================================
// TEXT NORMALIZATION
// =============================================================================

const LIGATURES: Record<string, string> = { "ß": "ss", "œ": "oe", "æ": "ae" };

/**
 * Lowercase words separated by single spaces, without accents or punctuation.
 *
 * @example
 * normalizeSearchText("Board: open/CLOSE") // "board open close"
 */
export function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    // Recomposed so the marks of other scripts stay part of their letter.
    .normalize("NFC")
    .toLowerCase()
    .replace(/[ßœæ]/g, (letter) => LIGATURES[letter])
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

function wordsOf(normalized: string): string[] {
  return normalized ? normalized.split(" ") : [];
}

function initialsOf(words: readonly string[]): string {
  return words.map((word) => word[0]).join("");
}

/**
 * Initials of a text without its stop words.
 *
 * @example
 * extractInitialsWithoutStopWords("Envoyer un message") // "em"
 */
export function extractInitialsWithoutStopWords(text: string): string {
  return initialsOf(wordsOf(normalizeSearchText(text)).filter((word) => !STOP_WORDS.has(word)));
}

// =============================================================================
// PREPARED ROWS
// =============================================================================

interface PreparedKeyword {
  text: string;
  words: string[];
}

interface PreparedItem {
  title: string;
  titleWords: string[];
  /** Initials with and without stop words; empty for a long title. */
  acronyms: string[];
  keywords: PreparedKeyword[];
  contextWords: string[];
  description: string;
  exact: { raw: string; compact: string }[];
}

/** Longer titles have initials nobody types, and they match short queries by chance. */
const MAX_ACRONYM_WORDS = 6;

/**
 * Normalizing is the expensive part of a search over thousands of rows, and
 * rows keep their identity between keystrokes: it is done once per row.
 */
const preparedItems = new WeakMap<object, PreparedItem>();

function prepareKeyword(keyword: string): PreparedKeyword {
  const text = normalizeSearchText(keyword);
  return { text, words: wordsOf(text) };
}

function prepareItem(item: SearchableItem): PreparedItem {
  const cached = preparedItems.get(item);
  if (cached) return cached;
  const title = normalizeSearchText(item.title);
  const titleWords = wordsOf(title);
  const contentWords = titleWords.filter((word) => !STOP_WORDS.has(word));
  const prepared: PreparedItem = {
    title,
    titleWords,
    acronyms: titleWords.length > 1 && titleWords.length <= MAX_ACRONYM_WORDS
      ? [...new Set([initialsOf(titleWords), initialsOf(contentWords)])].filter((acronym) => acronym.length > 1)
      : [],
    keywords: (item.keywords ?? []).map(prepareKeyword),
    contextWords: (item.contextKeywords ?? []).flatMap((keyword) => wordsOf(normalizeSearchText(keyword))),
    description: item.description ? normalizeSearchText(item.description) : "",
    exact: (item.exactKeywords ?? []).map((keyword) => ({
      raw: keyword.trim().toLowerCase(),
      compact: compactIdentifier(keyword),
    })),
  };
  preparedItems.set(item, prepared);
  return prepared;
}

/** `MIN-42`, `min 42` and `min42` name the same thing. */
function compactIdentifier(text: string): string {
  return normalizeSearchText(text).replaceAll(" ", "");
}

// =============================================================================
// WORD MATCHING
// =============================================================================

/**
 * Whether a word may be searched INSIDE others: one or two letters are found
 * in nearly every text. Scripts written without spaces have no word starts to
 * rely on, so they always may.
 */
function searchableInside(token: string): boolean {
  return token.length >= 3 || /[^\p{Script=Latin}\p{N}]/u.test(token);
}

/** Typos forgiven for a word of this length: none under 4 letters. */
function allowedTypos(length: number): number {
  if (length < 4) return 0;
  return length < 8 ? 1 : 2;
}

/**
 * Edit distance between a typed word and the start of another, counting two
 * swapped letters as one typo. Stops as soon as it exceeds `max`.
 */
function prefixDistance(token: string, word: string, max: number): number {
  const target = word.slice(0, token.length + max);
  let beforePrevious: number[] = [];
  let previous = Array.from({ length: target.length + 1 }, (_, column) => column);
  for (let row = 1; row <= token.length; row++) {
    const current = [row];
    let rowMin = row;
    for (let column = 1; column <= target.length; column++) {
      const cost = token[row - 1] === target[column - 1] ? 0 : 1;
      let distance = Math.min(previous[column] + 1, current[column - 1] + 1, previous[column - 1] + cost);
      if (row > 1 && column > 1 && token[row - 1] === target[column - 2] && token[row - 2] === target[column - 1]) {
        distance = Math.min(distance, beforePrevious[column - 2] + 1);
      }
      current.push(distance);
      rowMin = Math.min(rowMin, distance);
    }
    if (rowMin > max) return max + 1;
    beforePrevious = previous;
    previous = current;
  }
  // The word may go on after what was typed: any end column is a match.
  return Math.min(...previous);
}

/**
 * The word a typed one was meant to be. Looked for among words with the same
 * first letter: people rarely miss it.
 */
function correctedWord(token: string, item: PreparedItem): string | undefined {
  const max = allowedTypos(token.length);
  // A number with another digit is another number, not a typo.
  if (max === 0 || /\d/.test(token)) return undefined;
  const isMeant = (word: string) =>
    word[0] === token[0] && word.length >= token.length - max && prefixDistance(token, word, max) <= max;
  const inTitle = item.titleWords.find(isMeant);
  if (inTitle) return inTitle;
  for (const keyword of item.keywords) {
    const word = keyword.words.find(isMeant);
    if (word) return word;
  }
  return undefined;
}

function startsAWord(words: readonly string[], token: string): boolean {
  return words.some((word) => word.startsWith(token));
}

/** The best place a typed word is found in, without its context. 0 when nowhere. */
function scoreToken(token: string, item: PreparedItem): number {
  if (item.titleWords.includes(token)) return TEXT.TITLE_WORD;
  if (startsAWord(item.titleWords, token)) return TEXT.TITLE_WORD_START;
  if (item.keywords.some((keyword) => keyword.words.includes(token))) return TEXT.KEYWORD_WORD;
  if (item.keywords.some((keyword) => startsAWord(keyword.words, token))) return TEXT.KEYWORD_START;
  const inside = searchableInside(token);
  if (inside && item.title.includes(token)) return TEXT.TITLE_INSIDE;
  if (item.description && (inside ? item.description.includes(token) : ` ${item.description}`.includes(` ${token}`))) {
    return TEXT.DESCRIPTION;
  }
  return 0;
}

/** Score of the query taken as a whole phrase, 0 when it is not one here. */
function scorePhrase(tokens: readonly string[], item: PreparedItem): number {
  const phrase = tokens.join(" ");
  if (item.title === phrase) return TEXT.TITLE_EXACT;
  const coverage = COVERAGE * Math.min(1, tokens.length / Math.max(1, item.titleWords.length));
  if (item.title.startsWith(phrase)) return TEXT.TITLE_START + coverage;
  if (item.title.includes(` ${phrase}`)) return TEXT.TITLE_PHRASE + coverage;
  if (item.keywords.some((keyword) => keyword.text === phrase)) return TEXT.KEYWORD_EXACT;
  if (item.acronyms.includes(phrase)) return TEXT.ACRONYM;
  if (item.keywords.some((keyword) => keyword.text.startsWith(phrase))) return TEXT.KEYWORD_START;
  if (phrase.length >= 3 && item.acronyms.some((acronym) => acronym.startsWith(phrase))) return TEXT.ACRONYM_START;
  return 0;
}

/**
 * Text score of the words that describe the row itself. The weakest word
 * weighs as much as all of them together: one word found only in an excerpt
 * makes the whole row a weaker answer.
 */
function scoreWords(tokens: readonly string[], scores: readonly number[], item: PreparedItem): number {
  const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  return Math.max(scorePhrase(tokens, item), (mean + Math.min(...scores)) / 2);
}

function scoreText(tokens: readonly string[], item: PreparedItem, categoryWords: readonly string[]): number {
  const whole = scorePhrase(tokens, item);

  const own: string[] = [];
  const ownScores: number[] = [];
  let factor = 1;
  let usedContext = false;
  for (const typed of tokens) {
    let token = typed;
    let score = scoreToken(token, item);
    if (score < TEXT.KEYWORD_START && (startsAWord(item.contextWords, token) || startsAWord(categoryWords, token))) {
      usedContext = true;
      factor = Math.min(factor, CONTEXT_FACTOR);
      continue;
    }
    const corrected = score === 0 ? correctedWord(token, item) : undefined;
    if (corrected) {
      token = corrected;
      score = scoreToken(corrected, item);
      factor = TYPO_FACTOR;
    }
    if (score === 0) {
      // "open the settings" still finds "Open settings".
      if (tokens.length > 1 && STOP_WORDS.has(token)) {
        factor = Math.min(factor, CONTEXT_FACTOR);
        continue;
      }
      return whole;
    }
    own.push(token);
    ownScores.push(score);
  }

  if (own.length === 0) return usedContext ? Math.max(whole, TEXT.CONTEXT_ONLY) : whole;
  return Math.max(whole, scoreWords(own, ownScores, item) * factor);
}

/**
 * Whether every word of the query is found in a text, or the query is its
 * acronym. For short lists of options, which keep their own order.
 */
export function matchesSearch(query: string, text: string): boolean {
  const tokens = wordsOf(normalizeSearchText(query));
  if (tokens.length === 0) return true;
  const item = prepareItem({ id: text, title: text });
  return tokens.every((token) => item.title.includes(token)) ||
    (tokens.length === 1 && item.acronyms.some((acronym) => acronym.startsWith(tokens[0])));
}

// =============================================================================
// PRIORS
// =============================================================================

/** How much a row is used, 0 to 1: often counts, recently counts more. */
function usageWeight(stats: UsageStats, now: number): number {
  const age = now - stats.lastUsed;
  const recency = age < HOUR ? 1 : age < DAY ? 0.85 : age < 7 * DAY ? 0.65 : age < 30 * DAY ? 0.35 : 0.1;
  return recency * (0.4 + 0.6 * Math.min(1, stats.count / 8));
}

// =============================================================================
// RANKING
// =============================================================================

/**
 * The rows that answer a query, best first. Rows with the same score keep the
 * order they came in. An empty query returns every row untouched.
 */
export function rankItems<T extends SearchableItem>(
  query: string,
  items: readonly T[],
  { context, usageStats, categoryOf, now = Date.now() }: SearchOptions<T> = {},
): T[] {
  const typed = query.trim().toLowerCase();
  if (!typed) return [...items];
  const tokens = wordsOf(normalizeSearchText(query));
  // Punctuation alone has no words to match.
  if (tokens.length === 0) return items.filter((item) => item.title.toLowerCase().includes(typed));
  const compact = compactIdentifier(query);

  const categoryWords = new Map<string, string[]>();
  const wordsOfCategory = (label: string): string[] => {
    let words = categoryWords.get(label);
    if (!words) categoryWords.set(label, words = wordsOf(normalizeSearchText(label)));
    return words;
  };

  const scored: { item: T; score: number }[] = [];
  for (const item of items) {
    const prepared = prepareItem(item);
    const category = categoryOf?.(item);
    const exact = prepared.exact.some((keyword) => keyword.raw === typed)
      ? 2
      : prepared.exact.some((keyword) => keyword.compact === compact) ? 1 : 0;
    const text = scoreText(tokens, prepared, category ? wordsOfCategory(category.label) : []);
    if (!exact && text === 0) continue;

    let prior = 1 + (category?.boost ?? 0) + (item.searchBoost ?? 0);
    if (context?.currentContextId && item.contextId === context.currentContextId) prior += PRIOR.CURRENT_CONTEXT;
    if (context?.currentSubContextId && item.subContextId === context.currentSubContextId) prior += PRIOR.CURRENT_SUB_CONTEXT;
    const usage = usageStats?.get(item.id);
    if (usage) prior += PRIOR.USAGE * usageWeight(usage, now);
    if (item.updatedAt !== undefined) {
      prior += PRIOR.FRESHNESS * 2 ** (-Math.max(0, now - item.updatedAt) / FRESHNESS_HALF_LIFE);
    }
    scored.push({ item, score: exact * EXACT_IDENTIFIER + Math.max(text, 1) * prior });
  }

  // Array sort is stable: equal scores keep the caller's order.
  return scored.sort((a, b) => b.score - a.score).map(({ item }) => item);
}

// =============================================================================
// SEARCH STORAGE
// =============================================================================

/**
 * Storage key prefix for usage persistence.
 * Configurable so multiple apps don't collide on the same localStorage keys.
 */
let storagePrefix = "command-palette";

/** Configure the localStorage key prefix (call once at app startup). */
export function configureSearchStorage(prefix: string): void {
  storagePrefix = prefix;
}

// =============================================================================
// USAGE TRACKING
// =============================================================================

const USAGE_STORAGE_KEY = () => `${storagePrefix}:usage`;
const MAX_TRACKED_ITEMS = 300;

/**
 * Load usage statistics from localStorage.
 */
export function loadUsageStats(): Map<string, UsageStats> {
  try {
    const stored = localStorage.getItem(USAGE_STORAGE_KEY());
    if (!stored) return new Map();

    const parsed = JSON.parse(stored) as Record<string, UsageStats>;
    return new Map(Object.entries(parsed));
  } catch {
    return new Map();
  }
}

/**
 * Save usage statistics to localStorage.
 */
function saveUsageStats(stats: Map<string, UsageStats>): void {
  try {
    const entries = Array.from(stats.entries())
      .sort((a, b) => b[1].lastUsed - a[1].lastUsed)
      .slice(0, MAX_TRACKED_ITEMS);

    const obj = Object.fromEntries(entries);
    localStorage.setItem(USAGE_STORAGE_KEY(), JSON.stringify(obj));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Record usage of a menu item.
 */
export function recordUsage(itemId: string): void {
  const stats = loadUsageStats();
  const existing = stats.get(itemId) || { count: 0, lastUsed: 0 };

  stats.set(itemId, {
    count: existing.count + 1,
    lastUsed: Date.now(),
  });

  saveUsageStats(stats);
}
