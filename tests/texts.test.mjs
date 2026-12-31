import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { alertText } from '../src/format.js';
import { newReminder } from '../src/model.js';
import { createHistory } from '../src/history.js';
import { TEXTS, setLang, t } from '../src/i18n.js';

test('both languages have the same texts, of the same kind', () => {
  assert.deepEqual(Object.keys(TEXTS.es), Object.keys(TEXTS.en));
  for (const k of Object.keys(TEXTS.en)) assert.equal(typeof TEXTS.es[k], typeof TEXTS.en[k], k);
});

test('every text asked for exists, and none is left over', () => {
  const dir = new URL('../src/', import.meta.url), read = (f) => readFileSync(new URL(f, dir), 'utf8');
  const code = [...readdirSync(dir).filter((f) => f.endsWith('.js') && f !== 'i18n.js'), ...readdirSync(new URL('ui/', dir)).map((f) => 'ui/' + f), 'index.html'].map(read).join('\n');
  const keys = Object.keys(TEXTS.en), asked = [...code.matchAll(/\bt\('(\w+)'|data-t(?:-title|-aria-label)?="(\w+)"/g)].map((m) => m[1] ?? m[2]);
  assert.deepEqual(asked.filter((k) => !keys.includes(k)), []);
  assert.deepEqual(keys.filter((k) => !k.endsWith('Hint') && !k.startsWith('base.') && !new RegExp(`['"]${k}['"]`).test(code)), []);
});

test('language', () => {
  setLang('es'); assert.equal(t('before', 1), '1 día antes');
  setLang('xx'); assert.equal(t('before', 2), '2 days before');
  assert.equal(t('base.settings'), 'Settings', 'texts of the common base too');
});

test('undo and redo', () => {
  const h = createHistory(2);
  assert.equal(h.undo('a'), null);
  h.push('a'); h.push('b'); h.push('c');
  assert.equal(h.undo('d'), 'c');
  assert.equal(h.undo('c'), 'b');
  assert.equal(h.undo('b'), null, 'only the last ones are kept');
  assert.equal(h.redo('b'), 'c');
  h.push('c');
  assert.equal(h.redo('x'), null, 'a new change forgets what was undone');
});

test('texts of alerts', () => {
  const now = new Date(2026, 11, 29, 12), text = (kind, f) => alertText(newReminder(kind, { title: 'x', ...f }, now), now).body;
  setLang('en');
  assert.equal(text('errand', { date: '2026-12-30', time: '19:00', note: 'n' }), 'Tomorrow at 19:00 · n');
  assert.equal(text('errand', { date: '2026-12-29' }), 'Today');
  assert.equal(text('expiry', { date: '2026-12-26' }), '3 days late');
  assert.equal(text('payment', { date: '2027-01-02', amount: 35 }), 'Saturday, January 2 · 35.00 €');
  assert.equal(text('last', { date: '2026-09-16', every: 3 }), 'Last done 104 days ago');
  setLang('es');
  assert.equal(text('renewal', { date: '2027-07-25' }), '25 de julio de 2027');
});
