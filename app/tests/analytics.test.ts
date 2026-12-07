import { computeWrapped, periodFor } from '../src/analytics/compute';
import { categorise } from '../src/categories/catalogue';
import type { Visit } from '../src/db/db';

const NOW = new Date('2026-12-05T12:00:00').getTime();
const DAY = 86_400_000;
let id = 0;
const v = (site: string, ts: number): Visit => ({ visitId: String(id++), site, ts, transition: 'link', urlHash: 'x', isLocal: true });

function synth(): Visit[] {
  const out: Visit[] = [];
  const sites = ['github.com', 'figma.com', 'youtube.com', 'wikipedia.org', 'notion.so', 'reddit.com'];
  for (let d = 60; d >= 1; d--) {
    for (let i = 0; i < 8; i++) {
      const ts = NOW - d * DAY + (9 + (i % 6)) * 3600_000 + i * 120_000;
      out.push(v(sites[(d + i) % sites.length], ts));
    }
    if (d % 7 === 0) out.push(v(`newsite${d}.com`, NOW - d * DAY + 15 * 3600_000));
  }
  out.push(v('porn-example.com', NOW - DAY));
  return out;
}

describe('categorise', () => {
  it('layers: override > catalogue > rules > Other', () => {
    expect(categorise('github.com')).toBe('Tech & AI')
    expect(categorise('webmd.com')).toBe('Private');
    expect(categorise('github.com', { 'github.com': 'Productivity' })).toBe('Productivity');
    expect(categorise('myshop.com')).toBe('Shopping');
    expect(categorise('zzzq.com')).toBe('Other');
    expect(categorise('porn-example.com')).toBe('Private');
  });
});

describe('computeWrapped', () => {
  const w = computeWrapped(synth(), periodFor('90', NOW));
  it('never counts or ranks Private sites', () => {
    expect(w.topSites.find((s) => s.domain.includes('porn'))).toBeUndefined();
    expect(w.uniqueSites).toBe(6 + 8); // 6 real + 8 newsite weeks (d=7..56)
  });
  it('hides scores without enough data but shows them with it', () => {
    expect(w.curiosity).not.toBeNull();
    expect(w.personality.status).toBe('ready');
    const tiny = computeWrapped(synth().filter((x) => x.ts > NOW - 3 * DAY), periodFor('90', NOW));
    expect(tiny.personality.status).toBe('forming');
    expect(tiny.curiosity).toBeNull();
  });
  it('keeps scores in range and counts a 14-day baseline for new sites', () => {
    expect(w.curiosity!).toBeGreaterThanOrEqual(0);
    expect(w.curiosity!).toBeLessThanOrEqual(100);
    expect(w.newSites).toBeLessThan(w.uniqueSites);
    expect(w.consistency!).toBeLessThanOrEqual(100);
  });
  it('shares sum to ~1 and hybrid split sums to 100', () => {
    expect(w.categories.reduce((a, c) => a + c.share, 0)).toBeCloseTo(1);
    expect(w.personality.mix.reduce((a, m) => a + m.pct, 0)).toBe(100);
    expect(w.personality.mix.length).toBeGreaterThanOrEqual(1);
    expect(w.personality.mix.length).toBeLessThanOrEqual(3);
    expect(w.personality.scores).toHaveLength(15);
  });
  it('detects a rabbit hole', () => {
    const base = NOW - 5 * DAY;
    const rh = ['github.com', 'stackoverflow.com', 'npmjs.com', 'dev.to', 'huggingface.co', 'gitlab.com']
      .flatMap((s, i) => [v(s, base + i * 3 * 60_000), v(s, base + i * 3 * 60_000 + 60_000)]);
    const r = computeWrapped([...synth(), ...rh], periodFor('90', NOW));
    expect(r.rabbitHoles).toBeGreaterThanOrEqual(1);
    expect(r.longestRabbitHole?.category).toBe('Tech & AI');
  });
});
