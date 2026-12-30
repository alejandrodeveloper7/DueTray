// The tabs, one per kind. Click to open, double-click to rename, drag to reorder. Acts only through `app`.
import { KINDS, due } from '../model.js';
import { t } from '../i18n.js';
import { $, editInPlace, h } from './dom.js';

const START = 6; // px before a press becomes a drag
let dropped = false; // the click that ends a drag opens nothing

/** Tabs in the order of the settings. Unknown ones are ignored, and missing ones go last. */
export const tabOrder = (saved) => [...new Set([...(Array.isArray(saved) ? saved : []).filter((k) => KINDS.includes(k)), ...KINDS])];

function tab(app, kind) {
  const waiting = app.list.filter((r) => r.kind === kind && due(r) !== null && due(r) <= app.today).length;
  return h('button', { data: { kind }, 'aria-pressed': String(kind === app.tab), title: t('tabTip'),
    onclick: () => { if (dropped) dropped = false; else if (kind !== app.tab) app.openTab(kind); },
    ondblclick: (e) => editInPlace(e.currentTarget, app.nameOf(kind), t('rename'), (name) => app.renameTab(kind, name)),
    onpointerdown: (e) => { if (e.button === 0) drag(app, e); },
  }, app.nameOf(kind), waiting ? h('i', { title: t('waiting', waiting) }, String(waiting)) : null);
}
export const drawTabs = (app) => $('kinds').replaceChildren(...app.tabs.map((k) => tab(app, k)));

function drag(app, down) {
  const el = down.currentTarget, box = $('kinds');
  let on = false;
  dropped = false;
  const move = (e) => {
    if (!on && Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < START) return;
    if (!on) { on = true; el.setPointerCapture(e.pointerId); el.classList.add('dragging'); }
    // The tab under the pointer gives its place, once the pointer is past its middle
    const over = [...box.children].find((n) => { const r = n.getBoundingClientRect(); return n !== el && e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY < r.bottom; });
    if (!over) return;
    const r = over.getBoundingClientRect(), after = e.clientX > r.left + r.width / 2;
    const place = after ? over.nextSibling : over;
    if (place !== el && place !== el.nextSibling) box.insertBefore(el, place);
  };
  const end = (e) => {
    for (const [name, fn] of listeners) window.removeEventListener(name, fn);
    if (!on) return;
    el.classList.remove('dragging');
    dropped = e.type === 'pointerup';
    setTimeout(() => { dropped = false; });
    if (e.type === 'pointerup') app.orderTabs([...box.children].map((n) => n.dataset.kind)); else drawTabs(app);
  };
  const listeners = [['pointermove', move], ['pointerup', end], ['pointercancel', end]];
  for (const [name, fn] of listeners) window.addEventListener(name, fn);
}
