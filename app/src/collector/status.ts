import { db, getMeta } from '../db/db';
import type { ImportProgress, Status } from '../shared/messages';

export async function readStatus(historyGranted: boolean, tabsGranted = false): Promise<Status> {
  const [consent, progress, visits, sites, first, last] = await Promise.all([
    getMeta<boolean>('consent', false),
    getMeta<ImportProgress>('importProgress', { state: 'idle', processed: 0, total: 0 }),
    db.visits.count(),
    db.sites.count(),
    db.visits.orderBy('ts').first(),
    db.visits.orderBy('ts').last(),
  ]);
  return {
    consent,
    tracking: await getMeta<boolean>('tracking', false),
    paused: await getMeta<boolean>('paused', false),
    tabsGranted,
    historyGranted,
    progress,
    visits,
    sites,
    firstVisit: first?.ts ?? null,
    lastVisit: last?.ts ?? null,
  };
}
