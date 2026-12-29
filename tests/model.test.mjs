import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../src/model.js';

const now = new Date(2026, 11, 29, 12, 0), today = '2026-12-29';
const make = (kind, fields) => m.newReminder(kind, { title: 'x', ...fields }, now);

test('days, also across clock changes and leap years', () => {
  assert.equal(m.gap('2027-01-01', today), 3);
  assert.equal(m.gap('2026-10-26', '2026-10-24'), 2);
  assert.equal(m.gap('2026-03-30', '2026-03-28'), 2);
  assert.equal(m.plus('2028-02-29', 1, 'y'), '2029-02-28');
  assert.equal(m.plus('2026-12-31', 2, 'm'), '2027-02-28');
  assert.equal(m.plus(today, -30, 'd'), '2026-11-29');
});

test('the 31st comes back after a short month', () => {
  const r = make('payment', { date: '2027-01-31', auto: false });
  const seen = [];
  for (let i = 0; i < 4; i++) { m.complete(r, new Date(2027, 0, 1)); seen.push(r.date); }
  assert.deepEqual(seen, ['2027-02-28', '2027-03-31', '2027-04-30', '2027-05-31']);
  m.setDate(r, '2027-06-12', now);
  assert.equal(m.nextDate(r, today), '2027-07-12', 'a date chosen by hand is the new day');
});

test('done: once, repeated, late and last time', () => {
  assert.equal(m.complete(make('errand', {}), now), false);
  const early = make('renewal', { date: '2027-07-25' });
  assert.ok(m.complete(early, now));
  assert.equal(early.date, '2028-07-25');
  const late = make('payment', { date: '2026-09-15', auto: false });
  m.complete(late, now);
  assert.equal(late.date, '2027-01-15', 'skips what has passed');
  const chosen = make('renewal', { date: '2027-07-25' });
  m.complete(chosen, now, '2029-01-02');
  assert.equal(chosen.date, '2029-01-02');
  const backup = make('last', { date: '2026-09-14', every: 3, unit: 'm' });
  assert.equal(m.due(backup), '2026-12-14');
  m.complete(backup, now);
  assert.deepEqual([backup.date, m.due(backup)], [today, '2027-03-29']);
  assert.equal(m.due(make('last', { date: '2026-09-14' })), null);
});

test('payments charged by themselves move on', () => {
  const list = [make('payment', { date: '2026-10-31' }), make('payment', { date: today }), make('payment', { date: '2026-10-31', auto: false })];
  assert.ok(m.advance(list, now));
  assert.deepEqual(list.map((r) => r.date), ['2026-12-31', today, '2026-10-31']);
  assert.equal(m.advance(list, now), false);
});

test('groups', () => {
  const g = (date, kind = 'renewal') => m.groupOf(make(kind, { date }), today);
  assert.deepEqual(['2026-12-28', today, '2027-01-05', '2027-01-06', '2027-01-28', '2027-01-29', '2027-12-28', '2027-12-29'].map((d) => g(d)),
    ['late', 'week', 'week', 'month', 'month', 'year', 'year', 'more']);
  assert.equal(g('2026-01-01', 'last'), 'more');
  assert.deepEqual([m.isSoon(make('expiry', { date: '2027-07-25' }), today), m.isSoon(make('errand', {}), today), m.isSoon(make('expiry', { date: '2028-07-25' }), today)], [true, false, false]);
});

test('monthly cost by currency', () => {
  const sum = m.monthly([make('payment', { amount: 35 }), make('renewal', { amount: 120 }), make('renewal', { amount: 12, cur: '$' }), make('payment', { amount: 9, every: 0 }), make('payment', { amount: 7, every: 7, unit: 'd' })]);
  assert.equal(sum.get('$'), 1);
  assert.ok(Math.abs(sum.get('€') - (45 + 365.25 / 12)) < 1e-9);
});

test('fields that a kind does not use are emptied', () => {
  const r = make('errand', { every: 3, amount: 5, auto: true, time: '10:00' });
  assert.deepEqual([r.every, r.amount, r.auto, r.time], [0, 0, false, '10:00']);
  assert.equal(make('payment', { every: 0, auto: true }).auto, false, 'nothing to move on to');
});

test('files are rebuilt from known fields', () => {
  assert.equal(m.normalize({}, now), null);
  assert.equal(m.normalize([], now), null);
  const good = make('renewal', { title: 'Domain', amount: 12, note: 'n' });
  const list = m.normalize({ reminders: [good, good, null, { kind: 'x' }, { kind: 'errand', title: 'a', date: '2026-02-31' }, { kind: 'errand', title: ' ', date: today },
    { kind: 'errand', title: ' b ', date: today, time: '25:00', warn: 5, every: -1, evil: 1 }] }, now);
  assert.equal(list.length, 3);
  assert.deepEqual(list[0], good);
  assert.notEqual(list[1].id, good.id, 'ids are unique');
  assert.deepEqual([list[2].title, list[2].time, list[2].warn, list[2].evil], ['b', '', 0, undefined]);
  assert.equal(m.onlyNew([good], list).length, 1);
});
