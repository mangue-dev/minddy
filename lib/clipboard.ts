/**
 * Writes `text` to the clipboard and resolves whether it worked.
 *
 * The Async Clipboard API rejects when the page lacks focus, when an embedded
 * browser denies the permission, or when the API is missing (insecure
 * context). Every copy control must tell the user about that failure instead of
 * confirming a copy that never happened, so this helper never throws: callers
 * branch on the boolean and show "Copied" or "Copy failed".
 */
export async function writeClipboardText(text: string): Promise<boolean> {
  try {
    if (typeof navigator === "undefined" || !navigator.clipboard) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Writes a text that is still being fetched. Safari only lets a click write to
 * the clipboard while it is being handled, so the promise is handed over at
 * once rather than awaited first. Rejects when the text itself could not be
 * read; resolves false when only the copy failed.
 */
export async function writePendingClipboardText(pending: Promise<string>): Promise<boolean> {
  if (typeof ClipboardItem !== "undefined" && typeof navigator !== "undefined" && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([new ClipboardItem({
        "text/plain": pending.then((text) => new Blob([text], { type: "text/plain" })),
      })]);
      return true;
    } catch {
      await pending;
    }
  }
  return writeClipboardText(await pending);
}
