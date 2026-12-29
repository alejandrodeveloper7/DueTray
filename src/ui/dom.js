// Small DOM helpers shared by the whole UI.
export const $ = (id) => document.getElementById(id);

/** Build an element: h('div.card', { onclick }, 'text', child). Strings are text nodes, never HTML. */
export function h(spec, props, ...kids) {
  const [tag, ...cls] = spec.split('.');
  const el = document.createElement(tag || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props instanceof Node || typeof props !== 'object' || props === null || Array.isArray(props)) { kids.unshift(props); props = {}; }
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined) continue;
    if (k === 'style') el.style.cssText = v;
    else if (k === 'data') Object.assign(el.dataset, v);
    else if (k in el) el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...kids.flat(Infinity).filter((k) => k !== null && k !== undefined && k !== false && k !== ''));
  return el;
}

let timer;
export function toast(msg, err = false) {
  const el = $('toast');
  el.textContent = msg; el.classList.toggle('err', err); el.hidden = false;
  clearTimeout(timer); timer = setTimeout(() => { el.hidden = true; }, err ? 8000 : 3500);
}
