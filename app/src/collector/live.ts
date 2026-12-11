import { db, getSalt } from '../db/db';
import { siteFromUrl } from '../shared/domain';
import { urlHash } from '../shared/hash';
import { rebuildAggregates } from '../db/aggregate';
import type { HistoryLike } from './types';
import { collectionPolicy } from './policy';
import { categorise } from '../categories/catalogue';
import { nicheOf } from '../analytics/niches';

/** Record one live visit reported by history.onVisited. */
export async function recordLiveVisit(history: HistoryLike, url: string, title?: string): Promise<boolean> {
  const site = siteFromUrl(url);
  if (!site) return false;
  const pol = await collectionPolicy();
  if (pol.paused || pol.excluded.has(site)) return false;
  const visits = await history.getVisits({ url });
  const latest = visits[visits.length - 1];
  if (!latest || latest.isLocal === false) return false;
  await db.visits.put({
    visitId: String(latest.visitId),
    site,
    ts: latest.visitTime ?? Date.now(),
    transition: latest.transition,
    urlHash: await urlHash(await getSalt(), url),
    isLocal: true,
    ...(pol.niches ? (() => { const n = nicheOf(title, categorise(site)); return n ? { niche: n } : {}; })() : {}),
  });
  return true;
}

/** Mirror history.onVisitRemoved so deleting from Chrome also deletes from WebWrapped. */
export async function applyVisitRemoved(removed: { allHistory: boolean; urls?: string[] }): Promise<void> {
  if (removed.allHistory) {
    await db.transaction('rw', db.visits, db.sites, db.dailyStats, db.segments, async () => {
      await db.visits.clear();
      await db.sites.clear();
      await db.dailyStats.clear();
      await db.segments.clear();
    });
    return;
  }
  const salt = await getSalt();
  const hashes = await Promise.all((removed.urls ?? []).map((u) => urlHash(salt, u)));
  if (!hashes.length) return;
  await db.visits.where('urlHash').anyOf(hashes).delete();
  await rebuildAggregates();
}

/** Delete everything WebWrapped has stored. */
export async function wipeAll(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) await t.clear();
  });
}
