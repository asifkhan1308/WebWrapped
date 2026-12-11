import { db, getMeta, setMeta } from '../db/db';
import { rebuildAggregates } from '../db/aggregate';
import { siteFromUrl } from '../shared/domain';
import { DEFAULT_SETTINGS, type Settings } from '../analytics/types';

export const getSettings = async (): Promise<Settings> => ({ ...DEFAULT_SETTINGS, ...(await getMeta<Partial<Settings>>('settings', {})) });
export const saveSettings = (s: Settings) => setMeta('settings', s);
export const isPaused = () => getMeta<boolean>('paused', false);

/** Collection policy: paused means nothing is recorded at all; excluded domains are never stored. */
export async function collectionPolicy() {
  const [paused, s] = await Promise.all([isPaused(), getSettings()]);
  return { paused, excluded: new Set(s.excluded), niches: s.deepNiches !== false };
}

/** Normalise whatever the person typed ("https://www.Reddit.com/r/x") to the registrable domain. */
export const normaliseDomain = (input: string): string | null => {
  const t = input.trim().toLowerCase();
  if (!t) return null;
  return siteFromUrl(/^https?:\/\//.test(t) ? t : `https://${t}`);
};

/** Add an exclusion AND delete what was already stored for that domain. */
export async function excludeDomain(input: string): Promise<string | null> {
  const d = normaliseDomain(input);
  if (!d) return null;
  const s = await getSettings();
  if (!s.excluded.includes(d)) await saveSettings({ ...s, excluded: [...s.excluded, d].sort() });
  await db.visits.where('site').equals(d).delete();
  await db.segments.where('site').equals(d).delete();
  await rebuildAggregates();
  return d;
}
export async function unexcludeDomain(d: string) {
  const s = await getSettings();
  await saveSettings({ ...s, excluded: s.excluded.filter((x) => x !== d) });
}
