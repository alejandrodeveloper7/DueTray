// Makes the README images in docs/images/ by driving the real app with invented reminders. The GIF needs ffmpeg in the PATH.
//   NODE_PATH=$(npm root -g) node tests/ui/images.mjs
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { app, close, root } from './app.mjs';
import { NOW, file, sample } from './sample.mjs';
import { newReminder } from '../../src/model.js';

const out = fileURLToPath(new URL('docs/images/', root));

const more = [
  { title: 'Car insurance', date: '2026-12-28', amount: 312, note: 'Compare prices before renewing' },
  { title: 'Online storage', date: '2027-01-03', amount: 2.99, every: 1, unit: 'm', auto: true },
  { title: 'Home insurance', date: '2027-01-19', amount: 184.5 },
  { title: 'Passport', date: '2036-11-04', every: 10, warn: 90 },
].map((f) => newReminder('renewal', f, NOW));
const shot = await app(file([...sample(), ...more], { lang: 'en', askedStart: true, tab: 'renewal' }), { width: 1040, height: 860, scale: 2 });
await shot.screenshot({ path: out + 'screenshot.png' });

// Animation: the days go by, the numbers count down, and two alerts are answered from the corner of the screen
const START = new Date(2027, 0, 4, 9, 0);
const list = [
  ['renewal', { title: 'Online storage', date: '2027-01-06', amount: 2.99, every: 1, unit: 'm', warn: 0, auto: true }],
  ['renewal', { title: 'Car insurance', date: '2027-01-08', amount: 312, warn: 0 }],
  ['renewal', { title: 'Website domain', date: '2027-01-11', amount: 12, warn: 0 }],
  ['renewal', { title: 'Driving licence', date: '2027-02-02', every: 10, warn: 0 }],
].map(([kind, f]) => ({ ...newReminder(kind, f, START), id: f.title }));
const W = 1200, H = 420, FPS = 20;
const page = await app(file(list, { lang: 'en', askedStart: true, tab: 'renewal' }), { width: W, height: H, now: '2027-01-04T09:00' });
await page.addStyleTag({ content: `
  header, #toast, #cost, .actions { display: none !important }
  main { flex: none; width: 720px; height: 100%; overflow: hidden; padding: 0 0 0 28px } main h2 { margin: 18px 0 8px }
  #desk { position: fixed; inset: 0 0 0 748px; background: #0d1d21; font-size: 16px }
  #leaf { position: absolute; left: 50%; top: 26px; width: 178px; transform: translateX(-50%); overflow: hidden; background: #eef7f6; color: #08282b; border-radius: 14px; text-align: center; transform-origin: top }
  #leaf i { display: block; padding: 7px; background: #ff8a73; font-style: normal; font-weight: 700 } #leaf b { display: block; font-size: 84px; line-height: 112px }
  #bar { position: absolute; inset: auto 0 0; display: flex; gap: 14px; align-items: center; justify-content: flex-end; height: 44px; padding: 0 18px; background: #26464d } #bar svg { width: 26px; height: 26px }
  #pop { position: absolute; right: 18px; bottom: 58px; width: 372px; padding: 14px 16px 16px; background: #2b2f33; border: 1px solid #4b5156; border-radius: 10px; box-shadow: 0 12px 34px #000a; transform: translateX(420px) }
  #pop b { display: block; font-size: 20px } #pop span { color: #c2c8cc } #pop div { display: flex; gap: 8px; margin-top: 12px } #pop div i { flex: 1; padding: 8px 4px; font-size: 15px; background: #454b51; border-radius: 6px; font-style: normal; text-align: center; white-space: nowrap } #pop .hit { background: #8fd9d0; color: #08282b }
  #cursor { position: fixed; z-index: 99; width: 26px; height: 26px; filter: drop-shadow(0 2px 3px #000a) }` });
await page.evaluate((icon) => {
  document.body.insertAdjacentHTML('beforeend', `<div id="desk"><div id="leaf"><i>January</i><b></b></div><div id="pop"></div><div id="bar">${icon}<span>9:00</span></div></div>
    <svg id="cursor" viewBox="0 0 24 24"><path d="M4 2l15 11.5-7 .8 4 7-3 1.6-4-7.2-5 5z" fill="#fff" stroke="#08282b" stroke-width="1.4"/></svg>`);
}, readFileSync(new URL('scripts/icon.svg', root), 'utf8'));
const frames = mkdtempSync(join(tmpdir(), 'hero-'));
let n = 0, at = [1010, 330];
const frame = async (count = 1) => {
  await page.evaluate(([x, y]) => { const c = document.querySelector('#cursor'); c.style.left = x - 4 + 'px'; c.style.top = y - 2 + 'px'; }, at);
  for (let i = 0; i < count; i++) await page.screenshot({ path: join(frames, `${String(n++).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 95 });
};
const ease = async (steps, each) => { for (let i = 1; i <= steps; i++) { const k = i / steps; await each(k * k * (3 - 2 * k)); await frame(); } };
const slide = (k) => page.evaluate((x) => { document.querySelector('#pop').style.transform = `translateX(${x}px)`; }, 420 * (1 - k));
async function go(to) { const from = at; await ease(9, async (k) => { at = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k]; }); }
async function day(d) {
  await page.at(`2027-01-${String(d).padStart(2, '0')}T09:00`);
  await page.evaluate((d) => { document.querySelector('#leaf b').textContent = d; }, d);
  for (const y of [0.55, 0.85, 1]) { await page.evaluate((y) => { document.querySelector('#leaf').style.transform = `translateX(-50%) scaleY(${y})`; }, y); await frame(); }
  await frame(9);
  for (const a of (await page.alerts()).filter((a) => a.stay)) {
    await page.evaluate((a) => {
      const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text }), row = document.createElement('div');
      row.append(...a.buttons.map((b) => el('i', b.label)));
      document.querySelector('#pop').replaceChildren(el('b', a.title), el('span', a.body), row);
    }, a);
    await ease(6, slide);
    await frame(8);
    const box = await page.locator('#pop i').first().boundingBox();
    await go([box.x + box.width / 2, box.y + box.height / 2]);
    await page.evaluate(() => document.querySelector('#pop i').classList.add('hit'));
    await frame(5);
    await page.event('alert', { id: a.id, action: 'done' });
    await ease(5, (k) => slide(1 - k));
    await frame(10);
  }
}
for (let d = 4; d <= 11; d++) await day(d);
await frame(24);
for (const p of [shot, page]) if (p.errors.length) throw new Error(p.errors.join('\n'));
await close();
execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', join(frames, '%03d.jpg'),
  '-vf', 'split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', '-loop', '0', out + 'hero.gif']);
rmSync(frames, { recursive: true });
console.log(`${n} frames`);
