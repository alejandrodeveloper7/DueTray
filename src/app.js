// Owns the state and wires the modules: every edit goes through change(), and every alert through tick().
import * as model from './model.js';
import { HOUR, MAX, markTold, pending, remindTomorrow } from './alerts.js';
import { alertText, dateText } from './format.js';
import { createHistory } from './history.js';
import { getLang, setLang, systemLang, t } from './i18n.js';
import { files, native, on, openCopy, saveCopy } from './io.js';
import { createStore, deserialize, serialize } from './store.js';
import { openEditor, openNext, setUpDialogs } from './ui/dialogs.js';
import { $, h, toast } from './ui/dom.js';
import { drawCost, drawList } from './ui/list.js';
import { drawTabs, tabOrder } from './ui/tabs.js';

let S = [];                                 // reminders
let settings = { lang: null, hour: HOUR, askedStart: false, trayHint: false, alertProblem: '', tab: null, tabs: null, names: {} }; // tab = the open one; names = those the person chose
let autostart = false, unread = null, drawnDay = '';
const history = createHistory();
const problem = (e) => e?.message ?? String(e);
const store = createStore(files, { onError: (e) => toast(t('saveFailed', problem(e)), true) });
/** A file that could not be read is never replaced. */
const save = () => { if (!unread) store.save(S, settings); };
const find = (id) => S.find((r) => r.id === id);

const app = {
  get list() { return S; },
  get today() { return model.dayOf(new Date()); },
  get tabs() { return tabOrder(settings.tabs); },
  get tab() { return model.KINDS.includes(settings.tab) ? settings.tab : app.tabs[0]; },
  nameOf: (kind) => settings.names[kind] || t(kind),
  openTab(kind) { settings.tab = kind; save(); render(); },
  orderTabs(kinds) { settings.tabs = kinds; save(); render(); },
  /** null = left as it was. An empty name brings the original back. */
  renameTab(kind, name) {
    if (name === '' || name === t(kind)) delete settings.names[kind]; else if (name) settings.names[kind] = name.slice(0, 60);
    document.querySelector('#kinds .edit')?.remove();
    save();
    render();
  },
  create: (kind = app.tab) => openEditor({ kind, date: app.today }, app.nameOf, {
    save: (f) => change(() => { S.push(model.newReminder(f.kind, f, new Date())); settings.tab = f.kind; }, t('saved')),
  }),
  edit(id) {
    openEditor(find(id), app.nameOf, {
      save: (f) => withItem(id, (r) => change(() => {
        const { date, ...rest } = f, moved = date !== r.date || rest.time !== r.time || rest.every !== r.every || rest.unit !== r.unit || rest.warn !== r.warn || rest.kind !== r.kind;
        Object.assign(r, rest);
        if (moved) model.setDate(r, date, new Date());
        model.tidy(r);
        settings.tab = r.kind;
      }, t('saved'))),
      remove: () => withItem(id, (r) => change(() => drop(id), t('removed', r.title))),
    });
  },
  done(id) {
    const r = find(id);
    if (r.kind === 'last' || !r.every) return finish(id);
    openNext(r, app.today, { done: (date) => finish(id, date), stop: () => withItem(id, () => change(() => drop(id), t('isDone', r.title))) });
  },
  toTomorrow: (id) => withItem(id, (r) => change(() => model.setDate(r, model.plus(app.today, 1, 'd'), new Date()), t('moved', r.title))),
};

/** Run with a reminder, unless it is gone: a dialog or an alert can outlive it. */
function withItem(id, act) { const r = find(id); if (r) act(r); }
const drop = (id) => { S = S.filter((r) => r.id !== id); };
function change(edit, message) {
  history.push(JSON.stringify(S));
  edit();
  save();
  render();
  if (message) toast(message);
}
function finish(id, date) {
  withItem(id, (r) => {
    let stays;
    change(() => { stays = model.complete(r, new Date(), date); if (!stays) drop(id); });
    toast(stays && r.kind !== 'last' ? t('nextIs', r.title, dateText(r.date, app.today)) : t('isDone', r.title));
  });
}
function step(kind) {
  const text = history[kind](JSON.stringify(S));
  if (text === null) return;
  // What was already alerted stays alerted
  const told = new Map(S.map((r) => [r.id, r.told]));
  S = JSON.parse(text);
  for (const r of S) if (told.get(r.id) > r.told) r.told = told.get(r.id);
  save();
  render();
  toast(t('undone'));
}

// Drawing
function render() {
  const { today } = app, list = S.filter((r) => r.kind === app.tab);
  drawnDay = today;
  document.documentElement.lang = getLang();
  for (const n of document.querySelectorAll('[data-t]')) n.textContent = t(n.dataset.t);
  for (const n of document.querySelectorAll('[data-title]')) { n.title = t(n.dataset.title); if (!n.dataset.t) n.setAttribute('aria-label', n.title); }
  for (const n of document.querySelectorAll('[data-label]')) n.setAttribute('aria-label', t(n.dataset.label));
  if (!document.querySelector('#kinds .edit, #kinds .dragging')) drawTabs(app); // an alert can redraw in the middle
  $('kinds').style.visibility = S.length ? '' : 'hidden';
  $('undo').disabled = !history.canUndo;
  const cost = drawCost(list);
  $('cost').hidden = !cost.length;
  $('cost').replaceChildren(...cost);
  $('list').replaceChildren(...drawList(app, list));
  drawNotice();
  const late = S.filter((r) => model.groupOf(r, today) === 'late').length, now = S.filter((r) => model.due(r) === today).length;
  native.setTray({ open: t('openApp'), quit: t('quitApp'), tooltip: t('trayTip', late, now) }).catch(() => {});
}
/** One notice at a time: an alert that Windows refused, or the offer to start with Windows. */
function drawNotice() {
  const say = (text, ...buttons) => { $('notice').hidden = false; $('notice').replaceChildren(h('span', text), ...buttons); };
  const answer = (edit) => async () => { await edit(); save(); render(); };
  if (settings.alertProblem) say(t('alertFailed', settings.alertProblem), h('button', { onclick: answer(() => { settings.alertProblem = ''; }) }, t('close')));
  else if (S.length && !autostart && !settings.askedStart) say(t('askStart'),
    h('button.main', { onclick: answer(async () => { settings.askedStart = true; await changeStart(true); }) }, t('yesStart')),
    h('button', { onclick: answer(() => { settings.askedStart = true; }) }, t('notNow')));
  else $('notice').hidden = true;
}
/** Bring a reminder into view. */
function reveal(id) {
  app.openTab(find(id).kind);
  const row = document.querySelector(`[data-id="${CSS.escape(id)}"]`);
  row?.scrollIntoView({ block: 'center' });
  row?.classList.add('flash');
}

// Alerts
const button = (action, label) => ({ action, label });
async function send(id, { title, body }, buttons, stay) {
  try { await native.notify({ id, title, body, buttons, stay }); } catch (e) {
    settings.alertProblem = problem(e);
    save();
    drawNotice();
    native.show().catch(() => {}); // the alert is not lost: the window shows it
  }
}
/** Runs every few seconds, also with the window hidden. */
async function tick() {
  const now = new Date(), ring = pending(S, now, settings.hour).sort(model.byDate);
  const alerts = ring.length > MAX
    ? [[ring[0].id, { title: t('alertMany', ring.length), body: ring.map((r) => r.title).join(', ') }, [button('open', t('openApp'))], true]]
    : ring.map((r) => [r.id, alertText(r, now), r.auto ? [] : [button('done', t(r.kind === 'last' ? 'doneToday' : 'done')), button('later', t('remindTomorrow'))], !r.auto]);
  for (const r of ring) markTold(r, now);
  const moved = model.advance(S, now);
  if (ring.length || moved) save();
  if (ring.length || moved || drawnDay !== app.today) render();
  for (const a of alerts) await send(...a);
}
function answered({ id, action }) {
  if (action === 'open') { if (find(id)) reveal(id); } else if (action === 'done') finish(id);
  else if (action === 'later') withItem(id, (r) => change(() => remindTomorrow(r, new Date(), settings.hour)));
}

// Settings
async function changeStart(enabled) {
  try { await native.setAutostart({ enabled }); autostart = enabled; } catch (e) { toast(t('startFailed', problem(e)), true); }
}
function openSettings() {
  $('lang').value = getLang(); $('hour').value = settings.hour; $('autostart').checked = autostart;
  $('options').showModal();
}
async function exportCopy() {
  try { if (await saveCopy(`DueTray-${app.today}.json`, serialize(S, settings))) toast(t('copySaved')); } catch (e) { toast(t('saveFailed', problem(e)), true); }
}
async function importCopy() {
  let text;
  try { text = await openCopy(); } catch (e) { return toast(t('readFailed', problem(e)), true); }
  if (text === null) return;
  const copy = deserialize(text);
  if (!copy) return toast(t('copyBad'), true);
  const extra = model.onlyNew(S, copy.list);
  change(() => S.push(...extra), t('copyAdded', extra.length));
}

setUpDialogs();
$('add').onclick = () => app.create();
$('undo').onclick = () => step('undo');
$('settings').onclick = openSettings;
$('lang').onchange = (e) => { settings.lang = e.target.value; setLang(settings.lang); save(); render(); };
$('hour').onchange = (e) => { if (e.target.value) { settings.hour = e.target.value; save(); } };
$('autostart').onchange = async (e) => { settings.askedStart = true; await changeStart(e.target.checked); e.target.checked = autostart; save(); render(); };
$('test').onclick = () => send('', { title: t('testTitle'), body: t('testBody') }, [button('ok', t('done')), button('ok', t('remindTomorrow'))], true);
$('copy').onclick = exportCopy;
$('paste').onclick = importCopy;
window.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || document.querySelector('dialog[open]')) return;
  const key = e.key.toLowerCase(), kind = key === 'y' || (key === 'z' && e.shiftKey) ? 'redo' : key === 'z' ? 'undo' : null;
  if (kind) { e.preventDefault(); step(kind); } else if (key === 'n') { e.preventDefault(); app.create(); }
});
window.addEventListener('contextmenu', (e) => { if (!e.target.closest('input, textarea')) e.preventDefault(); });

let loaded = { list: null, settings: {}, problem: null };
try { loaded = await store.load(); } catch (e) { unread = e; }
settings = { ...settings, ...loaded.settings };
if (!settings.names || typeof settings.names !== 'object') settings.names = {};
if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(settings.hour)) settings.hour = HOUR;
setLang(settings.lang ?? systemLang(navigator.language));
S = loaded.list ?? [];
autostart = await native.getAutostart().catch(() => false) ?? false;
render();
if (unread) toast(t('readFailed', problem(unread)), true);
if (loaded.problem) toast(t(loaded.problem), true);
on('tick', tick);
on('alert', answered);
on('hidden', () => {
  if (settings.trayHint) return;
  settings.trayHint = true;
  save();
  send('', { title: t('trayHintTitle'), body: t('trayHintBody') }, [], false);
});
on('quit', async () => { await store.flush(); native.quit(); });
await tick();
document.body.dataset.ready = '';
