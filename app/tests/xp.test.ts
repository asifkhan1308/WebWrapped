import { describe, expect, it } from 'vitest';
import { nicheOf, summariseNiches, NICHES } from '../src/analytics/niches';
import { makeNamer } from '../src/xp/aliases';

describe('niches', () => {
  it('tags content titles', () => {
    expect(nicheOf('Blender Beginner Donut Tutorial - Part 1', 'Entertainment')).toBe('blender');
    expect(nicheOf('Minecraft but every block is random', 'Entertainment')).toBe('minecraft');
    expect(nicheOf('IND vs AUS 3rd Test Highlights | Cricket', 'Entertainment')).toBe('cricket');
    expect(nicheOf('lofi hip hop radio - beats to relax/study to', 'Entertainment')).toBe('lofi');
    expect(nicheOf('After Effects kinetic typography in 5 minutes', 'Design & Creativity')).toBe('motion');
  });
  it('skips sensitive titles completely, whatever else they mention', () => {
    for (const t of [
      'Blender tutorial for anxiety relief', 'Minecraft church build', 'Election results 2026 cricket fans react',
      'Gaming while depressed', 'What I eat in a day workout', 'Top 10 gay anime couples', 'Workout for weight loss', 'Krishna bhajan lofi',
      'Suicide squad gameplay', 'Diet plan recipe', 'Doctor reacts to gym fails',
    ]) expect(nicheOf(t, 'Entertainment')).toBeUndefined();
  });
  it('does not over-block ordinary words', () => {
    expect(nicheOf('Instrumental lofi beats', 'Entertainment')).toBe('lofi');
    expect(nicheOf('Fundamental physics explained: black holes', 'Education')).toBe('science');
    expect(nicheOf('Christmas special stand up comedy', 'Entertainment')).toBe('comedy');
  });
  it('only reads content sites and never Private', () => {
    expect(nicheOf('Blender tutorial', 'Productivity')).toBeUndefined();
    expect(nicheOf('Blender tutorial', 'News')).toBeUndefined();
    expect(nicheOf('Blender tutorial', 'Private')).toBeUndefined();
  });
  it('summarises honestly and stays quiet when there is too little', () => {
    expect(summariseNiches([{ site: 'youtube.com', niche: 'blender' }])).toBeNull();
    const v = [...Array(20)].map((_, i) => ({ site: 'youtube.com', niche: i < 15 ? 'blender' : 'cricket' }));
    const s = summariseNiches(v)!;
    expect(s.top[0].id).toBe('blender');
    expect(s.top[0].share).toBeCloseTo(0.75);
    expect(s.bySite[0].site).toBe('youtube.com');
  });
  it('every niche has a label, emoji and words', () => {
    for (const n of NICHES) { expect(n.label).toBeTruthy(); expect(n.emoji).toBeTruthy(); expect(n.words.length).toBeGreaterThan(0); }
  });
});

describe('site nicknames', () => {
  it('hide brand names and never repeat within a story', () => {
    for (const mode of ['roast', 'cool'] as const) {
      const name = makeNamer(mode);
      const sites = ['youtube.com', 'instagram.com', 'figma.com', 'randomshop.in', 'othershop.in', 'blog.example.com', 'netflix.com'];
      const out = sites.map((d) => name(d));
      expect(new Set(out).size).toBe(out.length);
      for (const n of out) expect(n.toLowerCase()).not.toMatch(/youtube|instagram|figma|netflix|google|amazon|\.com|\.in/);
      expect(name('youtube.com')).toBe(out[0]);
    }
    expect(makeNamer('real')('youtube.com')).toBe('youtube.com');
  });
});
