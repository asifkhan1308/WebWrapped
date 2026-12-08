import { AWARD_DEFS } from './awards';
import { MODE_NAMES } from './roast';
import type { Award, Insight, Kind, Mode } from './types';

export type InsightKindFilter = 'all' | Kind;
export type InsightModeFilter = 'all' | Mode;
export type InsightSort = 'default' | 'category' | 'voice';

export type AwardCategory = 'habits' | 'curiosity' | 'interests' | 'identity';
export type AwardCategoryFilter = 'all' | AwardCategory;
export type AwardStatusFilter = 'all' | 'earned' | 'locked';
export type AwardSort = 'default' | 'earned-first' | 'locked-first' | 'category' | 'name';

export const AWARD_CATEGORY_ORDER: AwardCategory[] = ['habits', 'curiosity', 'interests', 'identity'];

export const AWARD_CATEGORY_LABELS: Record<AwardCategory, string> = {
  habits: 'Habits',
  curiosity: 'Curiosity',
  interests: 'Interests',
  identity: 'Identity',
};

export const AWARD_CATEGORY_BY_ID: Record<string, AwardCategory> = {
  tabcollector: 'habits',
  procrastinator: 'habits',
  sleep: 'habits',
  overthinker: 'habits',
  online: 'habits',
  fbi: 'curiosity',
  wikipedia: 'curiosity',
  intern: 'curiosity',
  rabbithole: 'curiosity',
  academic: 'curiosity',
  ceo: 'interests',
  chaos: 'interests',
  window: 'interests',
  hoarder: 'interests',
  main: 'identity',
};

const KIND_ORDER: Record<Kind, number> = { stat: 0, interpretation: 1, joke: 2 };
const AWARD_CAT_RANK: Record<AwardCategory, number> = { habits: 0, curiosity: 1, interests: 2, identity: 3 };

export function awardCategoryFor(id: string): AwardCategory {
  return AWARD_CATEGORY_BY_ID[id] ?? 'habits';
}

export interface InsightFilterOptions {
  kind: InsightKindFilter;
  mode: InsightModeFilter;
  sort: InsightSort;
}

export function filterAndSortInsights(insights: Insight[], opts: InsightFilterOptions): Insight[] {
  const filtered = insights.filter((item) => {
    if (opts.kind !== 'all' && item.kind !== opts.kind) return false;
    if (opts.mode !== 'all' && item.mode !== opts.mode) return false;
    return true;
  });

  if (opts.sort === 'default') return filtered;

  return [...filtered].sort((a, b) => {
    if (opts.sort === 'category') {
      return KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || MODE_NAMES[a.mode].localeCompare(MODE_NAMES[b.mode]);
    }
    return MODE_NAMES[a.mode].localeCompare(MODE_NAMES[b.mode]) || KIND_ORDER[a.kind] - KIND_ORDER[b.kind];
  });
}

export interface AwardItem {
  id: string;
  name: string;
  glyph: string;
  colour: string;
  rule: string;
  minData: string;
  category: AwardCategory;
  earned: boolean;
  description: string | null;
}

export function buildAwardItems(earnedAwards: Award[]): AwardItem[] {
  const byId = new Map(earnedAwards.map((a) => [a.id, a]));
  return AWARD_DEFS.map((d) => {
    const earned = byId.get(d.id);
    return {
      id: d.id,
      name: d.name,
      glyph: d.glyph,
      colour: d.colour,
      rule: d.rule,
      minData: d.minData,
      category: awardCategoryFor(d.id),
      earned: !!earned,
      description: earned?.description ?? null,
    };
  });
}

export interface AwardFilterOptions {
  status: AwardStatusFilter;
  category: AwardCategoryFilter;
  sort: AwardSort;
}

export function filterAndSortAwards(items: AwardItem[], opts: AwardFilterOptions): AwardItem[] {
  const filtered = items.filter((item) => {
    if (opts.status === 'earned' && !item.earned) return false;
    if (opts.status === 'locked' && item.earned) return false;
    if (opts.category !== 'all' && item.category !== opts.category) return false;
    return true;
  });

  if (opts.sort === 'default') return filtered;

  return [...filtered].sort((a, b) => {
    if (opts.sort === 'earned-first') {
      return Number(b.earned) - Number(a.earned) || a.name.localeCompare(b.name);
    }
    if (opts.sort === 'locked-first') {
      return Number(a.earned) - Number(b.earned) || a.name.localeCompare(b.name);
    }
    if (opts.sort === 'category') {
      return AWARD_CAT_RANK[a.category] - AWARD_CAT_RANK[b.category] || Number(b.earned) - Number(a.earned) || a.name.localeCompare(b.name);
    }
    return a.name.localeCompare(b.name);
  });
}
