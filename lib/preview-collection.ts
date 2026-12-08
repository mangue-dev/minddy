// Previous and Next in the file reader (MIN-1099). A list that opens the
// reader on one of its files passes its other previewable files too, so the
// reader moves through them without closing.

/** The reader's two moves; a missing one disables its button. */
export interface PreviewNavigation {
  onPrevious?: () => void;
  onNext?: () => void;
}

/**
 * The moves from the item `isCurrent` finds in `items`, which open its
 * neighbours through `open`. There is no wrap-around: the first item has no
 * Previous and the last no Next. `undefined` when the list holds fewer than
 * two items or no longer holds the current one, so the reader shows no
 * buttons at all.
 */
export function previewNavigation<T>(
  items: readonly T[],
  isCurrent: (item: T) => boolean,
  open: (item: T) => void,
): PreviewNavigation | undefined {
  if (items.length < 2) return undefined;
  const index = items.findIndex(isCurrent);
  if (index < 0) return undefined;
  const previous = index > 0 ? items[index - 1] : undefined;
  const next = index < items.length - 1 ? items[index + 1] : undefined;
  return {
    onPrevious: previous === undefined ? undefined : () => open(previous),
    onNext: next === undefined ? undefined : () => open(next),
  };
}
