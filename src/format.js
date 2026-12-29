// Dates, amounts and alerts as text, in the current language. No DOM and no Tauri.
import { dayOf, due, gap, toDate } from './model.js';
import { getLang, t } from './i18n.js';

/** Near dates carry the weekday, and far ones the year. */
export function dateText(day, today) {
  const n = Math.abs(gap(day, today));
  return toDate(day).toLocaleDateString(getLang(), { weekday: n < 60 ? 'long' : undefined, day: 'numeric', month: 'long', year: n >= 60 ? 'numeric' : undefined });
}
export const money = (n, cur) => `${n.toLocaleString(getLang(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${cur}`;
export const repeatText = (r) => r.every ? (r.kind === 'last' ? t('limit', t('span', r.every, r.unit)) : t('each', r.every, r.unit)) : '';

/** What a Windows alert says about a reminder: { title, body }. */
export function alertText(r, now) {
  const today = dayOf(now), day = due(r), n = day === null ? 1 : gap(day, today);
  const when = r.kind === 'last' ? t('alertLast', -gap(r.date, today))
    : n < 0 && !r.auto ? t('alertLate', -n) : n === 0 ? t('alertToday', r.time) : n === 1 ? t('alertTomorrow', r.time) : t('alertDue', dateText(day, today), r.time);
  return { title: r.title, body: [when, r.amount ? money(r.amount, r.cur) : '', r.note].filter(Boolean).join(' · ') };
}
