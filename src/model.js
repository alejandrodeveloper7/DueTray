// The reminders and everything worked out from them. Pure: no DOM, no Tauri, and the current day always comes as an argument.
//
// reminder = { id, kind, title, date, time, every, unit, day, amount, cur, warn, auto, note, told, later }
//   kind   errand | renewal | expiry | payment | last
//   date   YYYY-MM-DD when it is due. In `last`, the day it was last done; it is due `every` units later (never if every = 0)
//   time   HH:MM or '' (errands only)
//   every, unit   0 = does not repeat; unit is d, m or y
//   day    day of the month it belongs to, so the 31st comes back after a shorter month
//   warn   days before, for the first alert (see alerts.js)
//   auto   charged or renewed by itself: it moves to the next date without being marked
//   told   moment (YYYY-MM-DDTHH:MM) up to which its alerts were already given
//   later  moment of an extra alert asked with "Remind me tomorrow", or ''
export const VERSION = 1;
export const KINDS = ['errand', 'renewal', 'expiry', 'payment', 'last'];
export const UNITS = ['d', 'm', 'y'];
export const WARN = [0, 1, 3, 7, 14, 30, 60, 90];
export const CURRENCIES = ['€', '$', '£'];
/** What a new reminder of each kind starts with. */
export const DEFAULTS = {
  errand: { every: 0, unit: 'm', warn: 1, auto: false },
  renewal: { every: 1, unit: 'y', warn: 30, auto: false },
  expiry: { every: 0, unit: 'y', warn: 30, auto: false },
  payment: { every: 1, unit: 'm', warn: 1, auto: true },
  last: { every: 0, unit: 'm', warn: 0, auto: false },
};
/** Fields that make sense in each kind. The rest are emptied by `tidy`. */
export const HAS = {
  errand: ['time'], renewal: ['every', 'amount', 'auto'], expiry: ['every'], payment: ['every', 'amount', 'auto'], last: ['every'],
};

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const two = (n) => String(n).padStart(2, '0');
export const dayOf = (d) => `${String(d.getFullYear()).padStart(4, '0')}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const stamp = (d) => `${dayOf(d)}T${two(d.getHours())}:${two(d.getMinutes())}`;
export const toDate = (day) => new Date(day + 'T12:00'); // noon, so that a clock change never moves the day
const isDay = (s) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && dayOf(toDate(s)) === s;
const isStamp = (s) => typeof s === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s);

/** Days from `today` to `day`. */
export const gap = (day, today) => Math.round((toDate(day) - toDate(today)) / 864e5);
/** `day` plus n units. `keep` is the day of the month to aim at. */
export function plus(day, n, unit, keep) {
  const d = toDate(day);
  if (unit === 'd') { d.setDate(d.getDate() + n); return dayOf(d); }
  const aim = keep || d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n * (unit === 'y' ? 12 : 1));
  d.setDate(Math.min(aim, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return dayOf(d);
}

/** Day a reminder is due, or null. */
export const due = (r) => r.kind !== 'last' ? r.date : r.every ? plus(r.date, r.every, r.unit) : null;
/** Next date of one that repeats: the first after its date that has not passed. */
export function nextDate(r, today) {
  let day = r.date;
  do day = plus(day, r.every, r.unit, r.day); while (day <= today && day < '9000');
  return day;
}
export const byDate = (a, b) => (due(a) ?? '9999').localeCompare(due(b) ?? '9999') || a.time.localeCompare(b.time) || a.title.localeCompare(b.title);

export const GROUPS = ['late', 'week', 'month', 'year', 'more'];
export function groupOf(r, today) {
  const day = due(r), n = day === null ? Infinity : gap(day, today);
  return n < 0 ? 'late' : n <= 7 ? 'week' : n <= 30 ? 'month' : n < 365 ? 'year' : 'more';
}
/** A renewal or expiry date with less than a year left. */
export const isSoon = (r, today) => (r.kind === 'renewal' || r.kind === 'expiry') && !['late', 'more'].includes(groupOf(r, today));

/** What the payments that repeat cost in a month, by currency. */
export function monthly(list) {
  const sum = new Map();
  for (const r of list) if (r.amount && r.every) sum.set(r.cur, (sum.get(r.cur) ?? 0) + r.amount / (r.every * { d: 12 / 365.25, m: 1, y: 12 }[r.unit]));
  return sum;
}

/** Empty the fields that its kind does not use. In place. */
export function tidy(r) {
  const has = HAS[r.kind];
  if (!has.includes('time')) r.time = '';
  if (!has.includes('every')) r.every = 0;
  if (!has.includes('amount')) r.amount = 0;
  if (!has.includes('auto') || !r.every) r.auto = false;
  return r;
}
/** Alerts before `now` are taken as given: a new reminder does not alert about the past. */
export function newReminder(kind, fields, now) {
  const r = { id: uid(), kind, title: '', date: dayOf(now), time: '', day: 0, amount: 0, cur: '€', note: '', later: '', told: stamp(now), ...DEFAULTS[kind], ...fields };
  r.day ||= toDate(r.date).getDate();
  return tidy(r);
}

// Edits, in place
export function setDate(r, day, now) {
  const d = toDate(day), last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  if (d.getDate() !== Math.min(r.day, last)) r.day = d.getDate(); // the 28th of February can still belong to the 31st
  r.date = day;
  r.told = stamp(now); r.later = '';
}
/** Mark as done. → false when it is over and has to be removed. `date` is the next one, if the person chose it. */
export function complete(r, now, date) {
  const today = dayOf(now);
  if (r.kind === 'last') { setDate(r, today, now); return true; }
  if (!r.every) return false;
  setDate(r, date ?? nextDate(r, today), now);
  return true;
}
/** Move the ones that are charged by themselves and have passed. → true if any moved. */
export function advance(list, now) {
  const today = dayOf(now), passed = list.filter((r) => r.auto && r.date < today);
  for (const r of passed) { while (r.date < today) r.date = plus(r.date, r.every, r.unit, r.day); r.told = stamp(now); r.later = ''; }
  return passed.length > 0;
}

/** Rebuild the list of a file from known fields. → list, or null when it is not one. */
export function normalize(raw, now) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.reminders)) return null;
  const text = (v) => typeof v === 'string' ? v : '', num = (v, max) => Number.isFinite(v) && v > 0 ? Math.min(v, max) : 0;
  const seen = new Set();
  return raw.reminders.filter((r) => r && typeof r === 'object' && KINDS.includes(r.kind) && isDay(r.date) && text(r.title).trim()).map((r) => {
    const id = text(r.id) && !seen.has(r.id) ? r.id : uid();
    seen.add(id);
    return newReminder(r.kind, {
      id, title: r.title.trim(), date: r.date, time: /^([01]\d|2[0-3]):[0-5]\d$/.test(r.time) ? r.time : '',
      every: Math.floor(num(r.every, 999)), unit: UNITS.includes(r.unit) ? r.unit : 'm', day: Math.floor(num(r.day, 31)),
      amount: num(r.amount, 1e9), cur: CURRENCIES.includes(r.cur) ? r.cur : '€', warn: WARN.includes(r.warn) ? r.warn : 0,
      auto: r.auto === true, note: text(r.note), told: isStamp(r.told) ? r.told : stamp(now), later: isStamp(r.later) ? r.later : '',
    }, now);
  });
}
/** Those of `extra` that are not in `list` yet, with new ids. */
export function onlyNew(list, extra) {
  const key = (r) => [r.kind, r.title, r.date, r.time].join('\n'), have = new Set(list.map(key));
  return extra.filter((r) => !have.has(key(r))).map((r) => ({ ...r, id: uid() }));
}
