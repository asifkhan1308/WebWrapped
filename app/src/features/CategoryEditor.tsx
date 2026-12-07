import { useEffect, useState } from 'react';
import { CATEGORIES, categorise, type Category } from '../categories/catalogue';
import { db, getMeta, setMeta } from '../db/db';

const OPTIONS: Category[] = [...CATEGORIES, 'Other', 'Private'];

/** Lets people fix wrong categories. "Private" hides a site from every slide and card. */
export function CategoryEditor() {
  const [sites, setSites] = useState<{ domain: string; visitCount: number }[]>([]);
  const [overrides, setOverrides] = useState<Record<string, Category>>({});

  useEffect(() => {
    (async () => {
      setOverrides(await getMeta('overrides', {}));
      setSites(await db.sites.orderBy('visitCount').reverse().limit(40).toArray());
    })();
  }, []);

  async function change(domain: string, value: Category | '') {
    const next = { ...overrides };
    if (value === '') delete next[domain];
    else next[domain] = value;
    setOverrides(next);
    await setMeta('overrides', next);
  }

  if (!sites.length) return <p className="mt-3 text-sm text-white/50">No sites yet.</p>;
  return (
    <div className="mt-3 max-h-96 overflow-y-auto rounded-2xl bg-white/5 p-3">
      <p className="mb-2 text-xs text-white/50">Your 40 most-visited sites. Pick “Private” to keep a site out of every slide and card.</p>
      {sites.map((s) => (
        <div key={s.domain} className="flex items-center justify-between gap-3 py-1 text-sm">
          <span className="truncate">{s.domain} <span className="text-white/40">· {s.visitCount}</span></span>
          <select
            value={overrides[s.domain] ?? ''}
            onChange={(e) => change(s.domain, e.target.value as Category | '')}
            className="rounded-lg bg-ink px-2 py-1 text-white"
          >
            <option value="">Auto ({categorise(s.domain)})</option>
            {OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      ))}
    </div>
  );
}
