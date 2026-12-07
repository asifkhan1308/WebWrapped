import type { Category } from '@core/categories/catalogue';
import type { Features, Wrapped } from '@core/analytics/types';

export const C = { purple: '#7a2bff', pink: '#ff3d9a', tang: '#ff7a1a', lime: '#c8ff1f', blue: '#1e2bff', yellow: '#ffe01a', ink: '#0b0b0f', paper: '#f4f1ea', white: '#ffffff' };

/** One line per category for the genre slide. Jokes, not facts, and labelled that way. */
export const GENRE_QUIP: Record<string, string> = {
  Social: 'Your friends know you are online. They can see the green dot.',
  Entertainment: 'Apparently, this is your personality now.',
  Gaming: 'One more match. Famous last words.',
  'Tech & AI': "You're not just curious about the future. You're trying to get early access.",
  Education: 'You came for one fact. You stayed for the footnotes.',
  News: "You don't just follow the news. You refresh it.",
  Shopping: 'Window shopping, but make it a full-time job.',
  Productivity: 'Your to-do list has its own to-do list.',
  'Business & Finance': "Someone's building something. Or at least reading about it.",
  'Design & Creativity': 'Your imagination clearly has an unlimited subscription.',
  Travel: 'Your body is at home. Your tabs are on holiday.',
  Lifestyle: 'Recipes, routines and reasons to try something new.',
};

export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const hourName = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? 'AM' : 'PM'}`;
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Headline for the hours slide, chosen by when the busiest hour falls. */
export function hoursHeadline(h: number): [string, string] {
  if (h < 5) return ['THE WORLD WAS SLEEPING.', 'YOU WERE RESEARCHING.'];
  if (h < 9) return ['EARLY BIRD.', 'EARLIER TABS.'];
  if (h < 13) return ['MORNING PERSON?', 'YOUR BROWSER IS.'];
  if (h < 18) return ['PEAK HOURS:', 'OFFICE HOURS.'];
  return ['THE NIGHT SHIFT', `STARTS AT ${hourName(h)}.`];
}

/** The one habit that defines this person, from the first rule that their numbers meet. */
export function signatureHabit(f: Features, w: Wrapped): string {
  if (f.night >= 0.08) return `Browsing after midnight (${pct(f.night)} of visits)`;
  if (f.avgDistinctPerSession >= 5) return `${f.avgDistinctPerSession.toFixed(1)} sites per sitting`;
  if (w.rabbitHoles >= 3) return `${w.rabbitHoles} rabbit holes`;
  if (f.prodToDistraction >= 8) return `${f.prodToDistraction} work sessions that drifted`;
  if (f.revisitRatio >= 0.25) return 'Going back to check. Again.';
  if (f.topSiteShare >= 0.2) return `${pct(f.topSiteShare)} of visits to one site`;
  return `${w.activeDays} active days out of ${w.daysCovered}`;
}

export type CatName = Category;
