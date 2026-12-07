import { useCallback, useEffect, useState } from 'react';
import { computeWrapped, periodFor, type PeriodChoice } from '../analytics/compute';
import { DEFAULT_SETTINGS, type Settings, type Wrapped } from '../analytics/types';
import { getSettings, saveSettings } from '../collector/policy';
import { db, getMeta } from '../db/db';

export function useSettings() {
  const [settings, setS] = useState<Settings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { getSettings().then((s) => { setS(s); setLoaded(true); }); }, []);
  const update = useCallback(async (patch: Partial<Settings>) => {
    setS((cur) => { const next = { ...cur, ...patch }; saveSettings(next); return next; });
  }, []);
  const reload = useCallback(async () => setS(await getSettings()), []);
  return { settings, update, reload, loaded };
}

/** Recomputes whenever the period, settings or stored visit count change. Pure maths over local data. */
export function useWrapped(choice: PeriodChoice, settings: Settings, loaded: boolean, visitCount: number | undefined) {
  const [w, setW] = useState<Wrapped | null>(null);
  const key = JSON.stringify([choice, settings]);
  useEffect(() => {
    if (!loaded || !visitCount) { setW(null); return; }
    let live = true;
    (async () => {
      const [all, segs, overrides] = await Promise.all([db.visits.toArray(), db.segments.toArray(), getMeta('overrides', {})]);
      if (live) setW(computeWrapped(all, periodFor(choice), overrides, segs, settings));
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, loaded, visitCount]);
  return w;
}
