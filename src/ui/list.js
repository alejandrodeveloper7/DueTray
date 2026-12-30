// The list of reminders in groups by date, what they cost, and the welcome of the first run. Acts only through `app`.
import { GROUPS, KINDS, byDate, due, gap, groupOf, isSoon, monthly } from '../model.js';
import { dateText, money, repeatText } from '../format.js';
import { t } from '../i18n.js';
import { h } from './dom.js';

/** The big number of a row and the words under it. */
function count(r, today) {
  if (r.kind === 'last') { const n = -gap(r.date, today); return [n, t('daysSince', n)]; }
  const n = gap(due(r), today);
  return n === 0 ? [t('today'), r.time] : n < 0 ? [-n, t('daysLate', -n)] : [n, t('days', n)];
}

function row(app, r) {
  const { today } = app, group = groupOf(r, today), [big, small] = count(r, today);
  const about = r.kind === 'last' ? [t('lastOn', dateText(r.date, today))] : [dateText(r.date, today) + (r.time ? `, ${r.time}` : '')];
  const movable = r.kind === 'errand' && gap(r.date, today) <= 0;
  return h('li.item' + (group === 'late' ? '.late' : isSoon(r, today) ? '.soon' : ''), { data: { id: r.id } },
    h('div.count', h('b' + (typeof big === 'string' ? '.word' : ''), String(big)), h('small', small)),
    h('div.what', h('b', r.title), h('span', [...about, repeatText(r), r.auto ? t('auto') : ''].filter(Boolean).join(' · ')), r.note ? h('p', r.note) : null),
    h('div.money', r.amount ? money(r.amount, r.cur) : ''),
    h('div.actions',
      r.auto ? null : h('button.ok', { onclick: () => app.done(r.id) }, t(r.kind === 'last' ? 'doneToday' : 'done')),
      movable ? h('button', { onclick: () => app.toTomorrow(r.id) }, t('toTomorrow')) : null,
      h('button', { onclick: () => app.edit(r.id) }, t('edit'))));
}

export function drawList(app, shown) {
  if (!app.list.length) return [h('div.welcome', h('h1', t('welcome')), h('p', t('welcomeText')),
    KINDS.map((k) => h('button', { onclick: () => app.create(k) }, h('b', app.nameOf(k)), h('span', t(k + 'Hint')))))];
  if (!shown.length) return [h('p.none', t('none'))];
  const sorted = [...shown].sort(byDate);
  return GROUPS.flatMap((g) => {
    const rows = sorted.filter((r) => groupOf(r, app.today) === g);
    return rows.length ? [h('h2.' + g, t(g)), h('ul', rows.map((r) => row(app, r)))] : [];
  });
}

/** What the shown payments cost, per month and per year, or nothing. */
export function drawCost(shown) {
  const sum = [...monthly(shown)];
  const total = (times, label) => h('div', h('b', sum.map(([cur, n]) => money(n * times, cur)).join(' + ')), h('span', t(label)));
  return sum.length ? [total(1, 'perMonth'), total(12, 'perYear')] : [];
}
