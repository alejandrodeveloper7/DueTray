// Invented reminders around 2026-12-29 for the scenarios and the README images.
import { newReminder } from '../../src/model.js';
import { serialize } from '../../src/store.js';

export const NOW = new Date(2026, 11, 29, 12, 0);
export const sample = () => [
  ['errand', { title: 'Pick up the parcel', date: '2026-12-28' }],
  ['errand', { title: 'Buy food for dinner', date: '2026-12-30', note: 'Bread, fruit and nuts' }],
  ['errand', { title: 'Dentist', date: '2027-01-08', time: '19:00' }],
  ['payment', { title: 'Gym', date: '2027-01-02', amount: 35 }],
  ['payment', { title: 'Music streaming', date: '2027-01-21', amount: 10.99 }],
  ['last', { title: 'Disk backup', date: '2026-09-16', every: 4 }],
  ['renewal', { title: 'Antivirus', date: '2027-07-25', amount: 59.9 }],
  ['renewal', { title: 'Website domain', date: '2027-11-24', amount: 12, cur: '$' }],
  ['renewal', { title: 'Driving licence', date: '2030-03-04', every: 10, warn: 90 }],
  ['expiry', { title: 'Registered trademark', date: '2033-10-23', every: 10, warn: 90 }],
].map(([kind, f]) => ({ ...newReminder(kind, f, NOW), id: f.title }));
export const file = (list = sample(), settings = { lang: 'en', askedStart: true }) => ({ 'reminders.json': serialize(list, settings) });
