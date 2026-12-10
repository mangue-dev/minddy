/**
 * What replaces a secret in a Numo tool result (MIN-239). Recognizable, and
 * readable by a human debugger. The thread reads it too: a result that
 * carries it no longer holds a live secret to show.
 */
export const REDACTED_MARK = "[redacted]";
