import { db, getSalt, setMeta, type Visit } from '../db/db';
import { rebuildAggregates } from '../db/aggregate';
import { siteFromUrl } from '../shared/domain';
import { urlHash } from '../shared/hash';
import type { ImportProgress } from '../shared/messages';
import type { HistoryLike } from './types';
import { collectionPolicy } from './policy';
import { categorise } from '../categories/catalogue';
import { nicheOf } from '../analytics/niches';

const CHUNK = 200; // URLs per chunk
const MAX_URLS = 1_000_000;

export interface ImportOptions {
  days: number;
  /** Only count visits made on this device (Chrome 115+ `isLocal`). Default true. */
  thisDeviceOnly?: boolean;
  now?: number;
  onProgress?: (p: ImportProgress) => void;
}

/**
 * Import Chrome history for the last `days` days.
 * Idempotent: visits are keyed by Chrome's visitId, so re-running (or resuming
 * after the service worker is stopped) never creates duplicates.
 * Only the registrable domain is stored — never the URL or page title. When niches are on,
 * each title is turned into one niche id right here (see analytics/niches) and then dropped.
 */
export async function importHistory(history: HistoryLike, opts: ImportOptions): Promise<ImportProgress> {
  const now = opts.now ?? Date.now();
  const startTime = now - opts.days * 86_400_000;
  const localOnly = opts.thisDeviceOnly ?? true;
  const salt = await getSalt();
  const pol = await collectionPolicy();

  const report = async (p: ImportProgress) => {
    await setMeta('importProgress', p);
    opts.onProgress?.(p);
  };

  let progress: ImportProgress = { state: 'running', processed: 0, total: 0, startedAt: now };
  await report(progress);

  try {
    const items = await history.search({ text: '', startTime, endTime: now, maxResults: MAX_URLS });
    const urls = items.map((i) => i.url).filter((u): u is string => !!u);
    const titles = new Map(items.map((i) => [i.url, i.title]));
    progress = { ...progress, total: urls.length };
    await report(progress);

    for (let i = 0; i < urls.length; i += CHUNK) {
      const slice = urls.slice(i, i + CHUNK);
      const rows: Visit[] = [];

      await Promise.all(
        slice.map(async (url) => {
          const site = siteFromUrl(url);
          if (!site || pol.excluded.has(site)) return;
          const hash = await urlHash(salt, url);
          const niche = pol.niches ? nicheOf(titles.get(url), categorise(site)) : undefined;
          const visits = await history.getVisits({ url });
          for (const v of visits) {
            const ts = v.visitTime ?? 0;
            if (ts < startTime || ts > now) continue;
            if (localOnly && v.isLocal === false) continue;
            rows.push({
              visitId: String(v.visitId),
              site,
              ts,
              transition: v.transition,
              urlHash: hash,
              isLocal: v.isLocal !== false,
              ...(niche ? { niche } : {}),
            });
          }
        }),
      );

      await db.visits.bulkPut(rows);
      progress = { ...progress, processed: Math.min(i + CHUNK, urls.length) };
      await report(progress);
    }

    await rebuildAggregates();
    progress = { ...progress, state: 'done', processed: urls.length, finishedAt: Date.now() };
    await report(progress);
    return progress;
  } catch (e) {
    progress = { ...progress, state: 'error', error: e instanceof Error ? e.message : String(e) };
    await report(progress);
    return progress;
  }
}
