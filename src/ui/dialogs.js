// The dialogs to edit a reminder and to mark one that repeats as done. They hand over plain values.
import { CURRENCIES, DEFAULTS, HAS, KINDS, UNITS, WARN, nextDate } from '../model.js';
import { t } from '../i18n.js';
import { $, h } from './dom.js';

const options = (id, values, label) => $(id).replaceChildren(...values.map((v) => h('option', { value: String(v) }, label(v))));
const bad = (id, on) => { $(id).classList.toggle('bad', on); if (on) $(id).focus(); return on; };
let editing = null, act = null;

function showFields() {
  const kind = $('kind').value, has = HAS[kind], last = kind === 'last';
  $('dateLabel').textContent = t(last ? 'lastDate' : 'date');
  $('everyLabel').textContent = t(last ? 'alertAfter' : 'repeats');
  $('timeBox').hidden = !has.includes('time');
  $('everyBox').hidden = !has.includes('every');
  $('amountBox').hidden = !has.includes('amount');
  $('autoBox').hidden = !has.includes('auto') || !$('every').value;
  $('warnBox').hidden = last && !$('every').value;
}
function useDefaults() {
  const d = DEFAULTS[$('kind').value];
  $('every').value = d.every || ''; $('unit').value = d.unit; $('warn').value = d.warn; $('auto').checked = d.auto;
}

/** Open the editor. `r` is a reminder, or { kind, date } for a new one; `nameOf(kind)` names the tabs. actions = { save(fields), remove() }. */
export function openEditor(r, nameOf, actions) {
  editing = r; act = actions;
  $('editorTitle').textContent = t(r.id ? 'editTitle' : 'newTitle');
  options('kind', KINDS, nameOf); options('unit', UNITS, t); options('cur', CURRENCIES, String);
  options('warn', WARN, (n) => n ? t('before', n) : t('sameDay'));
  $('kind').value = r.kind; $('title').value = r.title ?? ''; $('date').value = r.date; $('time').value = r.time ?? '';
  $('amount').value = r.amount || ''; $('cur').value = r.cur ?? CURRENCIES[0]; $('note').value = r.note ?? '';
  if (r.id) { $('every').value = r.every || ''; $('unit').value = r.unit; $('warn').value = r.warn; $('auto').checked = r.auto; } else useDefaults();
  $('remove').hidden = !r.id;
  bad('title', false); bad('date', false);
  showFields();
  $('editor').showModal();
  $('title').focus();
}
/** Ask for the next date of one that repeats. actions = { done(date), stop() }. */
export function openNext(r, today, actions) {
  act = actions;
  $('nextTitle').textContent = t('nextTitle', r.title);
  $('nextDate').value = nextDate(r, today);
  bad('nextDate', false);
  $('next').showModal();
}

export function setUpDialogs() {
  $('kind').onchange = () => { if (!editing.id) useDefaults(); showFields(); };
  $('every').oninput = showFields;
  $('form').onsubmit = (e) => {
    e.preventDefault();
    const title = $('title').value.trim();
    if (bad('date', !$('date').value) | bad('title', !title)) return;
    const number = (id, whole) => { const n = Math.abs(parseFloat($(id).value)) || 0; return whole ? Math.min(Math.floor(n), 999) : Math.round(n * 100) / 100; };
    $('editor').close();
    act.save({ kind: $('kind').value, title, date: $('date').value, time: $('time').value, every: number('every', true), unit: $('unit').value,
      amount: number('amount'), cur: $('cur').value, warn: Number($('warn').value), auto: $('auto').checked, note: $('note').value.trim() });
  };
  $('remove').onclick = () => { $('editor').close(); act.remove(); };
  $('nextForm').onsubmit = (e) => { e.preventDefault(); if (bad('nextDate', !$('nextDate').value)) return; $('next').close(); act.done($('nextDate').value); };
  $('stop').onclick = () => { $('next').close(); act.stop(); };
  for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
}
