// Keeps the data in one file, with a copy per day. `files` = { read(name) → text | null, write(name, text), list(folder) → names, remove(name) }.
import { VERSION, dayOf, normalize } from './model.js';

export const DATA = 'reminders.json';
export const BACKUPS = 'backups';
export const KEEP = 14;

const parse = (text) => { try { return JSON.parse(text.replace(/^\ufeff/, '')); } catch { return null; } };
/** Text of a data file. Settings travel with it, and are ignored when the file is added to another copy. */
export const serialize = (list, settings) => JSON.stringify({ app: 'DueTray', version: VERSION, reminders: list, settings }, null, 1);
/** → { list, settings } or null when the text is not a DueTray file. */
export function deserialize(text) {
  const raw = parse(text), list = normalize(raw, new Date());
  return list && { list, settings: raw.settings && typeof raw.settings === 'object' ? raw.settings : {} };
}

export function createStore(files, { delay = 300, today = () => dayOf(new Date()), onError = () => {} } = {}) {
  let pending = null, timer = 0, writing = Promise.resolve(), saved = null, backedUp = null;
  const newestFirst = async () => (await files.list(BACKUPS)).filter((n) => /^reminders-\d{4}-\d\d-\d\d\.json$/.test(n)).sort().reverse();

  /** Before the first save of a day, keep the file as it was. */
  async function backup() {
    const day = today();
    if (backedUp === day) return;
    const names = await newestFirst();
    if (saved && !names.includes(`reminders-${day}.json`)) {
      await files.write(`${BACKUPS}/reminders-${day}.json`, saved);
      for (const n of names.slice(KEEP - 1)) await files.remove(`${BACKUPS}/${n}`);
    }
    backedUp = day;
  }

  async function write() {
    clearTimeout(timer);
    if (pending === null) return true;
    const text = pending;
    pending = null;
    if (text === saved) return true;
    try {
      await backup();
      await files.write(DATA, text);
      saved = text;
      return true;
    } catch (e) {
      pending ??= text; // tried again with the next change, and before closing
      onError(e);
      return false;
    }
  }
  const flush = () => (writing = writing.then(write));

  return {
    /** → { list, settings, problem }. list is null the first time; problem is 'restored' or 'damaged' when the file was bad. */
    async load() {
      const text = await files.read(DATA);
      if (text === null) return { list: null, settings: {}, problem: null };
      const good = deserialize(text);
      if (good) { saved = text; return { ...good, problem: null }; }
      await files.write(`reminders-damaged-${Date.now()}.json`, text);
      for (const n of await newestFirst()) {
        const old = deserialize(await files.read(`${BACKUPS}/${n}`) ?? '');
        if (old) return { ...old, problem: 'restored' };
      }
      return { list: null, settings: {}, problem: 'damaged' };
    },
    save(list, settings) { pending = serialize(list, settings); clearTimeout(timer); timer = setTimeout(flush, delay); },
    flush,
  };
}
