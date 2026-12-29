import test from 'node:test';
import assert from 'node:assert/strict';
import { markTold, moments, pending, remindTomorrow } from '../src/alerts.js';
import { complete, newReminder } from '../src/model.js';

const at = (text) => new Date(text);
const make = (kind, fields, made = '2026-12-01T10:00') => newReminder(kind, { title: 'x', ...fields }, at(made));
/** Every alert given if the app looks at these moments. */
function given(r, looks) {
  return looks.filter((l) => { const hit = pending([r], at(l)).length > 0; if (hit) markTold(r, at(l)); return hit; });
}

test('days before, the same day and one hour before', () => {
  const r = make('errand', { date: '2027-01-08', time: '19:00', warn: 1 });
  assert.deepEqual(moments(r, at('2027-01-08T20:00')), ['2027-01-07T09:00', '2027-01-08T09:00', '2027-01-08T18:00']);
  assert.deepEqual(given(r, ['2027-01-07T08:59', '2027-01-07T09:00', '2027-01-07T09:01', '2027-01-08T09:00', '2027-01-08T17:59', '2027-01-08T18:00', '2027-01-08T18:01']),
    ['2027-01-07T09:00', '2027-01-08T09:00', '2027-01-08T18:00']);
  assert.ok(moments(make('errand', { date: '2027-01-08', time: '00:30' }), at('2027-01-01T00:00')).includes('2027-01-07T23:30'));
});

test('missed alerts arrive once, when the computer is back', () => {
  const r = make('renewal', { date: '2027-01-08', warn: 30 });
  assert.deepEqual(given(r, ['2026-12-20T11:00', '2026-12-20T11:01', '2027-01-08T08:00']), ['2026-12-20T11:00']);
});

test('late ones alert once a day until they are done', () => {
  const r = make('expiry', { date: '2026-12-10', warn: 0 });
  assert.deepEqual(given(r, ['2026-12-10T09:00', '2026-12-11T08:00', '2026-12-11T09:30', '2026-12-11T22:00', '2026-12-14T10:00']), ['2026-12-10T09:00', '2026-12-11T09:30', '2026-12-14T10:00']);
});

test('a new reminder does not alert about the past', () => {
  assert.deepEqual(given(make('errand', { date: '2026-12-01', warn: 1 }), ['2026-12-01T10:01', '2026-12-01T23:00']), []);
  assert.deepEqual(given(make('errand', { date: '2026-12-01', warn: 1 }, '2026-12-01T08:00'), ['2026-12-01T09:00']), ['2026-12-01T09:00']);
});

test('charged by itself: alerts, and is never late', () => {
  const r = make('payment', { date: '2026-12-21', warn: 1 });
  assert.equal(moments(r, at('2026-12-25T10:00')).length, 2);
});

test('remind me tomorrow', () => {
  const r = make('renewal', { date: '2027-06-01', warn: 0 });
  remindTomorrow(r, at('2026-12-05T13:00'));
  assert.deepEqual(given(r, ['2026-12-05T14:00', '2026-12-06T09:00', '2026-12-07T09:00']), ['2026-12-06T09:00']);
  assert.equal(r.later, '');
  assert.equal(r.date, '2027-06-01');
});

test('last time done alerts only with a limit', () => {
  assert.deepEqual(moments(make('last', { date: '2026-09-14' }), at('2027-09-14T10:00')), []);
  const r = make('last', { date: '2026-09-14', every: 3, unit: 'm' });
  assert.equal(pending([r], at('2026-12-14T09:00')).length, 1);
  complete(r, at('2026-12-14T09:05'));
  assert.equal(pending([r], at('2026-12-15T09:00')).length, 0);
});

test('own hour', () => assert.deepEqual(moments(make('expiry', { date: '2027-01-01', warn: 0 }), at('2026-12-02T00:00'), '20:30'), ['2027-01-01T20:30']));
