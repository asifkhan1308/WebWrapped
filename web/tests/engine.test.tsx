import { wrap } from '../src/engine';
import { sampleRecords } from '../src/import/sample';
import { buildStory } from '../src/story/slides';
import { availableCards, Card, FORMATS, PALETTES } from '../src/share/Cards';
import { DEFAULT_SETTINGS } from '@core/analytics/types';
import { renderToString } from 'react-dom/server';

const recs = sampleRecords();
const w = wrap(recs, 'all', { ...DEFAULT_SETTINGS, nickname: 'Asif' });

it('the sample tells a full story of 12 slides', () => {
  const slides = buildStory(w);
  expect(slides.map((s) => s.key)).toEqual(['intro', 'numbers', 'genre', 'sites', 'hours', 'holes', 'persona', 'interests', 'twist', 'evolution', 'awards', 'verdict']);
  for (const s of slides) expect(renderToString(<div>{s.render()}</div>).length).toBeGreaterThan(100);
  expect(renderToString(<div>{slides[0].render()}</div>)).toContain('Asif');
});

it('never claims time spent from an import', () => {
  expect(w.activeMinutes).toBeNull();
  expect(w.features.hasTime).toBe(false);
  const html = buildStory(w).map((s) => renderToString(<div>{s.render()}</div>)).join('');
  expect(html).not.toMatch(/hours (spent|online|browsing)/i);
});

it('a tiny file gives a short, honest story', () => {
  const tiny = wrap(recs.slice(-40), 'all', DEFAULT_SETTINGS);
  const keys = buildStory(tiny).map((s) => s.key);
  expect(keys).toContain('persona');
  expect(keys).not.toContain('awards');
  expect(keys.length).toBeLessThan(10);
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
