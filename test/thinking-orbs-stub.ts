/**
 * Stands in for `@yogesharc/thinking-orbs/vanilla` under test: the real orb
 * needs an IntersectionObserver, which jsdom lacks, and redraws on every
 * frame. `AgentOrb` keeps the state it draws readable in `data-orb`.
 */
export function mountOrb() {
  return { pause() {}, play() {}, destroy() {} };
}
