// The app in headless Chromium with a fake Tauri backend (files live in memory). Needs Playwright installed globally.
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
export const root = new URL('../../', import.meta.url);
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };
const CSP = JSON.parse(readFileSync(new URL('src-tauri/tauri.conf.json', root))).app.security.csp;
const server = createServer((q, r) => {
  const f = new URL('src' + (q.url === '/' ? '/index.html' : q.url), root);
  if (!existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': MIME[f.pathname.split('.').pop()] ?? 'application/octet-stream', 'content-security-policy': CSP }).end(readFileSync(f));
}).listen(0);
const url = `http://localhost:${server.address().port}/`;
export const browser = await chromium.launch();
export const close = async () => { await browser.close(); server.close(); };

/** Page with an in-memory data folder: files = { name: text }; `__latest` is the tag of the newest release on GitHub. The clock stands at `now` until `page.at(moment)` moves it. */
export async function app(files = {}, { width = 1040, height = 820, scale = 1, locale = 'en-US', now = '2026-12-29T12:00' } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, locale });
  page.setDefaultTimeout(4000);
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()); });
  await page.clock.setFixedTime(new Date(now));
  await page.addInitScript((files) => {
    const disk = window.__disk = new Map(files), next = window.__next = [], on = {};
    window.__alerts = []; window.__calls = []; window.__start = false;
    const note = (name) => (args) => { window.__calls.push([name, args]); };
    const cmds = {
      read_data: ({ name }) => { if (name === window.__locked) throw 'file in use'; return disk.get(name) ?? null; },
      write_data: ({ name, text }) => { if (window.__failWrites) throw 'disk full'; disk.set(name, text); },
      list_data: ({ folder }) => [...disk.keys()].filter((k) => k.startsWith(folder + '/')).map((k) => k.slice(folder.length + 1)),
      remove_data: ({ name }) => { disk.delete(name); },
      read_copy: ({ path }) => disk.get(path), write_copy: ({ path, text }) => { disk.set(path, text); },
      notify: (a) => { if (window.__failAlerts) throw 'alerts are off'; window.__alerts.push(a); },
      get_autostart: () => window.__start, set_autostart: ({ enabled }) => { window.__start = enabled; },
      show_window: note('show'), quit_app: note('quit'), open_url: ({ url }) => { window.__opened = url; }, set_tray: (a) => { window.__tray = a; },
    };
    if (disk.has('__locked')) window.__locked = 'reminders.json';
    window.fetch = async (url) => { (window.__asked ??= []).push(String(url)); return new Response(JSON.stringify({ tag_name: disk.get('__latest') ?? 'v0.0.1' })); };
    const ask = async () => next.shift() ?? null;
    window.__emit = (event, payload) => on[event]?.({ payload });
    window.__TAURI__ = {
      core: { invoke: async (c, a) => cmds[c](a) }, app: { getVersion: async () => '0.3.1' }, dialog: { open: ask, save: ask },
      event: { listen: async (event, f) => { on[event] = f; } },
    };
  }, Object.entries(files));
  await page.goto(url);
  await page.locator('body[data-ready]').waitFor();
  const event = (event, payload) => page.evaluate(([e, p]) => window.__emit(e, p), [event, payload]);
  return Object.assign(page, {
    event,
    next: (...a) => page.evaluate((a) => window.__next.push(...a), a),
    disk: (name) => page.evaluate((n) => window.__disk.get(n) ?? null, name),
    /** What the data file holds after quitting. */
    saved: async () => { await event('quit'); return JSON.parse(await page.disk('reminders.json')); },
    /** Move the clock and let the app look at it. */
    at: async (moment) => { await page.clock.setFixedTime(new Date(moment)); await event('tick'); },
    /** Alerts shown since the last call. */
    alerts: () => page.evaluate(() => window.__alerts.splice(0)),
    seen: (name) => page.evaluate((n) => window['__' + n], name),
    tab: (name) => page.locator('#kinds button').filter({ hasText: name }),
    tabs: () => page.locator('#kinds button').evaluateAll((all) => all.map((b) => b.firstChild.textContent)),
    row: (title) => page.locator('.item').filter({ has: page.locator('.what b').getByText(title, { exact: true }) }),
    act: (title, button) => page.locator('.item').filter({ has: page.locator('.what b').getByText(title, { exact: true }) }).getByRole('button', { name: button, exact: true }).click(),
    toast: () => page.locator('#toast').textContent(),
  });
}
