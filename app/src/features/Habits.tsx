import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { db, getMeta, setMeta } from '../db/db';
import { DEFAULT_HABITS, dayStart, streak, suggestLimits, todayCounts, weekCount, type Habits } from '../habits/habits';
import { siteFromUrl } from '../shared/domain';
import { fmtNum } from '../ui/format';
import { requestTabs, send } from '../ui/useStatus';

const DAY = 86_400_000;
const btn = 'rounded-full px-4 py-2 text-sm font-bold';

async function loadHabits(): Promise<Habits> { return { ...DEFAULT_HABITS, ...(await getMeta<Partial<Habits>>('habits', {})) }; }
/** Read-modify-write so we never overwrite what the background just logged. */
async function patchHabits(f: (h: Habits) => Habits) {
  await setMeta('habits', f(await loadHabits()));
  await send({ type: 'habits:sync' });
}

export function HabitsPage() {
  const now = Date.now();
  const visits = useLiveQuery(() => db.visits.where('ts').aboveOrEqual(dayStart(now) - 31 * DAY).toArray(), []);
  const overrides = useLiveQuery(() => getMeta<Record<string, never>>('overrides', {}), []);
  const [h, setH] = useState<Habits | null>(null);
  const [canBlock, setCanBlock] = useState(false);
  const [draft, setDraft] = useState<Record<string, number>>({});
  const [blockSite, setBlockSite] = useState('');
  const [mins, setMins] = useState(25);

  const reload = async () => {
    setH(await loadHabits());
    setCanBlock(await chrome.permissions.contains({ permissions: ['tabs'] }));
  };
  useEffect(() => { reload(); const id = setInterval(reload, 5000); return () => clearInterval(id); }, []);
  const change = async (f: (h: Habits) => Habits) => { await patchHabits(f); await reload(); };

  if (!h || !visits) return <p className="mt-8 text-white/60">Loading…</p>;
  const counts = todayCounts(visits, now);
  const sugg = suggestLimits(visits, now, overrides ?? {}, h.limits.map((l) => l.site));
  const st = streak(visits, h.limits, now);
  const focusLeft = h.focus && h.focus.until > now ? Math.ceil((h.focus.until - now) / 60_000) : 0;
  const focusSites = [...new Set([...h.limits.map((l) => l.site), ...h.always])];

  async function ensureBlocking() {
    if (canBlock) return true;
    const ok = await requestTabs(); // has to run inside the click
    setCanBlock(ok);
    return ok;
  }

  return (
    <>
      <h1 className="font-display text-5xl font-black leading-none tracking-tight">Habits</h1>
      <p className="mt-3 max-w-2xl text-white/70">Daily caps built from your own last 30 days. Counted in <b>page visits</b>, not time. Everything stays on this computer.</p>

      <div className="mt-8 grid max-w-3xl grid-cols-1 gap-6">
        <section className="rounded-3xl p-6" style={{ background: 'linear-gradient(120deg,#1b1340,#2a0f3a)' }}>
          {h.limits.length === 0 ? (
            <p className="text-lg">No caps yet. Pick one below and your streak starts today.</p>
          ) : (
            <div className="flex flex-wrap items-end gap-8">
              <div><div className="font-display text-6xl font-black text-lime">{st.days}</div><div className="text-sm uppercase tracking-wide text-white/60">day{st.days === 1 ? '' : 's'} under every cap</div></div>
              <div><div className="font-display text-3xl font-black">{weekCount(h.stops, now)}</div><div className="text-xs uppercase text-white/60">stopped this week</div></div>
              <div><div className="font-display text-3xl font-black text-coral">{weekCount(h.caves, now)}</div><div className="text-xs uppercase text-white/60">caved this week</div></div>
              {!st.today && <p className="w-full text-sm text-coral">Over a cap today, so today won't count. Tomorrow's a clean slate.</p>}
            </div>
          )}
        </section>

        {sugg.length > 0 && (
          <section className="rounded-3xl bg-white/5 p-5">
            <h2 className="font-display text-lg font-black">Suggested from your real usage</h2>
            <p className="mt-1 text-sm text-white/60">Sites you opened on at least 5 of the last 30 days. Each suggestion is about 30% under your usual day.</p>
            <ul className="mt-4 space-y-3">
              {sugg.map((s) => {
                const v = draft[s.site] ?? s.suggested;
                return (
                  <li key={s.site} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white/5 p-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-bold">{s.site}</div>
                      <div className="text-xs text-white/60">~{fmtNum(Math.round(s.avg))} visits on a usual day · peak {fmtNum(s.peak)} · {s.days} of 30 days</div>
                    </div>
                    <label className="flex items-center gap-2 text-sm">Cap
                      <input type="number" min={1} max={999} value={v} onChange={(e) => setDraft({ ...draft, [s.site]: Math.max(1, Number(e.target.value) || 1) })} className="w-20 rounded-lg bg-white/10 px-2 py-1" aria-label={`Daily cap for ${s.site}`} />
                    </label>
                    <button onClick={() => change((x) => ({ ...x, limits: [...x.limits, { site: s.site, max: v, since: Date.now() }] }))} className={`${btn} bg-lime text-ink`}>Set cap</button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section className="rounded-3xl bg-white/5 p-5">
          <h2 className="font-display text-lg font-black">Your caps today</h2>
          {h.limits.length === 0 ? <p className="mt-2 text-sm text-white/60">{sugg.length ? 'Nothing capped yet.' : 'Not enough history yet to suggest caps. Browse for a few days and come back.'}</p> : (
            <ul className="mt-4 space-y-3">
              {h.limits.map((l) => {
                const c = counts.get(l.site) ?? 0;
                const pct = Math.min(1, c / l.max);
                const over = c >= l.max;
                return (
                  <li key={l.site} className="rounded-2xl bg-white/5 p-3">
                    <div className="flex items-center gap-3">
                      <div className="min-w-0 flex-1 truncate font-bold">{l.site}</div>
                      <div className={`text-sm font-bold ${over ? 'text-coral' : 'text-white/80'}`}>{c} / {l.max}</div>
                      <input type="number" min={1} max={999} value={l.max} aria-label={`Change cap for ${l.site}`} onChange={(e) => { const m = Math.max(1, Number(e.target.value) || 1); change((x) => ({ ...x, limits: x.limits.map((y) => y.site === l.site ? { ...y, max: m } : y) })); }} className="w-16 rounded-lg bg-white/10 px-2 py-1 text-sm" />
                      <button aria-label={`Remove cap for ${l.site}`} onClick={() => change((x) => ({ ...x, limits: x.limits.filter((y) => y.site !== l.site) }))} className="text-white/60">✕</button>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full transition-all" style={{ width: `${pct * 100}%`, background: over ? '#ff5a5a' : pct > 0.75 ? '#ffb020' : '#c8ff1f' }} /></div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-3xl bg-white/5 p-5">
          <h2 className="font-display text-lg font-black">Focus mode <span className="ml-1 rounded-full bg-white/10 px-2 py-0.5 align-middle text-xs font-bold">opt-in</span></h2>
          <p className="mt-1 text-sm text-white/60">When a blocked site opens, the tab goes to a WebWrapped page instead. You can always let yourself in for 5 minutes. {canBlock ? '' : 'Turning any of this on asks Chrome to let WebWrapped see which site a tab is on.'}</p>

          <label className="mt-4 flex items-start gap-3"><input type="checkbox" className="mt-1 h-5 w-5" checked={h.blockOnLimit} onChange={async (e) => { const on = e.target.checked; if (on && !(await ensureBlocking())) return; change((x) => ({ ...x, blockOnLimit: on })); }} /><span><b>Block a site once it hits its cap</b><span className="block text-sm text-white/60">Until midnight. Caps you haven't hit stay open.</span></span></label>

          <div className="mt-5 rounded-2xl bg-white/5 p-4">
            {focusLeft > 0 ? (
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex-1"><div className="font-display text-3xl font-black text-lime">{focusLeft} min left</div><div className="text-sm text-white/60">Blocking {h.focus!.sites.length} site{h.focus!.sites.length === 1 ? '' : 's'}.</div></div>
                <button onClick={async () => { await send({ type: 'focus:stop' }); reload(); }} className={`${btn} bg-white/10`}>End early</button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex-1"><b>Focus session</b><div className="text-sm text-white/60">{focusSites.length ? `Blocks ${focusSites.length} site${focusSites.length === 1 ? '' : 's'}: your capped sites and your block list.` : 'Set a cap or add a site to the block list first.'}</div></div>
                <div className="flex gap-1">{[25, 50, 90].map((m) => <button key={m} onClick={() => setMins(m)} className={`${btn} ${mins === m ? 'bg-white text-ink' : 'bg-white/10'}`}>{m}m</button>)}</div>
                <button disabled={!focusSites.length} onClick={async () => { if (!(await ensureBlocking())) return; await send({ type: 'focus:start', minutes: mins, sites: focusSites }); reload(); }} className={`${btn} bg-lime text-ink disabled:opacity-40`}>Start</button>
              </div>
            )}
          </div>

          <div className="mt-5">
            <b>Block list</b>
            <p className="text-sm text-white/60">Blocked all the time, until you take them off.</p>
            <form className="mt-2 flex gap-2" onSubmit={async (e) => { e.preventDefault(); const s = siteFromUrl(/^https?:/.test(blockSite) ? blockSite : `https://${blockSite.trim()}`); if (!s) return; if (!(await ensureBlocking())) return; setBlockSite(''); change((x) => ({ ...x, always: [...new Set([...x.always, s])] })); }}>
              <input value={blockSite} onChange={(e) => setBlockSite(e.target.value)} placeholder="e.g. reddit.com" aria-label="Site to block" className="min-w-0 flex-1 rounded-lg bg-white/10 px-3 py-2" />
              <button className={`${btn} bg-coral text-ink`}>Block</button>
            </form>
            <ul className="mt-3 flex flex-wrap gap-2">{h.always.map((s) => <li key={s} className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm">{s}<button aria-label={`Unblock ${s}`} onClick={() => change((x) => ({ ...x, always: x.always.filter((y) => y !== s) }))} className="text-white/60">✕</button></li>)}</ul>
          </div>
          {canBlock && <p className="mt-4 text-xs text-white/40">Blocking only works in normal windows, not Incognito. It's a nudge, not a lock: you can switch it off here any time.</p>}
        </section>
      </div>
    </>
  );
}
