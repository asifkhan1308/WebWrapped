import { CATEGORIES, categorise, label, type Category } from '../categories/catalogue';
import type { Segment, Visit } from '../db/db';
import { awardsFor } from './awards';
import { ageInsight, interestsFor } from './interests';
import { personalityFor } from './personality';
import { generateInsights } from './roast';
import { summariseNiches } from './niches';
import { DEFAULT_SETTINGS, type Features, type Settings, type Wrapped } from './types';

const DAY = 86_400_000;
const SESSION_GAP = 10 * 60_000;
const RABBIT_MIN = 15 * 60_000;
const BASELINE_DAYS = 14;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const FUN = new Set(['Entertainment', 'Social', 'Gaming']);

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const entropy = (counts: number[]) => {
  const total = counts.reduce((a, b) => a + b, 0);
  if (!total) return 0;
  return -counts.filter((c) => c > 0).reduce((h, c) => h + (c / total) * Math.log(c / total), 0);
};

export interface PeriodSpec { label: string; start: number; end: number }
export type PeriodChoice =
  | '30' | '90' | 'year'
  | { kind: 'month'; year: number; month: number }
  | { kind: 'custom'; from: number; to: number };

export function periodFor(c: PeriodChoice, now = Date.now()): PeriodSpec {
  if (c === 'year') return { label: 'this year so far', start: new Date(new Date(now).getFullYear(), 0, 1).getTime(), end: now };
  if (c === '30' || c === '90') return { label: `the last ${c} days`, start: now - Number(c) * DAY, end: now };
  if (c.kind === 'month') {
    const start = new Date(c.year, c.month, 1).getTime();
    return { label: `${MONTH_FULL[c.month]} ${c.year}`, start, end: Math.min(now, new Date(c.year, c.month + 1, 1).getTime() - 1) };
  }
  const f = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return { label: `${f(c.from)} to ${f(c.to)}`, start: c.from, end: Math.min(now, c.to) };
}

export function curiosityLabel(score: number): string {
  if (score < 25) return 'Comfort Zone Explorer';
  if (score < 45) return 'Curious';
  if (score < 65) return 'Adventurous';
  if (score < 80) return 'Internet Adventurer';
  return 'Professional Rabbit Hole Diver';
}

/**
 * Pure analytics. Everything is computed from stored visits; thresholds hide a metric
 * rather than inventing one. Private-group and excluded domains never appear anywhere.
 */
export function computeWrapped(
  allVisitsIn: Visit[],
  period: PeriodSpec,
  overrides: Record<string, Category> = {},
  segments: Segment[] = [],
  settings: Settings = DEFAULT_SETTINGS,
): Wrapped {
  const excluded = new Set(settings.excluded.map((d) => d.toLowerCase()));
  const catOf = new Map<string, Category>();
  const cat = (d: string) => {
    let c = catOf.get(d);
    if (!c) catOf.set(d, (c = categorise(d, overrides)));
    return c;
  };
  const hidden = (d: string) => excluded.has(d) || cat(d) === 'Private';

  const sortedAll = allVisitsIn.filter((v) => !excluded.has(v.site)).sort((a, b) => a.ts - b.ts);
  const dataStart = sortedAll[0]?.ts ?? period.end;
  const firstSeen = new Map<string, number>();
  for (const v of sortedAll) if (!firstSeen.has(v.site)) firstSeen.set(v.site, v.ts);

  const segs = segments.filter((g) => g.start >= period.start && g.end <= period.end && !hidden(g.site));
  const activeMs = segs.reduce((a, g) => a + (g.end - g.start), 0);
  const mediaMs = segs.filter((g) => g.media).reduce((a, g) => a + (g.end - g.start), 0);
  const mediaShare = activeMs ? mediaMs / activeMs : 0;

  const visits = sortedAll.filter((v) => v.ts >= period.start && v.ts <= period.end && !hidden(v.site));
  const start = Math.max(period.start, visits[0]?.ts ?? period.start);
  const daysCovered = Math.max(1, Math.ceil((period.end - start) / DAY));

  const dayKey = (ts: number) => {
    const d = new Date(ts);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const perDay = new Map<string, number>();
  const daySites = new Map<string, Set<string>>();
  const siteCount = new Map<string, number>();
  const siteDays = new Map<string, Set<string>>();
  const catCount = new Map<Category, number>();
  const catSites = new Map<Category, Set<string>>();
  const hours = Array.from({ length: 7 }, () => Array(24).fill(0) as number[]);
  const nightByDay = new Map<string, number>();
  let night = 0, workHours = 0, offHours = 0;

  for (const v of visits) {
    const k = dayKey(v.ts);
    perDay.set(k, (perDay.get(k) ?? 0) + 1);
    (daySites.get(k) ?? daySites.set(k, new Set()).get(k)!).add(v.site);
    siteCount.set(v.site, (siteCount.get(v.site) ?? 0) + 1);
    (siteDays.get(v.site) ?? siteDays.set(v.site, new Set()).get(v.site)!).add(k);
    const c = cat(v.site);
    catCount.set(c, (catCount.get(c) ?? 0) + 1);
    (catSites.get(c) ?? catSites.set(c, new Set()).get(c)!).add(v.site);
    const d = new Date(v.ts);
    const wd = (d.getDay() + 6) % 7;
    const h = d.getHours();
    hours[wd][h]++;
    if (h < 5) { night++; nightByDay.set(k, (nightByDay.get(k) ?? 0) + 1); }
    if (wd < 5 && h >= 9 && h < 18) workHours++;
    if (wd >= 5 || h >= 18) offHours++;
  }
  const total = visits.length;
  const activeDays = perDay.size;

  // categories
  const known = CATEGORIES.map((c) => ({ category: c as Category, visits: catCount.get(c) ?? 0 })).filter((x) => x.visits > 0);
  const knownTotal = known.reduce((a, b) => a + b.visits, 0);
  const categories = known.map((x) => ({ ...x, share: knownTotal ? x.visits / knownTotal : 0 })).sort((a, b) => b.visits - a.visits);
  const otherShare = total ? (catCount.get('Other') ?? 0) / total : 0;
  const categoryDiversity = clamp01(entropy(known.map((k) => k.visits)) / Math.log(CATEGORIES.length));
  const shareMap = Object.fromEntries(categories.map((c) => [c.category, c.share]));
  const distinctMap = Object.fromEntries([...catSites].map(([c, s]) => [c, s.size]));

  // sites
  const ranked = [...siteCount]
    .map(([domain, v]) => ({ domain, visits: v, category: cat(domain), days: siteDays.get(domain)!.size }))
    .sort((a, b) => b.visits - a.visits || b.days - a.days);
  const top10 = ranked.slice(0, 10).map(({ days: _d, ...r }) => r);
  const topSites = top10.slice(0, 5);
  const effectiveSites = total ? Math.exp(entropy([...siteCount.values()])) : 0;
  const top5Share = total ? topSites.reduce((a, s) => a + s.visits, 0) / total : 0;
  const topSiteShare = total ? (ranked[0]?.visits ?? 0) / total : 0;

  // discovery + returning
  let newSites = 0, techNew = 0;
  const newSiteSet = new Set<string>();
  for (const [domain, ts] of firstSeen) {
    if (hidden(domain)) continue;
    if (ts >= period.start && ts <= period.end && ts >= dataStart + BASELINE_DAYS * DAY) {
      newSites++;
      newSiteSet.add(domain);
      if (cat(domain) === 'Tech & AI') techNew++;
    }
  }
  const sites = ranked.map((r) => ({ ...r, isNew: newSiteSet.has(r.domain) }));
  const weeks = Math.max(1, daysCovered / 7);
  const discoveryRate = newSites / weeks;
  let returning = 0;
  for (const v of visits) if ((firstSeen.get(v.site) ?? v.ts) < period.start || (siteDays.get(v.site)?.size ?? 0) >= 2) returning++;
  const returningRatio = total ? returning / total : 0;

  // consistency
  let consistency: number | null = null;
  if (daysCovered >= 14 && activeDays > 0) {
    const vals = [...perDay.values()];
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const sd = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length);
    const cv = mean ? sd / mean : 0;
    consistency = Math.round(100 * (activeDays / daysCovered) * (1 - Math.min(1, cv) / 2));
  }

  // sittings, rabbit holes and behaviour patterns
  const sessions: Visit[][] = [];
  for (const v of visits) {
    const cur = sessions[sessions.length - 1];
    if (cur && v.ts - cur[cur.length - 1].ts < SESSION_GAP) cur.push(v);
    else sessions.push([v]);
  }
  let rabbitHoles = 0, revisits = 0, prodToDistraction = 0, wikiMax = 0, distinctSum = 0, distinctN = 0;
  let longest: Wrapped['longestRabbitHole'] = null;
  for (const s of sessions) {
    const seen = new Set<string>();
    let wiki = 0, sawProd = false, drift = false;
    for (const v of s) {
      if (seen.has(v.site)) revisits++;
      seen.add(v.site);
      if (v.site === 'wikipedia.org') wiki++;
      const c = cat(v.site);
      if (c === 'Productivity') sawProd = true;
      else if (sawProd && FUN.has(c)) drift = true;
    }
    if (drift) prodToDistraction++;
    wikiMax = Math.max(wikiMax, wiki);
    if (s.length >= 2) { distinctSum += seen.size; distinctN++; }
    const dur = s[s.length - 1].ts - s[0].ts;
    if (dur < RABBIT_MIN || seen.size < 5) continue;
    const counts = new Map<Category, number>();
    for (const v of s) counts.set(cat(v.site), (counts.get(cat(v.site)) ?? 0) + 1);
    const [topCat, topN] = [...counts].sort((a, b) => b[1] - a[1])[0];
    if (topCat === 'Other' || topN / s.length < 0.6) continue;
    rabbitHoles++;
    if (!longest || s.length > longest.hops) longest = { hops: s.length, category: topCat, minutes: Math.round(dur / 60_000) };
  }
  const rabbitPerWeek = rabbitHoles / weeks;
  const avgSession = sessions.length ? total / sessions.length : 0;

  // hours / weekdays / daily
  const flat = hours.flat();
  const peak = flat.length ? Math.max(...flat) : 0;
  const hourTotals = Array.from({ length: 24 }, (_, h) => hours.reduce((a, r) => a + r[h], 0));
  const weekdayTotals = hours.map((r) => r.reduce((a, b) => a + b, 0));
  const enoughHours = activeDays >= 7 && peak > 0;
  const daily: Wrapped['daily'] = [];
  if (total) for (let t = start; t <= period.end && daily.length < 400; t += DAY) daily.push({ date: dayKey(t), visits: perDay.get(dayKey(t)) ?? 0 });

  // curiosity
  const curiosity =
    daysCovered >= 14 && total > 0
      ? Math.round(
          30 * categoryDiversity +
            25 * Math.min(1, discoveryRate / 25) +
            20 * Math.min(1, Math.log(Math.max(1, effectiveSites)) / Math.log(200)) +
            15 * (1 - top5Share) +
            10 * Math.min(1, rabbitPerWeek / 3),
        )
      : null;

  const features: Features = {
    total, activeDays, daysCovered, share: shareMap, distinct: distinctMap,
    night: total ? night / total : 0,
    nightDays: [...nightByDay.values()].filter((n) => n >= 3).length,
    workHours: total ? workHours / total : 0,
    offHours: total ? offHours / total : 0,
    avgSession, sessions: sessions.length,
    avgDistinctPerSession: distinctN ? distinctSum / distinctN : 0,
    revisitRatio: total ? revisits / total : 0,
    maxSitesInDay: Math.max(0, ...[...daySites.values()].map((s) => s.size)),
    wikiMaxSession: wikiMax, prodToDistraction, discoveryRate, newSites, techNew,
    effective: effectiveSites, diversity: categoryDiversity, top5Share, rabbitPerWeek,
    longestHops: longest?.hops ?? 0, consistency: (consistency ?? 0) / 100, mediaShare,
    curiosity: curiosity ?? 0, topSiteShare, hasTime: segs.length > 0,
  };

  const personality = personalityFor(features, activeDays, total);
  const awards = personality.status === 'ready' || activeDays >= 7 ? awardsFor(features, personality.status === 'ready' ? personality.scores[0].score : 0) : [];

  // evolution
  const monthKey = (ts: number) => new Date(ts).getFullYear() * 12 + new Date(ts).getMonth();
  const byWeek = new Set(visits.map((v) => monthKey(v.ts))).size < 2;
  const buckets = new Map<number, { label: string; counts: Map<string, number>; n: number }>();
  for (const v of visits) {
    const c = cat(v.site);
    if (c === 'Other') continue;
    const key = byWeek ? Math.floor((v.ts - start) / (7 * DAY)) : monthKey(v.ts);
    const lbl = byWeek ? `Week ${key + 1}` : MONTHS[new Date(v.ts).getMonth()];
    const b = buckets.get(key) ?? { label: lbl, counts: new Map(), n: 0 };
    b.counts.set(c, (b.counts.get(c) ?? 0) + 1);
    b.n++;
    buckets.set(key, b);
  }
  const evolution = [...buckets].sort((a, b) => a[0] - b[0]).map(([, b]) => ({
    label: b.label,
    shares: Object.fromEntries([...b.counts].map(([c, n]) => [c, n / b.n])),
  }));
  let biggestRiser: Wrapped['biggestRiser'] = null;
  if (evolution.length >= 2) {
    const first = evolution[0].shares, last = evolution[evolution.length - 1].shares;
    for (const c of Object.keys(last)) {
      const delta = last[c] - (first[c] ?? 0);
      if (delta > 0.05 && (!biggestRiser || delta > biggestRiser.to - biggestRiser.from)) biggestRiser = { category: c as Category, from: first[c] ?? 0, to: last[c] };
    }
  }

  // unexpected side: latest quarter vs your own earlier normal
  let unexpected: Wrapped['unexpected'] = null;
  if (daysCovered >= 28) {
    const cut = period.end - Math.ceil(daysCovered / 4) * DAY;
    const known2 = visits.filter((v) => cat(v.site) !== 'Other');
    const recent = known2.filter((v) => v.ts >= cut), before = known2.filter((v) => v.ts < cut);
    if (recent.length >= 30 && before.length >= 60) {
      const sh = (vs: Visit[], c: Category) => vs.filter((v) => cat(v.site) === c).length / vs.length;
      for (const c of CATEGORIES) {
        const r = sh(recent, c), n = sh(before, c);
        if (r - n >= 0.08 && recent.filter((v) => cat(v.site) === c).length >= 15 && (!unexpected || r - n > unexpected.recent - unexpected.normal)) unexpected = { category: c, normal: n, recent: r };
      }
    }
  }

  // first/second half category shares for emerging & forgotten interests
  const mid = start + (period.end - start) / 2;
  const halfShares = (vs: Visit[]) => {
    const c = new Map<string, number>();
    const kv = vs.filter((v) => cat(v.site) !== 'Other');
    for (const v of kv) c.set(cat(v.site), (c.get(cat(v.site)) ?? 0) + 1);
    return Object.fromEntries([...c].map(([k, n]) => [k, n / (kv.length || 1)]));
  };
  const enoughHalves = daysCovered >= 28;
  const h1 = enoughHalves ? halfShares(visits.filter((v) => v.ts < mid)) : {};
  const h2 = enoughHalves ? halfShares(visits.filter((v) => v.ts >= mid)) : {};

  const base: Omit<Wrapped, 'insights' | 'interests' | 'age'> = {
    periodLabel: period.label, start, end: period.end, daysCovered, visits: total,
    activeMinutes: segs.length ? Math.round(activeMs / 60_000) : null, mediaShare,
    uniqueSites: siteCount.size, activeDays, categories, otherShare, sites, topSites, top10, hours, hourTotals, weekdayTotals, daily, returningRatio,
    peakHour: enoughHours ? hourTotals.indexOf(Math.max(...hourTotals)) : null,
    peakWeekday: enoughHours ? weekdayTotals.indexOf(Math.max(...weekdayTotals)) : null,
    newSites, discoveryRate, effectiveSites, categoryDiversity, consistency,
    rabbitHoles, longestRabbitHole: longest, curiosity,
    curiosityLabel: curiosity === null ? null : curiosityLabel(curiosity),
    personality, awards, nickname: settings.nickname.trim().slice(0, 24), roast: settings.roast,
    evolution, biggestRiser, unexpected, features,
    niches: settings.deepNiches === false ? null : summariseNiches(visits),
  };
  const interests = interestsFor(base as never, h1, h2);
  const insights = total >= 30 ? generateInsights(base, settings.roast) : [];
  const age = ageInsight(settings, categories[0] ? label(categories[0].category) : null);
  return { ...base, insights, interests, age };
}
