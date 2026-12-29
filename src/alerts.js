// When to alert. Pure. Moments are texts like 2026-12-30T09:00, which sort by themselves.
import { dayOf, due, plus, stamp } from './model.js';

/** Hour of the alerts that have no time of their own. */
export const HOUR = '09:00';
/** More than these at once become a single alert. */
export const MAX = 3;

/** Every moment at which a reminder alerts, up to today. */
export function moments(r, now, hour = HOUR) {
  const day = due(r), today = dayOf(now), out = [];
  if (r.later) out.push(r.later);
  if (day === null) return out;
  if (r.warn) out.push(`${plus(day, -r.warn, 'd')}T${hour}`);
  out.push(`${day}T${hour}`);
  if (r.time) {
    const d = new Date(`${day}T${r.time}`);
    d.setHours(d.getHours() - 1);
    out.push(stamp(d)); // an hour before
  }
  if (day < today && !r.auto) out.push(`${today}T${hour}`); // once a day until it is done
  return out;
}
/** Reminders with an alert not given yet. Several missed alerts of one reminder count as one. */
export function pending(list, now, hour = HOUR) {
  const at = stamp(now);
  return list.filter((r) => moments(r, now, hour).some((m) => m <= at && m > r.told));
}
/** Take the alerts up to now as given. In place. */
export function markTold(r, now) {
  r.told = stamp(now);
  if (r.later && r.later <= r.told) r.later = '';
}
/** Ask for one more alert tomorrow. In place. */
export function remindTomorrow(r, now, hour = HOUR) { r.later = `${plus(dayOf(now), 1, 'd')}T${hour}`; }
