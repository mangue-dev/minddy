/**
 * The one byte range a `Range` header asks for, as inclusive offsets; null to
 * answer with the whole file (no header, a unit other than bytes, or several
 * ranges, which a player never needs and a 200 still satisfies).
 */
export function byteRange(header: string | null, size: number):
  { start: number; end: number } | "unsatisfiable" | null {
  const match = header ? /^bytes=(\d*)-(\d*)$/.exec(header.trim()) : null;
  if (!match || (!match[1] && !match[2])) return null;
  if (!match[1]) {
    // `bytes=-N`: the last N bytes.
    const suffix = Number(match[2]);
    if (suffix === 0 || size === 0) return "unsatisfiable";
    return { start: Math.max(0, size - suffix), end: size - 1 };
  }
  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start >= size || end < start) return "unsatisfiable";
  return { start, end };
}
