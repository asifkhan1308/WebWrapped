import Dexie, { type Table } from 'dexie';
import { DEFAULT_SETTINGS, type Settings } from '@core/analytics/types';
import type { Rec } from './import/parse';

/** Kept only when the person turns off "forget when I close this tab". */
class SiteDB extends Dexie {
  visits!: Table<Rec & { id?: number }, number>;
  meta!: Table<{ key: string; value: unknown }, string>;
  constructor() {
    super('webwrapped-site');
    this.version(1).stores({ visits: '++id, ts, site', meta: 'key' });
  }
}
let db: SiteDB | null = null;
const open = () => { try { return (db ??= new SiteDB()); } catch { return null; } };

export interface Saved { records: Rec[]; settings: Settings; kind: string }
export async function loadSaved(): Promise<Saved | null> {
  try {
    const d = open();
    if (!d) return null;
    const records = await d.visits.orderBy('ts').toArray();
    if (!records.length) return null;
    const settings = ((await d.meta.get('settings'))?.value as Settings) ?? DEFAULT_SETTINGS;
    const kind = ((await d.meta.get('kind'))?.value as string) ?? 'Saved import';
    return { records: records.map(({ id: _i, ...r }) => r), settings: { ...DEFAULT_SETTINGS, ...settings }, kind };
  } catch { return null; }
}
export async function save(records: Rec[], settings: Settings, kind: string) {
  try {
    const d = open();
    if (!d) return;
    await d.transaction('rw', d.visits, d.meta, async () => {
      await d.visits.clear();
      await d.visits.bulkAdd(records);
      await d.meta.put({ key: 'settings', value: settings });
      await d.meta.put({ key: 'kind', value: kind });
    });
  } catch { /* storage can be unavailable; the app still works in memory */ }
}
export async function saveSettings(settings: Settings) {
  try { const d = open(); if (d && (await d.visits.count())) await d.meta.put({ key: 'settings', value: settings }); } catch { /* ignore */ }
}
export async function wipe() {
  try { const d = open(); if (d) { await d.visits.clear(); await d.meta.clear(); } } catch { /* ignore */ }
}
