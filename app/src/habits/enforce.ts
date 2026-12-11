import { db, getMeta, setMeta } from '../db/db';
import { siteFromUrl } from '../shared/domain';
import { blockedNow, dayStart, DEFAULT_HABITS, matchBlocked, PASS_MS, tidy, todayCounts, type BlockReason, type Habits } from './habits';

/** Runs in the background worker only. */
export const getHabits = async (): Promise<Habits> => ({ ...DEFAULT_HABITS, ...(await getMeta<Partial<Habits>>('habits', {})) });
export const saveHabits = (h: Habits) => setMeta('habits', h);

/** Blocking works by sending tabs to the block page, so it needs only the optional tabs permission. */
export const canBlock = () => chrome.permissions.contains({ permissions: ['tabs'] }).catch(() => false);

async function countsToday(now: number) {
  const visits = await db.visits.where('ts').aboveOrEqual(dayStart(now)).toArray();
  return todayCounts(visits, now);
}

/** Recompute what is blocked, update Chrome's blocking rules and the toolbar badge. */
export async function syncHabits(now = Date.now()): Promise<Map<string, BlockReason>> {
  const h = tidy(await getHabits(), now);
  await saveHabits(h);
  const counts = await countsToday(now);
  const blocked = blockedNow(h, counts, now);


  // badge: minutes left in a focus session, otherwise how many caps are already used up
  const over = h.limits.filter((l) => (counts.get(l.site) ?? 0) >= l.max).length;
  const text = h.focus ? `${Math.max(1, Math.ceil((h.focus.until - now) / 60_000))}m` : over ? String(over) : '';
  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color: h.focus ? '#7a2bff' : '#ff3d9a' });
  return blocked;
}

/** When a tab lands on a blocked site, send it to the block page instead. */
export async function onTabUrl(tabId: number, url: string, known?: Map<string, BlockReason>) {
  if (!/^https?:/i.test(url)) return;
  const site = siteFromUrl(url);
  if (!site) return;
  const blocked = known ?? await syncHabits();
  const hit = matchBlocked(site, blocked);
  if (!hit) return;
  const h = await getHabits();
  const last = h.stops[h.stops.length - 1];
  if (!last || last.site !== hit || Date.now() - last.ts > 5000) { h.stops.push({ site: hit, ts: Date.now() }); await saveHabits(h); }
  // the original address rides in the fragment so "let me in" can return to it; it is never stored
  const page = chrome.runtime.getURL(`/blocked.html?site=${encodeURIComponent(hit)}&why=${blocked.get(hit)}#${encodeURIComponent(url)}`);
  await chrome.tabs.update(tabId, { url: page });
}

/** True when this address is on a site that blocking is stopping right now. */
export async function wasStopped(url: string): Promise<boolean> {
  if (!/^https?:/i.test(url) || !(await canBlock())) return false;
  const site = siteFromUrl(url);
  return !!site && matchBlocked(site, await syncHabits()) !== null;
}

export async function givePass(site: string, now = Date.now()) {
  const h = await getHabits();
  h.passes[site] = now + PASS_MS;
  h.caves.push({ site, ts: now });
  await saveHabits(h);
  await syncHabits(now);
}
export async function startFocus(minutes: number, sites: string[], now = Date.now()) {
  const h = await getHabits();
  h.focus = { until: now + minutes * 60_000, sites, minutes };
  await saveHabits(h);
  await sweepTabs(await syncHabits(now));
}
/** Send tabs already open on a newly blocked site to the block page. */
export async function sweepTabs(blocked?: Map<string, BlockReason>) {
  if (!(await canBlock())) return;
  const b = blocked ?? await syncHabits();
  if (!b.size) return;
  for (const t of await chrome.tabs.query({})) if (t.id !== undefined && t.url && !t.incognito) await onTabUrl(t.id, t.url, b);
}
export async function stopFocus() {
  const h = await getHabits();
  h.focus = null;
  await saveHabits(h);
  await syncHabits();
}
