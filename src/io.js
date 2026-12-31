// The only module that knows about Tauri. In a plain browser (development) data goes to localStorage and copies are downloads.
const T = window.__TAURI__;
export const IS_TAURI = !!(T && T.core);
const inv = (cmd, args) => T.core.invoke(cmd, args);
const COPY = [{ name: 'DueTray', extensions: ['json'] }];

/** Files of the data folder, by name relative to it. */
export const files = IS_TAURI ? {
  read: (name) => inv('read_data', { name }),
  write: (name, text) => inv('write_data', { name, text }),
  list: (folder) => inv('list_data', { folder }),
  remove: (name) => inv('remove_data', { name }),
} : {
  read: async (name) => localStorage.getItem(name),
  write: async (name, text) => localStorage.setItem(name, text),
  list: async (folder) => Object.keys(localStorage).filter((k) => k.startsWith(folder + '/')).map((k) => k.slice(folder.length + 1)),
  remove: async (name) => localStorage.removeItem(name),
};

/** Ask where and save a text. → false when cancelled. */
export async function saveCopy(name, text) {
  if (IS_TAURI) {
    const path = await T.dialog.save({ defaultPath: name, filters: COPY });
    if (!path) return false;
    await inv('write_copy', { path: /\.json$/i.test(path) ? path : path + '.json', text });
    return true;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text])); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return true;
}
/** Ask for a file and read it. → text, or null when cancelled. */
export async function openCopy() {
  if (IS_TAURI) {
    const path = await T.dialog.open({ multiple: false, filters: COPY });
    return path ? inv('read_copy', { path }) : null;
  }
  return new Promise((done) => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.json';
    input.onchange = () => done(input.files[0].text()); input.oncancel = () => done(null);
    input.click();
  });
}

export const appVersion = async () => (IS_TAURI ? T.app.getVersion() : '');
/** Open a page of this app's repository in the browser. */
export async function openUrl(url) {
  if (IS_TAURI) return inv('open_url', { url });
  window.open(url, '_blank', 'noopener');
}

/** Events of the native side: tick, hidden, quit, and alert with { id, action }. */
export function on(event, fn) {
  if (IS_TAURI) return T.event.listen(event, (e) => fn(e.payload));
  if (event === 'tick') setInterval(fn, 15000);
  if (event === 'quit') window.addEventListener('pagehide', fn);
}
/** What only Windows can do. In a browser these do nothing. */
const only = (cmd) => async (args) => IS_TAURI ? inv(cmd, args) : undefined;
export const native = {
  notify: only('notify'),             // { id, title, body, buttons: [{ label, action }], stay }
  setTray: only('set_tray'),          // { open, quit, tooltip }
  getAutostart: only('get_autostart'),
  setAutostart: only('set_autostart'), // { enabled }
  show: only('show_window'),
  quit: only('quit_app'),
};
