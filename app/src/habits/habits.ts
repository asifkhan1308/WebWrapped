import { categorise, type Category } from '../categories/catalogue';

/**
 * Habits: daily caps per site, a streak for days kept under them, and an optional focus mode
 * that blocks sites. Everything is counted in page visits (page loads), never time, and
 * everything stays on this computer.
 */
export interface Limit { site: string; max: number; since: number }
export interface Habits {
  limits: Limit[];
  /** Block a capped site for the rest of the day once its cap is reached. */
  blockOnLimit: boolean;
  /** Sites blocked at all times while focus mode is on. */
  always: string[];
  /** A running focus session: these sites are blocked until `until`. */
  focus: { until: number; sites: string[]; minutes: number } | null;
  /** "Let me in for 5 minutes": site → time the pass ends. */
  passes: Record<string, number>;
  /** Every time the user took a pass, for the "caved" count. */
  caves: { site: string; ts: number }[];
  /** Every time a blocked site was stopped. */
  stops: { site: string; ts: number }[];
}
export const DEFAULT_HABITS: Habits = { limits: [], blockOnLimit: false, always: [], focus: null, passes: {}, caves: [], stops: [] };

/** Categories that usually eat time; suggestions come from these. */
export const DISTRACTING: ReadonlySet<Category> = new Set<Category>(['Social', 'Entertainment', 'Gaming', 'Shopping', 'News']);
export const PASS_MS = 5 * 60_000;
const DAY = 86_400_000;

export const dayStart = (ts: number) => new Date(ts).setHours(0, 0, 0, 0);
export const dayKey = (ts: number) => { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

type V = { site: string; ts: number };

/** Visits per site since the start of today. */
export function todayCounts(visits: V[], now: number): Map<string, number> {
  const start = dayStart(now);
  const m = new Map<string, number>();
  for (const v of visits) if (v.ts >= start && v.ts <= now) m.set(v.site, (m.get(v.site) ?? 0) + 1);
  return m;
}

export interface Suggestion { site: string; category: Category; avg: number; peak: number; days: number; suggested: number }

/**
 * Caps suggested from the last 30 days: for each distracting site visited on at least 5 days,
 * the average per active day, cut by about 30%. Real numbers only.
 */
export function suggestLimits(visits: V[], now: number, overrides: Record<string, Category> = {}, existing: string[] = []): Suggestion[] {
  const from = dayStart(now) - 30 * DAY;
  const per = new Map<string, Map<string, number>>();
  for (const v of visits) {
    if (v.ts < from || v.ts >= dayStart(now)) continue;
    let m = per.get(v.site);
    if (!m) per.set(v.site, (m = new Map()));
    const k = dayKey(v.ts);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  const out: Suggestion[] = [];
  for (const [site, days] of per) {
    const category = categorise(site, overrides);
    if (!DISTRACTING.has(category) || existing.includes(site) || days.size < 5) continue;
    const counts = [...days.values()];
    const avg = counts.reduce((a, b) => a + b, 0) / counts.length;
    if (avg < 4) continue;
    out.push({ site, category, avg, peak: Math.max(...counts), days: days.size, suggested: Math.max(3, Math.round(avg * 0.7)) });
  }
  return out.sort((a, b) => b.avg * b.days - a.avg * a.days).slice(0, 6);
}

/**
 * Streak: consecutive days, ending yesterday (plus today if still under), on which every capped
 * site stayed at or under its cap. Days before a cap existed don't count against it.
 */
export function streak(visits: V[], limits: Limit[], now: number): { days: number; today: boolean } {
  if (!limits.length) return { days: 0, today: false };
  const perDay = new Map<string, Map<string, number>>();
  for (const v of visits) {
    if (!limits.some((l) => l.site === v.site)) continue;
    const k = dayKey(v.ts);
    let m = perDay.get(k);
    if (!m) perDay.set(k, (m = new Map()));
    m.set(v.site, (m.get(v.site) ?? 0) + 1);
  }
  const ok = (ts: number) => limits.every((l) => dayStart(l.since) > ts || (perDay.get(dayKey(ts))?.get(l.site) ?? 0) <= l.max);
  const first = Math.min(...limits.map((l) => dayStart(l.since)));
  const today = ok(now);
  let days = 0;
  for (let d = dayStart(now) - DAY; d >= first; d -= DAY) { if (!ok(d)) break; days++; }
  return { days: days + (today ? 1 : 0), today };
}

export type BlockReason = 'limit' | 'focus' | 'always';
/** Which sites are blocked right now, and why. Passes win over everything. */
export function blockedNow(h: Habits, counts: Map<string, number>, now: number): Map<string, BlockReason> {
  const out = new Map<string, BlockReason>();
  if (h.blockOnLimit) for (const l of h.limits) if ((counts.get(l.site) ?? 0) >= l.max) out.set(l.site, 'limit');
  for (const s of h.always) out.set(s, 'always');
  if (h.focus && h.focus.until > now) for (const s of h.focus.sites) out.set(s, 'focus');
  for (const [s, until] of Object.entries(h.passes)) if (until > now) out.delete(s);
  return out;
}

/** The blocked site that a hostname belongs to (subdomains included), if any. */
export function matchBlocked(host: string, blocked: Map<string, BlockReason>): string | null {
  for (const s of blocked.keys()) if (host === s || host.endsWith('.' + s)) return s;
  return null;
}

/** Drop finished focus sessions, expired passes and logs older than 60 days. */
export function tidy(h: Habits, now: number): Habits {
  const keep = now - 60 * DAY;
  return {
    ...h,
    focus: h.focus && h.focus.until > now ? h.focus : null,
    passes: Object.fromEntries(Object.entries(h.passes).filter(([, u]) => u > now)),
    caves: h.caves.filter((c) => c.ts > keep).slice(-500),
    stops: h.stops.filter((c) => c.ts > keep).slice(-500),
  };
}

export const weekCount = (log: { ts: number }[], now: number) => log.filter((x) => x.ts > now - 7 * DAY).length;

/** Block-page copy. Only uses the site name and real counts. */
export function blockLines(site: string, why: BlockReason, today: number, cavesWeek: number, max?: number) {
  const head = why === 'focus' ? 'NOT NOW.' : why === 'always' ? 'NOPE.' : 'CAUGHT YOU.';
  const body =
    why === 'limit' && max != null ? `${today} visits to ${site} today. Your cap was ${max}. Past you set it. Present you is negotiating.`
    : why === 'focus' ? `You started a focus session and ${site} is on the list. It'll still be there later. It always is.`
    : `${site} is on your block list. You put it there. On purpose.`;
  const caved = cavesWeek === 0 ? 'Zero caves this week. Keep the streak.' : cavesWeek === 1 ? 'You caved once this week.' : `You caved ${cavesWeek} times this week.`;
  return { head, body, caved };
}
