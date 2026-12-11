import { computeWrapped, periodFor, type PeriodChoice } from '@core/analytics/compute';
import type { Settings, Wrapped } from '@core/analytics/types';
import type { Visit } from '@core/db/db';
import { siteFromUrl } from '@core/shared/domain';
import type { Rec } from './import/parse';

export type Range = 'all' | '30' | '90' | { kind: 'month'; year: number; month: number };

/** Turn whatever someone typed ("https://www.Bank.com/x") into a site name. */
export const normaliseSite = (input: string): string | null => {
  const t = input.trim().toLowerCase();
  return t ? siteFromUrl(/^https?:\/\//.test(t) ? t : `https://${t}`) : null;
};

/**
 * Runs the shared engine on imported records. "Now" is the last visit in the file,
 * so an export made months ago still gives a full period instead of an empty one.
 */
export function wrap(records: Rec[], range: Range, settings: Settings): Wrapped {
  const visits: Visit[] = records.map((r, i) => ({ visitId: String(i), site: r.site, ts: r.ts, transition: r.transition, urlHash: '', isLocal: true, niche: r.niche }));
  const first = records[0]?.ts ?? Date.now();
  const last = records[records.length - 1]?.ts ?? Date.now();
  const end = last + 1;
  const choice: PeriodChoice = range === 'all' ? { kind: 'custom', from: first, to: end } : range;
  return computeWrapped(visits, periodFor(choice, end), {}, [], settings);
}

/** Months the file covers, newest first, for the period picker. */
export function monthsIn(records: Rec[]) {
  const seen = new Map<string, { year: number; month: number; n: number }>();
  for (const r of records) {
    const d = new Date(r.ts);
    const k = `${d.getFullYear()}-${d.getMonth()}`;
    const m = seen.get(k) ?? { year: d.getFullYear(), month: d.getMonth(), n: 0 };
    m.n++;
    seen.set(k, m);
  }
  return [...seen.values()].filter((m) => m.n >= 50).sort((a, b) => b.year - a.year || b.month - a.month);
}
