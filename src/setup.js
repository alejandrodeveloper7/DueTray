// Joins the common base (src/common) with this app.
import { createBase } from './common/base.js';
import * as io from './io.js';
import { TEXTS, setLang } from './i18n.js';

export const REPO = 'alejandrodeveloper7/DueTray';
/** Variables of styles.css that follow the background color. */
const GREYS = 'bg bar row hover edge dim'.split(' ');

/**
 * Settings, language and colors. `oldLang` is the language that the data file kept until 0.2: it is used while there are no settings yet.
 * `onChange(name)` runs when the person changes the language or a color.
 */
export async function startBase({ oldLang, onChange }) {
  const key = 'duetray.settings';
  if (oldLang && !localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ lang: oldLang }));
  const base = createBase({
    app: 'DueTray', repo: REPO, texts: TEXTS, greys: GREYS, lift: 0.05, version: await io.appVersion().catch(() => ''), openUrl: io.openUrl,
    onChange: (name) => { setLang(base.lang()); onChange(name); },
  });
  setLang(base.lang());
  return base;
}
