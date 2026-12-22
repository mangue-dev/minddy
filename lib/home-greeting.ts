// The home greeting: drawn from a pool instead of a fixed line.
//
// "Hello, Clément Guérin" is courteous on the first visit and furniture by the
// third. The heading draws from a pool that depends on the LOCAL time: "it's
// late" at night, "new week" on a Monday morning. A good half of the pool has
// no name in it, questions mostly, so that a regular visitor does not go round
// it in a day (MIN-1225).
//
// The register is a colleague's, not a friend's: the variety comes from what
// the moment has to say, never from a joke. A line we would not write in a team
// message has no place here, and neither has one that a first visit would
// contradict ("welcome back").
//
// Two rules hold the file:
//
// 1. Every formula works with and without a name. One that carries the name has
//    two keys (`key` / `keyNoName`), like the `greeting` / `greetingNoName` pair
//    it joins; one that never says it uses the same key twice.
// 2. The slot is computed from the LOCAL time, which the server does not know (it
//    runs in UTC). The draw is driven by a seed that the caller sets only AFTER
//    mounting, otherwise the server render and the hydration would pick two
//    different lines. See app/(app)/home/page.tsx.

import type { MessageKey } from "@/lib/i18n-keys";

export interface GreetingVariant {
  /** The formula shown when the account has a name. */
  key: MessageKey<"Home">;
  /** The one shown when it has none; the same key when the formula never says it. */
  keyNoName: MessageKey<"Home">;
}

const pair = (
  key: MessageKey<"Home">,
  keyNoName: MessageKey<"Home">,
): GreetingVariant => ({ key, keyNoName });

/** A formula without the name in it. */
const nameless = (key: MessageKey<"Home">): GreetingVariant => ({ key, keyNoName: key });

/** True at any hour of any day. */
const ANYTIME: GreetingVariant[] = [
  nameless("greetStart"),
  nameless("greetNextStep"),
  nameless("greetMind"),
  nameless("greetForward"),
];

/** Early morning, until 5: "good evening" is right at 11 p.m. and wrong at 3 a.m. */
const NIGHT: GreetingVariant[] = [
  pair("greetNightLate", "greetNightLateNoName"),
  pair("greetNightEnd", "greetNightEndNoName"),
  pair("greetNightUp", "greetNightUpNoName"),
  nameless("greetNightNote"),
];

const MORNING: GreetingVariant[] = [
  pair("greetMorning", "greetMorningNoName"),
  pair("greetMorningNewDay", "greetMorningNewDayNoName"),
  pair("greetMorningStart", "greetMorningStartNoName"),
  pair("greetMorningGoodDay", "greetMorningGoodDayNoName"),
  nameless("greetMorningPlan"),
  nameless("greetToday"),
];

const MIDDAY: GreetingVariant[] = [
  pair("greetMidday", "greetMiddayNoName"),
  pair("greetMiddayHalf", "greetMiddayHalfNoName"),
  pair("greetMiddayLunch", "greetMiddayLunchNoName"),
  nameless("greetMiddayAfternoon"),
  nameless("greetToday"),
];

const AFTERNOON: GreetingVariant[] = [
  pair("greetAfternoon", "greetAfternoonNoName"),
  pair("greetAfternoonHello", "greetAfternoonHelloNoName"),
  nameless("greetAfternoonLeft"),
  nameless("greetAfternoonFinish"),
];

const EVENING: GreetingVariant[] = [
  pair("greetEvening", "greetEveningNoName"),
  pair("greetEveningEndOfDay", "greetEveningEndOfDayNoName"),
  pair("greetEveningHave", "greetEveningHaveNoName"),
  pair("greetEveningHowWas", "greetEveningHowWasNoName"),
  nameless("greetEveningFinish"),
  nameless("greetEveningTomorrow"),
];

/** What the day of the week adds to the pool of the hour. It never replaces it:
 a Saturday evening can say "good evening" as well as "good weekend". */
const MONDAY = [pair("greetMonday", "greetMondayNoName"), nameless("greetWeekPlan")];
const TUESDAY = [nameless("greetWeekPlan")];
const WEDNESDAY = [pair("greetWednesday", "greetWednesdayNoName")];
const FRIDAY = [pair("greetFriday", "greetFridayNoName"), nameless("greetFridayFinish")];
const WEEKEND = [pair("greetWeekend", "greetWeekendNoName"), nameless("greetWeekendWorking")];

/** The time slot of `hour` (0–23). */
function slotOf(hour: number): GreetingVariant[] {
  if (hour < 5) return NIGHT;
  if (hour < 12) return MORNING;
  if (hour < 14) return MIDDAY;
  if (hour < 18) return AFTERNOON;
  return EVENING;
}

/**
 * The pool of the moment: the time slot, what is true at any time, and what the
 * day adds when it has something to say.
 *
 * Monday only counts in the morning ("new week" at 7 p.m. is wrong), and so
 * does Tuesday, when the week can still be planned. Wednesday and Friday stop
 * once the evening comes: the week is past its middle, and the weekend is no
 * longer to be announced.
 */
export function greetingPool(date: Date): GreetingVariant[] {
  const day = date.getDay();
  const slot = slotOf(date.getHours());
  const daytime = slot === MORNING || slot === MIDDAY || slot === AFTERNOON;

  const pool = [...slot, ...ANYTIME];
  if (day === 0 || day === 6) pool.push(...WEEKEND);
  else if (day === 1 && slot === MORNING) pool.push(...MONDAY);
  else if (day === 2 && slot === MORNING) pool.push(...TUESDAY);
  else if (day === 3 && daytime) pool.push(...WEDNESDAY);
  else if (day === 5 && daytime) pool.push(...FRIDAY);

  return pool;
}

/**
 * One formula of the pool, driven by `seed`. The same seed gives the same line,
 * so the caller keeps it for as long as the page lives and changes it on the
 * next load.
 */
export function pickGreeting(date: Date, seed: number): GreetingVariant {
  const pool = greetingPool(date);
  return pool[Math.abs(Math.trunc(seed)) % pool.length];
}
