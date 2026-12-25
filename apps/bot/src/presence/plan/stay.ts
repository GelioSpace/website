import { furthestHours, nextTime } from '../time.ts';
import { languages, notToday, readPlan, tooFar } from './read.ts';
import { applyRules } from './spoken.ts';

const rules = languages.flatMap(({ stay }) => stay);
const hour = 60 * 60_000;

/**
 * Until when somebody stays, from what they wrote after /here: "22:00", "до 10 вечера", "на 2 часа",
 * "for 2h", "22". Nothing if it does not say. It may well be the next morning.
 */
export function readStay(said: string, now: number): number | undefined {
  // Written out in full it means just what it says, "9:30" in the evening too.
  const exact = nextTime(said, now);
  if (exact !== undefined) return exact;
  const latest = now + furthestHours * hour;
  // "2 часа" is how long. After /coming the same words would be two o'clock.
  for (const lead of ['через', 'in']) {
    const plan = readPlan(`${lead} ${said}`, now, latest);
    if (plan === tooFar || plan === notToday) continue;
    if (plan.arrivesAt !== undefined && plan.note === undefined) return plan.arrivesAt;
  }
  const plan = readPlan(applyRules(rules, said), now, latest);
  return plan === tooFar || plan === notToday ? undefined : plan.arrivesAt;
}
