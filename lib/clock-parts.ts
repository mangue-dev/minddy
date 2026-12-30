/** Whole seconds as hours, minutes and seconds: 4,027 s is 1 h 7 min 7 s. */
export function clockParts(totalSeconds: number): { hours: number; minutes: number; seconds: number } {
  return {
    hours: Math.floor(totalSeconds / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}
