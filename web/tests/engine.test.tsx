import { wrap } from '../src/engine';
import { sampleRecords } from '../src/import/sample';
import { buildSlides, type Ctx } from '@core/xp/slides';
import { rewardsFor } from '@core/xp/rewards';
import { makeNamer } from '@core/xp/aliases';
import type { NameMode, RoastLevel, Wrapped } from '@core/analytics/types';
import { availableCards, Card, FORMATS, PALETTES } from '../src/share/Cards';
import { DEFAULT_SETTINGS } from '@core/analytics/types';
import { renderToString } from 'react-dom/server';

const recs = sampleRecords();
const w = wrap(recs, 'all', { ...DEFAULT_SETTINGS, nickname: 'Asif' });

const ctx = (w: Wrapped, level: RoastLevel = 'sarcastic', names: NameMode = 'roast'): Ctx => {
  const n = () => {};
  return { w, r: rewardsFor(w), level, name: makeNamer(names), sfx: n, build: n, drop: n, shake: n, confetti: n, done: n, share: n, replay: n, close: n, extras: [] };
};
const render = (w: Wrapped, level: RoastLevel = 'sarcastic', names: NameMode = 'roast') => {
  const c = ctx(w, level, names);
  return buildSlides(w, c.r).map((s) => ({ key: s.key, html: renderToString(<div><s.C c={c} /></div>) }));
};

it('the sample plays the full show, games and niches included', () => {
  const keys = buildSlides(w, rewardsFor(w)).map((s) => s.key);
  expect(keys).toEqual(['intro', 'numbers', 'guess', 'top5', 'genre', 'hour', 'hole', 'niches', 'meter', 'roast', 'personality', 'rewards', 'finale']);
  for (const s of render(w)) expect(s.html.length).toBeGreaterThan(200);
  expect(render(w)[0].html).toContain('Asif');
});

it('roast and cool names never show a real website name; real names do', () => {
  for (const names of ['roast', 'cool'] as NameMode[]) {
    const html = render(w, 'savage', names).map((s) => s.html).join('');
    for (const s of w.top10) expect(html).not.toContain(s.domain);
  }
  expect(render(w, 'gentle', 'real').map((s) => s.html).join('')).toContain(w.top10[0].domain);
});

it('every roast level renders, with different lines', () => {
  const a = render(w, 'gentle').find((s) => s.key === 'intro')!.html;
  const b = render(w, 'savage').find((s) => s.key === 'intro')!.html;
  expect(a).not.toEqual(b);
});

it('never claims time spent from an import', () => {
  expect(w.activeMinutes).toBeNull();
  expect(w.features.hasTime).toBe(false);
  const html = render(w).map((s) => s.html).join('');
  expect(html).not.toMatch(/hours (spent|online|browsing)|minutes (spent|online)/i);
  expect(html).toMatch(/Pages, not scrolls/);
});

it('a tiny file gives a short, honest show', () => {
  const tiny = wrap(recs.slice(-40), 'all', DEFAULT_SETTINGS);
  const keys = buildSlides(tiny, rewardsFor(tiny)).map((s) => s.key);
  expect(keys).toContain('personality');
  expect(keys).not.toContain('niches');
  expect(keys.length).toBeLessThan(10);
});

it('niches can be switched off', () => {
  const off = wrap(recs, 'all', { ...DEFAULT_SETTINGS, deepNiches: false });
  expect(off.niches).toBeNull();
  expect(buildSlides(off, rewardsFor(off)).map((s) => s.key)).not.toContain('niches');
});

it('all 8 cards render in all 3 sizes without site names by default', () => {
  const opts = { nickname: true, numbers: true, siteNames: false, award: 0, roast: 0 };
  expect(availableCards(w)).toHaveLength(8);
  for (const c of availableCards(w)) for (const f of FORMATS) {
    const html = renderToString(<Card w={w} type={c.k} format={f.k} pal={PALETTES[0]} opts={opts} />);
    for (const s of w.top10) expect(html).not.toContain(s.domain);
  }
  expect(renderToString(<Card w={w} type="favourite" format="story" pal={PALETTES[0]} opts={{ ...opts, siteNames: true }} />)).toContain(w.topSites[0].domain);
});

it('respects excluded sites and the month picker', () => {
  const ex = wrap(recs, 'all', { ...DEFAULT_SETTINGS, excluded: ['figma.com'] });
  expect(ex.top10.some((s) => s.domain === 'figma.com')).toBe(false);
  const nov = wrap(recs, { kind: 'month', year: 2026, month: 10 }, DEFAULT_SETTINGS);
  expect(nov.periodLabel).toBe('November 2026');
});
