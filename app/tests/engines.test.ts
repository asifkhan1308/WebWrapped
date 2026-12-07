import { computeWrapped, periodFor } from '../src/analytics/compute';
import { AWARD_DEFS } from '../src/analytics/awards';
import { ageInsight } from '../src/analytics/interests';
import { DEFAULT_SETTINGS } from '../src/analytics/types';
import type { Visit } from '../src/db/db';

const NOW = new Date('2026-12-05T12:00:00').getTime();
const DAY = 86_400_000;
let id = 0;
const v = (site: string, ts: number): Visit => ({ visitId: String(id++), site, ts, transition: 'link', urlHash: 'x', isLocal: true });

function heavy(): Visit[] {
  const out: Visit[] = [];
  const sites = ['github.com', 'figma.com', 'youtube.com', 'wikipedia.org', 'notion.so', 'reddit.com', 'canva.com', 'behance.net', 'chatgpt.com', 'bbc.com'];
  for (let d = 80; d >= 1; d--) {
    for (let i = 0; i < 14; i++) out.push(v(sites[(d * 7 + i * 3) % sites.length], NOW - d * DAY + (i < 4 ? 1 : 10 + i) * 3600_000 + i * 70_000));
    out.push(v(`fresh${d}.com`, NOW - d * DAY + 15 * 3600_000));
    out.push(v('webmd.com', NOW - d * DAY + 16 * 3600_000)); // sensitive: must never surface
  }
  return out;
}
const BANNED = /health|depress|anxi|relig|church|politic|party|sexual|gay|cancer|disease|diagnos|medical|webmd|therap(y|ist)\b(?! )/i;

describe('roast engine', () => {
  const run = (roast: 'gentle' | 'sarcastic' | 'savage') => computeWrapped(heavy(), periodFor('90', NOW), {}, [], { ...DEFAULT_SETTINGS, roast });
  it('produces grounded, varied insights and respects intensity', () => {
    const g = run('gentle'), s = run('sarcastic'), x = run('savage');
    expect(s.insights.length).toBeGreaterThan(3);
    expect(new Set(s.insights.map((i) => i.id)).size).toBe(s.insights.length); // no repeated joke
    const modes = new Set(s.insights.map((i) => i.mode));
    expect(modes.size).toBeGreaterThanOrEqual(3);
    expect(g.insights.map((i) => i.text).join()).not.toEqual(x.insights.map((i) => i.text).join());
  });
  it('never mentions sensitive topics or Private/excluded sites, at any intensity', () => {
    for (const lvl of ['gentle', 'sarcastic', 'savage'] as const) {
      const w = run(lvl);
      const text = JSON.stringify([w.insights, w.interests, w.awards, w.personality]);
      expect(text).not.toMatch(BANNED);
      expect(JSON.stringify(w.topSites)).not.toContain('webmd');
    }
  });
  it('writes nothing when there is not enough data', () => {
    const w = computeWrapped(heavy().slice(-10), periodFor('30', NOW));
    expect(w.insights).toHaveLength(0);
    expect(w.awards.filter((a) => a.id !== 'main')).toHaveLength(0);
  });
  it('honours excluded domains everywhere', () => {
    const w = computeWrapped(heavy(), periodFor('90', NOW), {}, [], { ...DEFAULT_SETTINGS, excluded: ['github.com'] });
    expect(w.top10.find((s) => s.domain === 'github.com')).toBeUndefined();
    expect(w.uniqueSites).toBe(computeWrapped(heavy(), periodFor('90', NOW)).uniqueSites - 1);
  });
});

describe('awards', () => {
  it('all 15 awards have a rule, a data threshold and a description', () => {
    expect(AWARD_DEFS).toHaveLength(15);
    for (const a of AWARD_DEFS) { expect(a.rule.length).toBeGreaterThan(10); expect(a.minData.length).toBeGreaterThan(3); }
  });
  it('is deterministic — same data, same awards', () => {
    const a = computeWrapped(heavy(), periodFor('90', NOW)).awards.map((x) => x.id);
    const b = computeWrapped(heavy(), periodFor('90', NOW)).awards.map((x) => x.id);
    expect(a).toEqual(b);
  });
});

describe('periods and age', () => {
  it('supports a monthly recap and a custom range', () => {
    const m = computeWrapped(heavy(), periodFor({ kind: 'month', year: 2026, month: 10 }, NOW));
    expect(m.periodLabel).toBe('November 2026');
    expect(m.visits).toBeGreaterThan(0);
    const c = computeWrapped(heavy(), periodFor({ kind: 'custom', from: NOW - 20 * DAY, to: NOW }, NOW));
    expect(c.visits).toBeLessThan(m.visits * 4);
  });
  it('only uses age when provided, with no comparisons', () => {
    expect(ageInsight(DEFAULT_SETTINGS, 'Design')).toBeNull();
    const a = ageInsight({ ...DEFAULT_SETTINGS, ageRange: '25-34' }, 'Design', new Date('2026-12-05'));
    expect(a?.generation).toBe('Millennial');
    expect(JSON.stringify(a)).not.toMatch(/than (most|other|average)/i);
  });
});

import 'fake-indexeddb/auto';
import { db, setMeta } from '../src/db/db';
import { excludeDomain, normaliseDomain } from '../src/collector/policy';
import { recordLiveVisit } from '../src/collector/live';
import { recordTick } from '../src/collector/tracker';

describe('pause and exclusion', () => {
  beforeEach(async () => { for (const t of db.tables) await t.clear(); });
  it('normalises typed domains', () => {
    expect(normaliseDomain('https://www.Reddit.com/r/x')).toBe('reddit.com');
    expect(normaliseDomain('  news.bbc.co.uk ')).toBe('bbc.co.uk');
    expect(normaliseDomain('')).toBeNull();
  });
  it('adding an exclusion deletes stored data for that domain only', async () => {
    await db.visits.bulkPut([v('reddit.com', NOW), v('github.com', NOW)]);
    await db.segments.add({ site: 'reddit.com', start: NOW - 60000, end: NOW, media: false });
    expect(await excludeDomain('reddit.com')).toBe('reddit.com');
    expect(await db.visits.count()).toBe(1);
    expect(await db.segments.count()).toBe(0);
  });
  const hist = { getVisits: async () => [{ visitId: '1', visitTime: NOW, transition: 'link', isLocal: true }] } as never;
  it('excluded and paused visits are never recorded', async () => {
    await excludeDomain('reddit.com');
    expect(await recordLiveVisit(hist, 'https://reddit.com/x')).toBe(false);
    expect(await recordLiveVisit(hist, 'https://github.com/x')).toBe(true);
    await setMeta('paused', true);
    expect(await recordLiveVisit(hist, 'https://figma.com/x')).toBe(false);
    expect(await recordTick({ now: NOW, idle: 'active', windowFocused: true, url: 'https://figma.com/x' })).toBe(false);
  });
});
