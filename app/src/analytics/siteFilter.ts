import { label, type Category } from '../categories/catalogue';
import type { SiteStat } from './types';

export type SiteSort = 'visits' | 'days' | 'domain';
export type SiteStatusFilter = 'all' | 'returning' | 'new';

export interface SiteFilterState {
  query: string;
  category: Category | 'all';
  status: SiteStatusFilter;
  sort: SiteSort;
}

export const DEFAULT_SITE_FILTER: SiteFilterState = {
  query: '',
  category: 'all',
  status: 'all',
  sort: 'visits',
};

/** Normalize user search text so pasted URLs ("https://www.Figma.com/design") match domains cleanly. */
export function normalizeSiteQuery(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return '';
  const withoutProtocol = trimmed.replace(/^https?:\/\//, '').replace(/^www\./, '');
  const slashIndex = withoutProtocol.indexOf('/');
  return slashIndex >= 0 ? withoutProtocol.slice(0, slashIndex) : withoutProtocol;
}

export function filterSites(sites: SiteStat[], filter: SiteFilterState): SiteStat[] {
  const rawQuery = filter.query.trim().toLowerCase();
  const normalizedQuery = normalizeSiteQuery(filter.query);

  const matched = sites.filter((site) => {
    if (filter.category !== 'all' && site.category !== filter.category) return false;
    if (filter.status === 'new' && !site.isNew) return false;
    if (filter.status === 'returning' && site.isNew) return false;
    if (rawQuery) {
      const domain = site.domain.toLowerCase();
      const catName = label(site.category).toLowerCase();
      const catId = site.category.toLowerCase();
      const matchesDomain = domain.includes(rawQuery) || (normalizedQuery.length > 0 && domain.includes(normalizedQuery));
      const matchesCategory = catName.includes(rawQuery) || catId.includes(rawQuery);
      if (!matchesDomain && !matchesCategory) return false;
    }
    return true;
  });

  const sorted = [...matched];
  if (filter.sort === 'domain') {
    sorted.sort((a, b) => a.domain.localeCompare(b.domain));
  } else if (filter.sort === 'days') {
    sorted.sort((a, b) => b.days - a.days || b.visits - a.visits || a.domain.localeCompare(b.domain));
  } else {
    sorted.sort((a, b) => b.visits - a.visits || b.days - a.days || a.domain.localeCompare(b.domain));
  }
  return sorted;
}

export interface SiteCategoryOption {
  category: Category;
  label: string;
  sites: number;
  visits: number;
}

/** Distinct categories present in the period's visited sites, ordered by visits descending. */
export function availableSiteCategories(sites: SiteStat[]): SiteCategoryOption[] {
  const counts = new Map<Category, { sites: number; visits: number }>();
  for (const s of sites) {
    const entry = counts.get(s.category) ?? { sites: 0, visits: 0 };
    entry.sites += 1;
    entry.visits += s.visits;
    counts.set(s.category, entry);
  }
  return [...counts.entries()]
    .map(([category, stats]) => ({ category, label: label(category), sites: stats.sites, visits: stats.visits }))
    .sort((a, b) => b.visits - a.visits || a.label.localeCompare(b.label));
}

export interface SiteFilterSummary {
  siteCount: number;
  totalSites: number;
  visitCount: number;
  visitShare: number;
}

export function summarizeFiltered(filtered: SiteStat[], totalSites: number, totalVisits: number): SiteFilterSummary {
  const visitCount = filtered.reduce((sum, s) => sum + s.visits, 0);
  return {
    siteCount: filtered.length,
    totalSites,
    visitCount,
    visitShare: totalVisits > 0 ? visitCount / totalVisits : 0,
  };
}

export function hasActiveSiteFilter(filter: SiteFilterState): boolean {
  return filter.query.trim().length > 0 || filter.category !== 'all' || filter.status !== 'all' || filter.sort !== 'visits';
}
