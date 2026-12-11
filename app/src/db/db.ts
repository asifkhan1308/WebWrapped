import Dexie, { type Table } from 'dexie';

export interface Visit {
  visitId: string; // Chrome visitId — makes imports idempotent
  site: string; // registrable domain only
  ts: number; // ms epoch
  transition: string;
  urlHash: string; // salted hash, used only to mirror deletions
  isLocal: boolean;
  /** Content niche id from the page title (the title itself is never stored). */
  niche?: string;
}
export interface Site {
  domain: string;
  firstSeen: number;
  lastSeen: number;
  visitCount: number;
}
export interface Segment {
  id?: number;
  site: string;
  start: number;
  end: number;
  media: boolean;
}
export interface DailyStat {
  date: string; // YYYY-MM-DD local
  visits: number;
  uniqueSites: number;
}
export interface Snapshot {
  id?: number;
  createdAt: number;
  label: string;
  data: unknown; // frozen Wrapped
}
export interface Meta {
  key: string;
  value: unknown;
}

export class WebWrappedDB extends Dexie {
  visits!: Table<Visit, string>;
  sites!: Table<Site, string>;
  segments!: Table<Segment, number>;
  dailyStats!: Table<DailyStat, string>;
  meta!: Table<Meta, string>;
  snapshots!: Table<Snapshot, number>;

  constructor(name = 'webwrapped') {
    super(name);
    this.version(1).stores({
      visits: 'visitId, ts, site, urlHash',
      sites: 'domain, lastSeen, visitCount',
      segments: '++id, start, site',
      dailyStats: 'date',
      meta: 'key',
    });
    this.version(2).stores({ snapshots: '++id, createdAt' });
  }
}

export const db = new WebWrappedDB();

export async function getMeta<T>(key: string, fallback: T): Promise<T> {
  const row = await db.meta.get(key);
  return row ? (row.value as T) : fallback;
}
export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value });
}

/** Per-install random salt for URL hashes. Created on first use. */
export async function getSalt(): Promise<string> {
  const existing = await db.meta.get('salt');
  if (existing) return existing.value as string;
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const salt = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  await db.meta.put({ key: 'salt', value: salt });
  return salt;
}
