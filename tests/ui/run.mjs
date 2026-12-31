// UI check: drives the app (see app.mjs) through its main flows. ONLY=<part of a name> runs one scenario.
//   NODE_PATH=$(npm root -g) node tests/ui/run.mjs [screenshot folder]
import assert from 'node:assert/strict';
import { app, close } from './app.mjs';
import { NOW, file, sample } from './sample.mjs';
import { newReminder } from '../../src/model.js';

const shots = process.argv[2], only = process.env.ONLY ?? '';
const titles = (p) => p.locator('.what b').allTextContents();

const all = [
  ['first run: welcome, first reminder, start with Windows', {}, async (p) => {
    assert.equal(await p.locator('.welcome button').count(), 5);
    if (shots) await p.screenshot({ path: shots + '/welcome.png' });
    await p.locator('.welcome button').nth(1).click();
    assert.equal(await p.locator('#kind').inputValue(), 'renewal');
    await p.locator('#editor .main').click();
    assert.ok(await p.locator('#title.bad').isVisible(), 'a title is needed');
    await p.fill('#title', 'Insurance'); await p.fill('#date', '2027-03-01');
    await p.locator('#title').press('Enter');
    assert.deepEqual(await titles(p), ['Insurance']);
    await p.locator('#notice').getByText('Start with Windows', { exact: true }).click();
    await p.locator('#notice').waitFor({ state: 'hidden' });
    assert.equal(await p.seen('start'), true);
    const { reminders: [r], settings } = await p.saved();
    assert.deepEqual([r.every, r.unit, r.warn, r.day, settings.askedStart], [1, 'y', 30, 1, true]);
    assert.deepEqual(await p.seen('calls'), [['quit', undefined]]);
  }],
  ['groups, order and cost', file(), async (p) => {
    assert.deepEqual(await p.locator('main h2').allTextContents(), ['Overdue', 'Next 7 days', 'Next 30 days']);
    assert.deepEqual(await titles(p), ['Pick up the parcel', 'Buy food for dinner', 'Dentist']);
    assert.ok(!await p.locator('#cost').isVisible());
    assert.deepEqual(await p.locator('#kinds i').allTextContents(), ['1'], 'late ones are counted on their tab');
    if (shots) await p.screenshot({ path: shots + '/list.png' });
    await p.tab('Renewals').click();
    assert.deepEqual(await titles(p), ['Antivirus', 'Website domain', 'Driving licence']);
    assert.deepEqual(await p.locator('#cost div').allTextContents(), ['4.99 € + 1.00 $a month', '59.90 € + 12.00 $a year']);
    assert.equal(await p.locator('.soon').count(), 2);
    if (shots) await p.screenshot({ path: shots + '/renewals.png' });
    await p.tab('Last time done').click();
    assert.equal(await p.row('Disk backup').locator('.count').textContent(), '104days since');
    await p.tab('Payments').click();
    assert.deepEqual(await titles(p), ['Gym', 'Music streaming']);
    assert.equal((await p.saved()).settings.tab, 'payment');
    assert.match((await p.seen('tray')).tooltip, /1 overdue$/);
  }],
  ['tabs: rename and reorder', file(), async (p) => {
    await p.tab('Payments').dblclick();
    await p.locator('#kinds .edit').fill('Bills'); await p.keyboard.press('Enter');
    assert.deepEqual(await p.tabs(), ['Appointments and errands', 'Renewals', 'Expiry dates', 'Bills', 'Last time done']);
    assert.deepEqual(await titles(p), ['Gym', 'Music streaming']);
    const drag = async (from, to, side) => {
      const a = await p.tab(from).boundingBox(), b = await p.tab(to).boundingBox();
      await p.mouse.move(a.x + a.width / 2, a.y + 10); await p.mouse.down();
      await p.mouse.move(b.x + b.width * side, b.y + 12, { steps: 12 });
    };
    await drag('Bills', 'Appointments', 0.2);
    if (shots) await p.screenshot({ path: shots + '/drag.png' });
    await p.mouse.up();
    assert.deepEqual(await p.tabs(), ['Bills', 'Appointments and errands', 'Renewals', 'Expiry dates', 'Last time done']);
    await drag('Appointments', 'Last time', 0.8); await p.mouse.up();
    assert.deepEqual(await p.tabs(), ['Bills', 'Renewals', 'Expiry dates', 'Last time done', 'Appointments and errands']);
    assert.deepEqual(await titles(p), ['Gym', 'Music streaming'], 'dragging does not open the tab');
    await p.tab('Renewals').click();
    assert.equal((await titles(p)).length, 3);
    await p.keyboard.press('Control+n');
    assert.deepEqual(await p.locator('#kind option').allTextContents(), ['Appointments and errands', 'Renewals', 'Expiry dates', 'Bills', 'Last time done']);
    await p.keyboard.press('Escape');
    const { settings } = await p.saved();
    assert.deepEqual([settings.tabs, settings.names], [['payment', 'renewal', 'expiry', 'last', 'errand'], { payment: 'Bills' }]);
    await p.tab('Bills').dblclick();
    await p.locator('#kinds .edit').fill('x'); await p.keyboard.press('Escape');
    assert.equal((await p.tabs())[0], 'Bills');
    await p.tab('Bills').dblclick();
    await p.locator('#kinds .edit').fill(''); await p.keyboard.press('Enter');
    assert.equal((await p.tabs())[0], 'Payments', 'an empty name brings the original back');
  }],
  ['tabs come back as they were left', file(undefined, { lang: 'en', askedStart: true, tab: 'last', tabs: ['last', 'nope', 'expiry'], names: { last: '<b>Mine</b>' } }), async (p) => {
    assert.deepEqual(await p.tabs(), ['<b>Mine</b>', 'Expiry dates', 'Appointments and errands', 'Renewals', 'Payments']);
    assert.deepEqual(await titles(p), ['Disk backup']);
  }],
  ['done, next date, undo and redo', file(), async (p) => {
    await p.act('Pick up the parcel', 'Done');
    assert.equal(await p.row('Pick up the parcel').count(), 0);
    await p.keyboard.press('Control+z');
    assert.equal(await p.row('Pick up the parcel').count(), 1);
    await p.keyboard.press('Control+y');
    assert.equal(await p.row('Pick up the parcel').count(), 0);
    await p.tab('Renewals').click();
    await p.act('Antivirus', 'Done');
    assert.equal(await p.locator('#nextDate').inputValue(), '2028-07-25');
    if (shots) await p.screenshot({ path: shots + '/next.png' });
    await p.locator('#next .main').click();
    assert.match(await p.toast(), /next on July 25, 2028/);
    await p.act('Website domain', 'Done');
    await p.locator('#stop').click();
    assert.equal(await p.row('Website domain').count(), 0);
    await p.tab('Last time done').click();
    await p.act('Disk backup', 'Done today');
    assert.equal(await p.row('Disk backup').locator('.count').textContent(), '0days since');
    await p.tab('Payments').click();
    assert.equal(await p.row('Gym').getByText('Done').count(), 0, 'charged by itself');
  }],
  ['edit, move and delete', file(), async (p) => {
    await p.act('Pick up the parcel', 'Move to tomorrow');
    assert.equal(await p.locator('h2.late').count(), 0);
    await p.act('Dentist', 'Edit');
    if (shots) await p.screenshot({ path: shots + '/edit.png' });
    await p.selectOption('#kind', 'last');
    assert.deepEqual([await p.locator('#timeBox').isVisible(), await p.locator('#amountBox').isVisible(), await p.locator('#warnBox').isVisible()], [false, false, false]);
    await p.selectOption('#kind', 'payment');
    await p.fill('#every', '2'); await p.fill('#amount', '40.5'); await p.fill('#title', 'Dentist plan');
    await p.locator('#editor .main').click();
    assert.match(await p.row('Dentist plan').textContent(), /Friday, January 8 · every 2 months40.50 €/, 'follows it to its tab');
    await p.act('Gym', 'Edit');
    await p.locator('#remove').click();
    assert.equal(await p.row('Gym').count(), 0);
    await p.keyboard.press('Control+n');
    await p.keyboard.press('Escape');
    assert.equal((await p.saved()).reminders.length, 9);
  }],
  ['alerts, and answering them without the window', file(), async (p) => {
    assert.deepEqual(await p.alerts(), []);
    await p.at('2026-12-30T08:59');
    assert.deepEqual(await p.alerts(), []);
    await p.at('2026-12-30T09:00'); await p.at('2026-12-30T09:01');
    const got = await p.alerts();
    assert.deepEqual(got.map((a) => [a.title, a.body, a.stay]), [['Pick up the parcel', '2 days late', true], ['Buy food for dinner', 'Today · Bread, fruit and nuts', true]]);
    assert.deepEqual(got[0].buttons.map((b) => b.action), ['done', 'later']);
    await p.event('alert', { id: 'Pick up the parcel', action: 'done' });
    assert.equal(await p.row('Pick up the parcel').count(), 0);
    await p.event('alert', { id: 'Buy food for dinner', action: 'later' });
    await p.event('alert', { id: 'gone', action: 'done' });
    await p.event('alert', { id: 'Dentist', action: 'open' });
    assert.equal(await p.locator('.flash').count(), 1);
    await p.at('2026-12-31T09:00');
    assert.deepEqual((await p.alerts()).map((a) => a.body), ['1 day late · Bread, fruit and nuts']);
    await p.at('2027-01-01T09:00');
    const gym = (await p.alerts()).find((a) => a.title === 'Gym');
    assert.deepEqual([gym.body, gym.buttons, gym.stay], ['Tomorrow · 35.00 €', [], false]);
    await p.at('2027-01-03T00:01');
    await p.tab('Payments').click();
    assert.match(await p.row('Gym').textContent(), /February 2/, 'moves on by itself');
  }],
  ['many alerts become one', file(), async (p) => {
    await p.at('2027-01-08T18:30');
    const got = await p.alerts();
    assert.deepEqual([got.length, got[0].title, got[0].buttons[0].action], [1, '4 reminders', 'open']);
    await p.event('alert', { id: got[0].id, action: 'open' });
    assert.equal(await p.locator('.flash').count(), 1);
    await p.at('2027-01-08T18:31');
    assert.deepEqual(await p.alerts(), []);
  }],
  ['what was alerted is remembered', file(), async (p) => {
    await p.at('2026-12-30T09:00');
    assert.ok((await p.saved()).reminders.filter((r) => r.told === '2026-12-30T09:00').length === 2);
    await p.act('Dentist', 'Edit'); await p.fill('#note', 'x'); await p.locator('#editor .main').click();
    await p.keyboard.press('Control+z');
    await p.alerts(); await p.at('2026-12-30T10:00');
    assert.deepEqual(await p.alerts(), []);
  }],
  ['an alert that Windows refuses is shown in the window', file(), async (p) => {
    await p.evaluate(() => { window.__failAlerts = true; });
    await p.at('2026-12-30T09:00');
    assert.match(await p.locator('#notice').textContent(), /alerts are off/);
    assert.equal((await p.seen('calls'))[0][0], 'show');
    await p.locator('#notice button').click();
    assert.ok(!await p.locator('#notice').isVisible());
  }],
  ['settings: language, hour, startup and test', file(), async (p) => {
    await p.locator('#settings').click();
    await p.fill('#hour', '20:30');
    await p.locator('#autostart').check();
    await p.locator('#test').click();
    assert.equal((await p.alerts()).length, 1);
    await p.selectOption('.base select', 'es');
    if (shots) await p.screenshot({ path: shots + '/settings-es.png' });
    await p.locator('#options .main').click();
    assert.equal(await p.locator('h2.late').textContent(), 'Atrasado');
    assert.equal(await p.seen('start'), true);
    assert.equal((await p.seen('tray')).quit, 'Salir');
    await p.at('2026-12-30T10:00');
    assert.deepEqual((await p.alerts()).map((a) => a.title), ['Buy food for dinner'], 'the one of the evening before');
    await p.at('2026-12-30T20:30');
    assert.equal((await p.alerts()).length, 2);
    const { settings } = await p.saved();
    assert.deepEqual([settings.lang, settings.hour], [undefined, '20:30']);
  }],
  ['the language that an old data file kept is still used, until another is chosen', file(undefined, { lang: 'es', askedStart: true }), async (p) => {
    assert.equal(await p.locator('#add').textContent(), 'Nueva');
    await p.locator('#settings').click();
    await p.selectOption('.base select', 'en');
    await p.reload();
    await p.locator('body[data-ready]').waitFor();
    assert.equal(await p.locator('#add').textContent(), 'New');
  }],
  ['settings: colors, without touching those with a meaning', file(), async (p) => {
    const css = (sel, prop = 'backgroundColor') => p.locator(sel).first().evaluate((e, k) => getComputedStyle(e)[k], prop);
    const ground = await css('body'), late = await css('h2.late', 'color');
    await p.locator('#settings').click();
    await p.locator('[data-kind=back] [title=plum]').click();
    await p.locator('[data-kind=accent] [title=amber]').click();
    if (shots) await p.screenshot({ path: shots + '/settings.png' });
    await p.locator('#options .main').click();
    assert.notEqual(await css('body'), ground);
    assert.deepEqual([await css('#add'), await css('h2.late', 'color')], ['rgb(241, 189, 78)', late]);
    if (shots) await p.screenshot({ path: shots + '/colors.png' });
    await p.reload();
    await p.locator('body[data-ready]').waitFor();
    assert.equal(await css('#add'), 'rgb(241, 189, 78)', 'it is remembered');
  }],
  ['a new version: asked once a day while the app is open; open its page, or skip it', { ...file(), __latest: 'v9.1.0' }, async (p) => {
    const update = p.locator('#update');
    await update.waitFor();
    assert.equal(await update.textContent(), 'New version 9.1.0');
    await p.at('2026-12-29T20:00');
    const asked = await p.seen('asked');
    assert.deepEqual([...new Set(asked)], ['https://api.github.com/repos/alejandrodeveloper7/DueTray/releases/latest']);
    await p.at('2026-12-30T12:01');
    assert.equal((await p.seen('asked')).length, asked.length + 1);
    await update.click();
    if (shots) await p.screenshot({ path: shots + '/update.png' });
    assert.match(await p.locator('.base-dialog li').first().textContent(), /^Quit DueTray/, 'closing the window would leave it running');
    await p.locator('.base-main').click();
    assert.equal(await p.seen('opened'), 'https://github.com/alejandrodeveloper7/DueTray/releases/latest');
    await update.click();
    await p.getByRole('button', { name: 'Skip this version' }).click();
    assert.ok(await update.isHidden());
  }],
  ['closing explains the tray only once', file(), async (p) => {
    await p.event('hidden'); await p.event('hidden');
    assert.deepEqual((await p.alerts()).map((a) => a.title), ['DueTray is still here']);
  }],
  ['language of the system', {}, async (p) => {
    assert.equal(await p.locator('#add').textContent(), 'Nueva');
  }, { locale: 'es-ES' }],
  ['copies: save, add and refuse other files', { ...file(), 'C:\\other.json': '{"a":1}' }, async (p) => {
    await p.locator('#settings').click();
    await p.next('C:\\copy'); await p.locator('#copy').click();
    await p.locator('#toast').getByText('Copy saved.').waitFor();
    await p.locator('#options .main').click();
    await p.act('Pick up the parcel', 'Done');
    await p.locator('#settings').click();
    await p.next('C:\\copy.json'); await p.locator('#paste').click();
    await p.locator('#toast').getByText('1 reminder added.').waitFor();
    await p.next('C:\\other.json'); await p.locator('#paste').click();
    await p.locator('#toast.err').waitFor();
  }],
  ['a damaged file opens the last backup', { 'reminders.json': '{"version":', 'backups/reminders-2026-01-01.json': file()['reminders.json'] }, async (p) => {
    assert.match(await p.toast(), /damaged/);
    assert.equal(await p.locator('.item').count(), 3);
  }],
  ['a file that cannot be read is never replaced', { ...file(), __locked: '1' }, async (p) => {
    assert.match(await p.toast(), /Could not read the file: file in use/);
    const before = await p.disk('reminders.json');
    await p.locator('.welcome button').first().click();
    await p.fill('#title', 'x'); await p.locator('#editor .main').click();
    await p.event('quit');
    assert.equal(await p.disk('reminders.json'), before);
  }],
  ['texts are never read as HTML', file([newReminder('errand', { title: '<img src=x>', note: '<i>n</i>' }, NOW)]), async (p) => {
    assert.equal(await p.locator('main img, main i').count(), 0);
    assert.deepEqual(await titles(p), ['<img src=x>']);
  }],
  ['narrow window', file(), async (p) => {
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('main').scrollWidth <= innerWidth));
    if (shots) await p.screenshot({ path: shots + '/narrow.png' });
  }, { width: 545, height: 700 }],
  ['500 reminders stay quick', file(Array.from({ length: 50 }, sample).flat().map((r, i) => ({ ...r, id: 'r' + i }))), async (p) => {
    const ms = await p.evaluate(() => { const b = document.querySelector('.ok'), t = performance.now(); b.click(); document.body.offsetHeight; return performance.now() - t; });
    assert.ok(ms < 400, `${ms} ms`);
  }],
];

let failed = 0;
const queue = all.filter(([name]) => name.includes(only));
async function worker() {
  for (let s; (s = queue.shift());) {
    const [name, files, run, options] = s, p = await app(files, options);
    try { await run(p); assert.deepEqual(p.errors, []); console.log('ok    ', name); } catch (e) {
      failed++;
      console.log('FAILED', name, '\n ', e.message.split('\n').slice(0, 12).join('\n  '), p.errors);
      await p.screenshot({ path: `/tmp/failed-${name.replace(/\W+/g, '-')}.png` });
    }
    await p.close();
  }
}
await Promise.all([worker(), worker(), worker()]);
await close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
