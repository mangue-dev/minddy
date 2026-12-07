/**
 * Whether visitors reach the feedback pages and may post, vote and comment
 * (MIN-1060): the project's collaboration board is on and carries its
 * "Feedback" tab. Every public feedback route asks this, never `enabled`
 * alone: a board can gather share links without feedback.
 */
export function boardServesFeedback(
  board: { enabled: boolean; show_feedback: boolean } | null | undefined
): boolean {
  return board?.enabled === true && board.show_feedback === true;
}

/** The key of the "Feedback" tab in a board's `tab_order`; a link's is its id. */
export const FEEDBACK_TAB_KEY = "feedback";

/** The most tabs an order may name. */
export const MAX_BOARD_TAB_ORDER = 200;

/**
 * Tabs in the order the owner chose (MIN-1060). `items` arrive in the default
 * order: "Feedback", views, then pages and databases, each by creation. A
 * tab the order does not name, such as a link placed on the board since,
 * comes after the named ones and keeps that default order.
 */
export function sortByTabOrder<T>(
  items: readonly T[],
  keyOf: (item: T) => string,
  order: readonly string[] | null | undefined,
): T[] {
  if (!order?.length) return [...items];
  const rank = new Map(order.map((key, index) => [key, index]));
  return items
    .map((item, index) => ({ item, index, rank: rank.get(keyOf(item)) ?? Infinity }))
    .sort((a, b) => (a.rank === b.rank ? a.index - b.index : a.rank < b.rank ? -1 : 1))
    .map(({ item }) => item);
}
