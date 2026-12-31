// Every text of the interface, in English and Spanish. Both languages must have the same keys (tests check it).
import { TEXTS as BASE } from './common/texts.js';
import { LANGS, textIn } from './common/core.js';

const s = (n) => n === 1 ? '' : 's';
export const TEXTS = {
  en: {
    add: 'New', undo: 'Undo', undoTip: 'Undo (Ctrl+Z). Redo with Ctrl+Y', newTip: 'New reminder (Ctrl+N)', tabs: 'Tabs',
    tabTip: 'Double-click to rename, drag to move', rename: 'Name of the tab', waiting: (n) => `${n} for today or late`,
    errand: 'Appointments and errands', renewal: 'Renewals', expiry: 'Expiry dates', payment: 'Payments', last: 'Last time done',
    late: 'Overdue', week: 'Next 7 days', month: 'Next 30 days', year: 'Less than a year', more: 'Later',
    today: 'Today', days: (n) => `day${s(n)}`, daysLate: (n) => `day${s(n)} late`, daysSince: (n) => `day${s(n)} since`,
    lastOn: (d) => `Last time: ${d}`, auto: 'automatic', limit: (x) => `alerts after ${x}`,
    each: (n, u) => n === 1 ? `every ${{ d: 'day', m: 'month', y: 'year' }[u]}` : `every ${n} ${{ d: 'days', m: 'months', y: 'years' }[u]}`,
    span: (n, u) => `${n} ${{ d: 'day', m: 'month', y: 'year' }[u]}${s(n)}`,
    perMonth: 'a month', perYear: 'a year', none: 'Nothing here.',
    done: 'Done', doneToday: 'Done today', toTomorrow: 'Move to tomorrow', edit: 'Edit',

    welcome: 'What do you not want to forget?', welcomeText: 'Add your first reminder. DueTray waits next to the clock and alerts you when it is time.',
    errandHint: 'The dentist on Friday at 7, or buying a present. Once done, it leaves the list.',
    renewalHint: 'Insurance, a web domain, the driving licence. When you renew it, it moves to the next date.',
    expiryHint: 'A warranty, a trademark, a medicine. Alerts with time to spare.',
    paymentHint: 'The gym or a subscription. See what everything costs per month and per year.',
    lastHint: 'The last backup or oil change. Counts the days, and alerts if you set a limit.',

    newTitle: 'New reminder', editTitle: 'Edit reminder', title: 'Title', kind: 'Type', date: 'Date', lastDate: 'Last time', time: 'Time (optional)',
    repeats: 'Repeats every (empty = no)', alertAfter: 'Alert after (empty = never)', amount: 'Amount (optional)', firstAlert: 'First alert',
    sameDay: 'The same day', before: (n) => `${n} day${s(n)} before`, autoLabel: 'Charged or renewed by itself. It alerts, and moves to the next date without marking it',
    note: 'Note', d: 'days', m: 'months', y: 'years', unit: 'Unit', currency: 'Currency',
    'base.keep': (exe) => ['Quit DueTray: right-click its icon next to the clock. Closing the window is not enough.', 'Download the new version and unzip it.', `Put the new ${exe} in the place of the old one.`], // instead of the text of the common base
    'base.keepData': (folder) => `Your reminders and settings are in the "${folder}" folder, next to the app. Leave it where it is.`,
    save: 'Save', cancel: 'Cancel', remove: 'Delete', close: 'Close', nextTitle: (x) => `Done: ${x}`, nextOn: 'Next date', stop: 'It does not repeat any more',

    alertHour: 'Time of the alerts', alertHourHint: 'Appointments with a time also alert one hour before.',
    autostart: 'Start with Windows, in the tray', testAlert: 'Try an alert', saveCopy: 'Save a copy…', addCopy: 'Add from a copy…',
    askStart: 'DueTray can only alert you while it is running. Start it with Windows?', yesStart: 'Start with Windows', notNow: 'Not now',

    saved: 'Saved', isDone: (x) => `Done: ${x}`, nextIs: (x, d) => `${x}: next on ${d}`, removed: (x) => `Deleted: ${x}`, moved: (x) => `Tomorrow: ${x}`, undone: 'Undone',
    copySaved: 'Copy saved.', copyAdded: (n) => `${n} reminder${s(n)} added.`, copyBad: 'That is not a DueTray file.',
    saveFailed: (e) => `Could not save: ${e}`, readFailed: (e) => `Could not read the file: ${e}. Nothing will be saved until you open the app again.`,
    restored: 'The data file was damaged. The last backup was opened, and the damaged file was kept.',
    damaged: 'The data file was damaged and there is no backup. It was kept next to the new one.',
    alertFailed: (e) => `Windows did not show the alert: ${e}`, startFailed: (e) => `Could not change the start with Windows: ${e}`,

    alertDue: (d, time) => time ? `${d}, ${time}` : d, alertToday: (time) => time ? `Today at ${time}` : 'Today', alertTomorrow: (time) => time ? `Tomorrow at ${time}` : 'Tomorrow',
    alertLate: (n) => `${n} day${s(n)} late`, alertLast: (n) => n ? `Last done ${n} day${s(n)} ago` : 'Done today', alertMany: (n) => `${n} reminders`,
    remindTomorrow: 'Remind me tomorrow', testTitle: 'This is how DueTray alerts you', testBody: 'The buttons work without opening the app.',
    trayHintTitle: 'DueTray is still here', trayHintBody: 'It alerts you from the tray, next to the clock. To close it, right-click its icon.',
    openApp: 'Open DueTray', quitApp: 'Quit', trayTip: (late, now) => `DueTray${late ? ` · ${late} overdue` : ''}${now ? ` · ${now} today` : ''}`,
  },
  es: {
    add: 'Nueva', undo: 'Deshacer', undoTip: 'Deshacer (Ctrl+Z). Rehacer con Ctrl+Y', newTip: 'Nueva alarma (Ctrl+N)', tabs: 'Pestañas',
    tabTip: 'Doble clic para cambiar el nombre, arrastra para mover', rename: 'Nombre de la pestaña', waiting: (n) => `${n} para hoy o con retraso`,
    errand: 'Citas y recados', renewal: 'Renovaciones', expiry: 'Caducidades', payment: 'Pagos', last: 'Última vez hecho',
    late: 'Atrasado', week: 'Próximos 7 días', month: 'Próximos 30 días', year: 'Menos de un año', more: 'Más adelante',
    today: 'Hoy', days: (n) => `día${s(n)}`, daysLate: (n) => `día${s(n)} de retraso`, daysSince: (n) => `día${s(n)} desde`,
    lastOn: (d) => `Última vez: ${d}`, auto: 'automático', limit: (x) => `avisa a los ${x}`,
    each: (n, u) => n === 1 ? `cada ${{ d: 'día', m: 'mes', y: 'año' }[u]}` : `cada ${n} ${{ d: 'días', m: 'meses', y: 'años' }[u]}`,
    span: (n, u) => `${n} ${n === 1 ? { d: 'día', m: 'mes', y: 'año' }[u] : { d: 'días', m: 'meses', y: 'años' }[u]}`,
    perMonth: 'al mes', perYear: 'al año', none: 'Nada por aquí.',
    done: 'Hecho', doneToday: 'Hecho hoy', toTomorrow: 'Pasar a mañana', edit: 'Editar',

    welcome: '¿Qué no quieres olvidar?', welcomeText: 'Añade tu primera alarma. DueTray espera junto al reloj y te avisa cuando toca.',
    errandHint: 'El dentista el viernes a las 7 o comprar un regalo. Al hacerlo, sale de la lista.',
    renewalHint: 'Un seguro, un dominio web, el carnet de conducir. Al renovarlo, pasa a la siguiente fecha.',
    expiryHint: 'Una garantía, una marca, un medicamento. Avisa con margen.',
    paymentHint: 'El gimnasio o una suscripción. Verás cuánto cuesta todo al mes y al año.',
    lastHint: 'La última copia de seguridad o cambio de aceite. Cuenta los días y avisa si pones un límite.',

    newTitle: 'Nueva alarma', editTitle: 'Editar alarma', title: 'Título', kind: 'Tipo', date: 'Fecha', lastDate: 'Última vez', time: 'Hora (opcional)',
    repeats: 'Se repite cada (vacío = no)', alertAfter: 'Avisar pasados (vacío = nunca)', amount: 'Importe (opcional)', firstAlert: 'Primer aviso',
    sameDay: 'El mismo día', before: (n) => `${n} día${s(n)} antes`, autoLabel: 'Se cobra o renueva solo. Avisa y pasa a la siguiente fecha sin tener que marcarlo',
    note: 'Nota', d: 'días', m: 'meses', y: 'años', unit: 'Unidad', currency: 'Moneda',
    'base.keep': (exe) => ['Sal de DueTray: clic derecho en su icono, junto al reloj. Cerrar la ventana no basta.', 'Descarga la versión nueva y descomprímela.', `Pon el ${exe} nuevo en el lugar del antiguo.`],
    'base.keepData': (folder) => `Tus alarmas y tus ajustes están en la carpeta "${folder}", junto a la app. Déjala donde está.`,
    save: 'Guardar', cancel: 'Cancelar', remove: 'Borrar', close: 'Cerrar', nextTitle: (x) => `Hecho: ${x}`, nextOn: 'Siguiente fecha', stop: 'Ya no se repite',

    alertHour: 'Hora de los avisos', alertHourHint: 'Las citas con hora avisan también una hora antes.',
    autostart: 'Arrancar con Windows, junto al reloj', testAlert: 'Probar un aviso', saveCopy: 'Guardar una copia…', addCopy: 'Añadir desde una copia…',
    askStart: 'DueTray solo puede avisarte mientras está en marcha. ¿Que arranque con Windows?', yesStart: 'Arrancar con Windows', notNow: 'Ahora no',

    saved: 'Guardado', isDone: (x) => `Hecho: ${x}`, nextIs: (x, d) => `${x}: la próxima, ${d}`, removed: (x) => `Borrado: ${x}`, moved: (x) => `Mañana: ${x}`, undone: 'Deshecho',
    copySaved: 'Copia guardada.', copyAdded: (n) => n === 1 ? '1 alarma añadida.' : `${n} alarmas añadidas.`, copyBad: 'Ese archivo no es de DueTray.',
    saveFailed: (e) => `No se pudo guardar: ${e}`, readFailed: (e) => `No se pudo leer el archivo: ${e}. No se guardará nada hasta que vuelvas a abrir la app.`,
    restored: 'El archivo de datos estaba dañado. Se ha abierto la última copia de seguridad y se conserva el dañado.',
    damaged: 'El archivo de datos estaba dañado y no hay copia de seguridad. Se conserva junto al nuevo.',
    alertFailed: (e) => `Windows no ha mostrado el aviso: ${e}`, startFailed: (e) => `No se pudo cambiar el arranque con Windows: ${e}`,

    alertDue: (d, time) => time ? `${d}, ${time}` : d, alertToday: (time) => time ? `Hoy a las ${time}` : 'Hoy', alertTomorrow: (time) => time ? `Mañana a las ${time}` : 'Mañana',
    alertLate: (n) => `${n} día${s(n)} de retraso`, alertLast: (n) => n ? `Hecho por última vez hace ${n} día${s(n)}` : 'Hecho hoy', alertMany: (n) => `${n} alarmas`,
    remindTomorrow: 'Recordar mañana', testTitle: 'Así te avisa DueTray', testBody: 'Los botones funcionan sin abrir la app.',
    trayHintTitle: 'DueTray sigue aquí', trayHintBody: 'Te avisa desde la bandeja, junto al reloj. Para cerrarla, clic derecho en su icono.',
    openApp: 'Abrir DueTray', quitApp: 'Salir', trayTip: (late, now) => `DueTray${late ? ` · ${late} con retraso` : ''}${now ? ` · ${now} hoy` : ''}`,
  },
};

let lang = 'en';
export const getLang = () => lang;
export const setLang = (l) => { lang = Object.hasOwn(LANGS, l) ? l : 'en'; };
/** Text in the current language, of the app or of the common base. Keys with arguments are functions. */
export const t = (key, ...args) => textIn([TEXTS, BASE], lang, key, ...args);
