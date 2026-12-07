import { db } from '../src/db/db';
import { importHistory } from '../src/collector/importer';
import { applyVisitRemoved, recordLiveVisit } from '../src/collector/live';
import type { HistoryLike } from '../src/collector/types';

const NOW = new Date('2026-12-05T12:00:00Z').getTime();
const DAY = 86_400_000;

function fakeHistory(): HistoryLike {
  const data: Record<string, { visitId: string; visitTime: number; transition: string; isLocal?: boolean }[]> = {
    'https://www.figma.com/file/secret-id?q=1': [
      { visitId: '1', visitTime: NOW - DAY, transition: 'typed', isLocal: true },
      { visitId: '2', visitTime: NOW - 2 * DAY, transition: 'link', isLocal: true },
    ],
    'https://github.com/a/b': [{ visitId: '3', visitTime: NOW - 3 * DAY, transition: 'link', isLocal: true }],
    'https://phone-only.com/': [{ visitId: '4', visitTime: NOW - DAY, transition: 'link', isLocal: false }],
    'https://old.com/': [{ visitId: '5', visitTime: NOW - 200 * DAY, transition: 'link', isLocal: true }],
    'chrome://settings/': [{ visitId: '6', visitTime: NOW - DAY, transition: 'typed', isLocal: true }],
  };
  return {
    search: async () => Object.keys(data).map((url) => ({ url })),
    getVisits: async ({ url }) => data[url] ?? [],
  };
}

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) await t.clear();
  });
});

describe('importHistory', () => {
  it('stores domains only, skips other devices, internal pages and out-of-range visits', async () => {
    const res = await importHistory(fakeHistory(), { days: 90, now: NOW });
    expect(res.state).toBe('done');
    const visits = await db.visits.toArray();
    expect(visits.map((v) => v.site).sort()).toEqual(['figma.com', 'figma.com', 'github.com']);
    expect(JSON.stringify(visits)).not.toContain('secret-id');
    expect((await db.sites.get('figma.com'))?.visitCount).toBe(2);
    expect(await db.dailyStats.count()).toBe(3);
  });

  it('is idempotent — running twice creates no duplicates', async () => {
    await importHistory(fakeHistory(), { days: 90, now: NOW });
    await importHistory(fakeHistory(), { days: 90, now: NOW });
    expect(await db.visits.count()).toBe(3);
  });

  it('can include other devices when asked', async () => {
    await importHistory(fakeHistory(), { days: 90, now: NOW, thisDeviceOnly: false });
    expect(await db.visits.count()).toBe(4);
  });
});

describe('deletion mirror', () => {
  it('removes only the deleted URL, and recomputes sites', async () => {
    await importHistory(fakeHistory(), { days: 90, now: NOW });
    await applyVisitRemoved({ allHistory: false, urls: ['https://github.com/a/b'] });
    expect(await db.visits.count()).toBe(2);
    expect(await db.sites.get('github.com')).toBeUndefined();
    expect(await db.sites.get('figma.com')).toBeDefined();
  });
  it('clears everything when all history is cleared', async () => {
    await importHistory(fakeHistory(), { days: 90, now: NOW });
    await applyVisitRemoved({ allHistory: true });
    expect(await db.visits.count()).toBe(0);
    expect(await db.sites.count()).toBe(0);
  });
});

describe('recordLiveVisit', () => {
  it('records the latest visit as a domain only', async () => {
    const ok = await recordLiveVisit(fakeHistory(), 'https://www.figma.com/file/secret-id?q=1');
    expect(ok).toBe(true);
    const [v] = await db.visits.toArray();
    expect(v!.site).toBe("figma.com");
    expect(await recordLiveVisit(fakeHistory(), 'chrome://settings/')).toBe(false);
  });
});
