import { db, type DailyStat, type Site } from './db';

export function localDate(ts: number): string {
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Rebuild sites + dailyStats from raw visits. Simple and always correct; fast enough for ~13 months of history. */
export async function rebuildAggregates(): Promise<void> {
  const sites = new Map<string, Site>();
  const days = new Map<string, { visits: number; sites: Set<string> }>();

  await db.visits.each((v) => {
    const s = sites.get(v.site);
    if (s) {
      s.visitCount++;
      if (v.ts < s.firstSeen) s.firstSeen = v.ts;
      if (v.ts > s.lastSeen) s.lastSeen = v.ts;
    } else {
      sites.set(v.site, { domain: v.site, firstSeen: v.ts, lastSeen: v.ts, visitCount: 1 });
    }
    const date = localDate(v.ts);
    const d = days.get(date) ?? { visits: 0, sites: new Set<string>() };
    d.visits++;
    d.sites.add(v.site);
    days.set(date, d);
  });

  const dailyRows: DailyStat[] = [...days].map(([date, d]) => ({
    date,
    visits: d.visits,
    uniqueSites: d.sites.size,
  }));

  await db.transaction('rw', db.sites, db.dailyStats, async () => {
    await db.sites.clear();
    await db.dailyStats.clear();
    await db.sites.bulkPut([...sites.values()]);
    await db.dailyStats.bulkPut(dailyRows);
  });
}
