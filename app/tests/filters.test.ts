import { describe, expect, it } from 'vitest';
import { AWARD_DEFS } from '../src/analytics/awards';
import {
  AWARD_CATEGORY_BY_ID,
  buildAwardItems,
  filterAndSortAwards,
  filterAndSortInsights,
} from '../src/analytics/filters';
import type { Award, Insight } from '../src/analytics/types';

const SAMPLE_INSIGHTS: Insight[] = [
  { id: 'night', mode: 'roaster', kind: 'joke', text: 'Late night browsing' },
  { id: 'hole', mode: 'detective', kind: 'stat', text: 'Deep dive session' },
  { id: 'wholesome', mode: 'therapist', kind: 'interpretation', text: 'Curious spirit' },
  { id: 'riser', mode: 'twister', kind: 'stat', text: 'Category rose' },
  { id: 'learn', mode: 'hype', kind: 'interpretation', text: 'Learning fan' },
];

describe('filterAndSortInsights', () => {
  it('filters by kind and mode independently or together', () => {
    expect(filterAndSortInsights(SAMPLE_INSIGHTS, { kind: 'stat', mode: 'all', sort: 'default' }).map((i) => i.id)).toEqual([
      'hole',
      'riser',
    ]);
    expect(filterAndSortInsights(SAMPLE_INSIGHTS, { kind: 'all', mode: 'roaster', sort: 'default' }).map((i) => i.id)).toEqual([
      'night',
    ]);
    expect(filterAndSortInsights(SAMPLE_INSIGHTS, { kind: 'stat', mode: 'roaster', sort: 'default' })).toEqual([]);
  });

  it('sorts insights by category (stat, interpretation, joke) and by voice', () => {
    const byCat = filterAndSortInsights(SAMPLE_INSIGHTS, { kind: 'all', mode: 'all', sort: 'category' });
    expect(byCat.map((i) => i.kind)).toEqual(['stat', 'stat', 'interpretation', 'interpretation', 'joke']);

    const byVoice = filterAndSortInsights(SAMPLE_INSIGHTS, { kind: 'all', mode: 'all', sort: 'voice' });
    expect(byVoice.map((i) => i.mode)).toEqual(['detective', 'hype', 'twister', 'roaster', 'therapist']);
  });
});

describe('filterAndSortAwards', () => {
  it('assigns an explicit category to every award in AWARD_DEFS', () => {
    for (const def of AWARD_DEFS) {
      expect(AWARD_CATEGORY_BY_ID[def.id]).toBeDefined();
    }
  });

  const earned: Award[] = [
    { id: 'sleep', name: 'The Sleep Is Optional Award', rule: '', minData: '', glyph: '🌙', colour: '#2B3BFF', description: 'Night owl' },
    { id: 'wikipedia', name: 'The Wikipedia Survivor Award', rule: '', minData: '', glyph: '📚', colour: '#F5F5F5', description: 'Wiki run' },
    { id: 'main', name: 'The Main Character Energy Award', rule: '', minData: '', glyph: '⭐', colour: '#D7FF3D', description: 'Clear profile' },
  ];

  it('filters by earned status and category', () => {
    const items = buildAwardItems(earned);
    expect(items).toHaveLength(AWARD_DEFS.length);

    const onlyEarned = filterAndSortAwards(items, { status: 'earned', category: 'all', sort: 'default' });
    expect(onlyEarned.map((a) => a.id)).toEqual(['wikipedia', 'sleep', 'main']);

    const onlyLocked = filterAndSortAwards(items, { status: 'locked', category: 'all', sort: 'default' });
    expect(onlyLocked).toHaveLength(AWARD_DEFS.length - 3);
    expect(onlyLocked.every((a) => !a.earned)).toBe(true);

    const curiosityEarned = filterAndSortAwards(items, { status: 'earned', category: 'curiosity', sort: 'default' });
    expect(curiosityEarned.map((a) => a.id)).toEqual(['wikipedia']);
  });

  it('sorts awards by earned status, category, and alphabetically', () => {
    const items = buildAwardItems(earned);

    const earnedFirst = filterAndSortAwards(items, { status: 'all', category: 'all', sort: 'earned-first' });
    expect(earnedFirst.slice(0, 3).every((a) => a.earned)).toBe(true);
    expect(earnedFirst.slice(3).every((a) => !a.earned)).toBe(true);

    const lockedFirst = filterAndSortAwards(items, { status: 'all', category: 'all', sort: 'locked-first' });
    expect(lockedFirst.slice(-3).every((a) => a.earned)).toBe(true);

    const byCategory = filterAndSortAwards(items, { status: 'all', category: 'all', sort: 'category' });
    const cats = byCategory.map((a) => a.category);
    expect(cats.indexOf('habits')).toBeLessThan(cats.indexOf('curiosity'));
    expect(cats.indexOf('curiosity')).toBeLessThan(cats.indexOf('interests'));
    expect(cats.indexOf('interests')).toBeLessThan(cats.indexOf('identity'));

    const byName = filterAndSortAwards(items, { status: 'all', category: 'all', sort: 'name' });
    const names = byName.map((a) => a.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });
});
