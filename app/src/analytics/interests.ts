import { CATEGORIES, type Category } from '../categories/catalogue';
import type { AgeInsight, Interests, Settings, Wrapped } from './types';

type W = Omit<Wrapped, 'insights' | 'interests' | 'age'>;

export function interestsFor(w: W, firstHalf: Record<string, number>, secondHalf: Record<string, number>): Interests {
  const f = w.features;
  const recurring = w.categories.filter((c) => c.share >= 0.08).slice(0, 5).map((c) => c.category);
  const emerging: Category[] = [];
  const forgotten: Category[] = [];
  const fresh: Category[] = [];
  for (const c of CATEGORIES) {
    const a = firstHalf[c] ?? 0;
    const b = secondHalf[c] ?? 0;
    if (b - a >= 0.05) emerging.push(c);
    if (a >= 0.06 && b <= a * 0.3) forgotten.push(c);
    if (a === 0 && b >= 0.04) fresh.push(c);
  }
  // Ambitions are interpretations of recurring patterns, never facts about anyone's dreams or intentions.
  const s = (c: string) => f.share[c] ?? 0;
  const ambitions: Interests['ambitions'] = [];
  if (s('Business & Finance') >= 0.12 && s('Productivity') >= 0.1)
    ambitions.push({ id: 'build', text: "Something tells us you're not just browsing business ideas. You may be exploring what building something of your own could look like." });
  if (s('Design & Creativity') >= 0.12 && s('Tech & AI') >= 0.12)
    ambitions.push({ id: 'creative', text: "You seem to be building a creative universe one tutorial at a time. The unfinished projects would like a word." });
  if (s('Education') >= 0.12 && s('Tech & AI') >= 0.12)
    ambitions.push({ id: 'level', text: 'A lot of learning mixed with a lot of technology. It looks like you may be levelling up a skill.' });
  if (s('Travel') >= 0.08)
    ambitions.push({ id: 'escape', text: 'Travel keeps turning up in your browsing. Your curiosity might be planning an escape.' });
  return { recurring, emerging, forgotten, fresh, ambitions: ambitions.slice(0, 3) };
}

const GEN: [number, number, string][] = [
  [1946, 1964, 'Baby Boomer'], [1965, 1980, 'Gen X'], [1981, 1996, 'Millennial'], [1997, 2012, 'Gen Z'],
];
/** Age is only ever used when the person typed it in. Pure arithmetic, no comparisons with other people. */
export function ageInsight(s: Settings, topCategoryLabel: string | null, now = new Date()): AgeInsight | null {
  if (!s.ageRange) return null;
  const [lo, hi] = s.ageRange === '55+' ? [55, 70] : s.ageRange.split('-').map(Number);
  const y = now.getFullYear();
  const bornFrom = y - hi;
  const bornTo = y - lo;
  const mid = Math.floor((bornFrom + bornTo) / 2);
  const gen = GEN.find(([a, b]) => mid >= a && mid <= b)?.[2] ?? 'Gen X';
  return {
    generation: gen,
    era: `Roughly ${bornFrom + 12}–${bornTo + 12} is when you were around 12.`,
    line: topCategoryLabel ? `Your top interest right now: ${topCategoryLabel}. Just for fun, no comparisons with anyone else.` : 'Just for fun, no comparisons with anyone else.',
  };
}
