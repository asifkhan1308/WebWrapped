import { renderToString } from 'react-dom/server';
import { computeWrapped, periodFor } from '../src/analytics/compute';
import { buildSlides } from '../src/features/slides';
import type { Visit } from '../src/db/db';

const NOW = new Date('2026-12-05T12:00:00').getTime();
const DAY = 86_400_000;
const sites = ['github.com', 'figma.com', 'youtube.com', 'wikipedia.org', 'notion.so', 'reddit.com', 'bbc.com'];
const visits: Visit[] = [];
for (let d = 85; d >= 1; d--) for (let i = 0; i < 9; i++)
  visits.push({ visitId: `${d}-${i}`, site: i === 0 && d % 5 === 0 ? `n${d}.com` : sites[(d * 3 + i) % sites.length], ts: NOW - d * DAY + (1 + i * 2) * 3600_000, transition: 'link', urlHash: 'h', isLocal: true });

it('renders every slide without errors and never leaks site names into the finale', () => {
  const w = computeWrapped(visits, periodFor('90', NOW));
  const slides = buildSlides(w);
  expect(slides.length).toBeGreaterThanOrEqual(8);
  for (const s of slides) expect(renderToString(<div>{s.render(w)}</div>).length).toBeGreaterThan(50);
  const finale = renderToString(<div>{slides[slides.length - 1].render(w)}</div>);
  expect(finale).not.toContain('github.com');
});
it('handles tiny data gracefully', () => {
  const w = computeWrapped(visits.slice(-5), periodFor('30', NOW));
  const slides = buildSlides(w);
  expect(slides.some((s) => s.key === 'personality')).toBe(true);
  for (const s of slides) renderToString(<div>{s.render(w)}</div>);
});

import { Card, availableCards, FORMATS } from '../src/features/ShareCard';
import { DEFAULT_SETTINGS } from '../src/analytics/types';

it('has at most 12 slides and a nickname shows on the intro', () => {
  const w = computeWrapped(visits, periodFor('90', NOW), {}, [], { ...DEFAULT_SETTINGS, nickname: 'Asif' });
  const slides = buildSlides(w);
  expect(slides.length).toBeLessThanOrEqual(12);
  expect(renderToString(<div>{slides[0].render(w)}</div>)).toContain('Asif');
});

it('every share card renders in every format and hides site names by default', () => {
  const w = computeWrapped(visits, periodFor('90', NOW));
  const opts = { showNickname: false, showNumbers: true, showSiteNames: false };
  for (const c of availableCards(w)) for (const f of FORMATS) {
    const html = renderToString(<Card w={w} type={c.k} format={f.k} opts={opts} />);
    expect(html.length).toBeGreaterThan(200);
    for (const s of w.top10) expect(html).not.toContain(s.domain);
  }
  const named = renderToString(<Card w={w} type="sites" format="story" opts={{ ...opts, showSiteNames: true }} />);
  expect(named).toContain(w.top10[0].domain);
});

it('cards that lack data are not offered', () => {
  const w = computeWrapped(visits.slice(-5), periodFor('30', NOW));
  const kinds = availableCards(w).map((c) => c.k);
  expect(kinds).not.toContain('personality');
  expect(kinds).not.toContain('curiosity');
});
