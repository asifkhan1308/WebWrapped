import { db, type Segment } from '../db/db';
import { siteFromUrl } from '../shared/domain';
import { collectionPolicy } from './policy';

export const TICK_MS = 60_000;
/** Start of the local clock hour (not UTC — some zones are offset by 30 or 45 minutes). */
const hourOf = (ts: number) => new Date(ts).setMinutes(0, 0, 0);
const MERGE_GAP = 90_000;

export interface TickInput {
  now: number;
  idle: 'active' | 'idle' | 'locked';
  windowFocused: boolean;
  url?: string;
  audible?: boolean;
}

/**
 * Called once a minute by an alarm. Counts a minute only when the user is
 * active (not idle/locked), the Chrome window is focused, and the tab is a real
 * website. State lives in IndexedDB, never in memory (the service worker is ephemeral).
 * Consecutive minutes on one site merge into a single segment; segments never
 * span an hour boundary so hourly charts stay exact.
 */
export async function recordTick(t: TickInput): Promise<boolean> {
  if (t.idle !== 'active' || !t.windowFocused || !t.url) return false;
  const site = siteFromUrl(t.url);
  if (!site) return false;
  const pol = await collectionPolicy();
  if (pol.paused || pol.excluded.has(site)) return false;

  const start = t.now - TICK_MS;
  const media = !!t.audible;
  const last = await db.segments.orderBy('start').last();
  const sameHour = !!last && hourOf(last.start) === hourOf(t.now) && hourOf(last.end) === hourOf(t.now);
  if (last && sameHour && last.site === site && last.media === media && start - last.end <= MERGE_GAP && last.end <= t.now) {
    await db.segments.update(last.id!, { end: t.now });
  } else {
    const seg: Segment = { site, start, end: t.now, media };
    await db.segments.add(seg);
  }
  return true;
}
