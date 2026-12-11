import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import '../../assets/app.css';
import { computeWrapped, periodFor } from '../../analytics/compute';
import { label } from '../../categories/catalogue';
import { getSettings } from '../../collector/policy';
import { db, getMeta, setMeta } from '../../db/db';
import type { Wrapped } from '../../analytics/types';
import { fmtNum } from '../../ui/format';
import { send, useStatus } from '../../ui/useStatus';
import { DEFAULT_HABITS, dayStart, streak, todayCounts, type Habits } from '../../habits/habits';

function Popup() {
  const { status, refresh } = useStatus();
  const [w, setW] = useState<Wrapped | null>(null);
  const [hab, setHab] = useState<{ h: Habits; over: number; near: string | null; streak: number; counts: Map<string, number> } | null>(null);
  const open = (hash = '') => chrome.tabs.create({ url: chrome.runtime.getURL(`/app.html${hash}`) });
  const ready = !!status && status.consent && status.historyGranted;

  useEffect(() => {
    if (!ready) return;
    (async () => {
      const [all, segs, ov, s] = await Promise.all([db.visits.toArray(), db.segments.toArray(), getMeta('overrides', {}), getSettings()]);
      setW(computeWrapped(all, periodFor('30'), ov, segs, s));
      const h = { ...DEFAULT_HABITS, ...(await getMeta<Partial<Habits>>('habits', {})) };
      const now = Date.now();
      const counts = todayCounts(all.filter((v) => v.ts >= dayStart(now)), now);
      const over = h.limits.filter((l) => (counts.get(l.site) ?? 0) >= l.max).length;
      const near = h.limits.map((l) => ({ l, c: counts.get(l.site) ?? 0 })).filter(({ l, c }) => c < l.max).sort((a, b) => b.c / b.l.max - a.c / a.l.max)[0];
      setHab({ h, over, counts, streak: streak(all, h.limits, now).days, near: near ? `${near.l.site} ${near.c}/${near.l.max}` : null });
    })();
  }, [ready, status?.visits]);

  const top = w?.categories[0];
  return (
    <div className="w-[320px] p-4">
      <div className="flex items-center justify-between">
        <div className="inline-block rounded-full bg-cobalt px-2 py-0.5 text-xs font-bold">WebWrapped</div>
        {ready && <span className={`text-xs font-bold ${status!.paused ? 'text-coral' : 'text-lime'}`}>{status!.paused ? '⏸ Paused' : '● Tracking'}</span>}
      </div>
      {!status ? <p className="mt-3 text-sm text-white/60">Loading…</p> : !ready ? (
        <p className="mt-3 text-sm text-white/80">Not set up yet. Nothing has been read from your history.</p>
      ) : (
        <>
          <p className="mt-3 text-xs uppercase tracking-wide text-white/50">Last 30 days</p>
          <div className="mt-1 grid grid-cols-3 gap-2 text-center">
            <Mini n={fmtNum(w?.visits ?? 0)} l="visits" /><Mini n={fmtNum(w?.uniqueSites ?? 0)} l="sites" /><Mini n={w?.curiosity != null ? String(w.curiosity) : '—'} l="curiosity" />
          </div>
          <p className="mt-3 text-sm text-white/80">{top ? <>Mostly <b className="text-lime">{label(top.category)}</b> ({Math.round(top.share * 100)}%).</> : 'No data in this period yet.'}</p>
          <p className="mt-1 text-xs text-white/50">{fmtNum(status.visits)} visits stored on this computer only.</p>
        </>
      )}
      {ready && hab && (
        <div className="mt-3 rounded-xl bg-white/5 p-3">
          {hab.h.limits.length === 0 ? (
            <button onClick={() => open('#habits')} className="w-full text-left text-sm"><b className="text-lime">🎯 Set daily caps</b><span className="block text-xs text-white/50">Suggested from your own last 30 days.</span></button>
          ) : (
            <div className="flex items-center gap-3">
              <div className="text-center"><div className="font-display text-2xl font-black text-lime">{hab.streak}</div><div className="text-[10px] uppercase text-white/50">streak</div></div>
              <div className="min-w-0 flex-1 text-xs text-white/70">
                {hab.over ? <b className="text-coral">{hab.over} cap{hab.over === 1 ? '' : 's'} used up today</b> : <b>All caps holding</b>}
                {hab.near && <span className="block truncate text-white/50">Closest: {hab.near}</span>}
              </div>
              <button onClick={() => open('#habits')} className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">Habits</button>
            </div>
          )}
          {hab.h.focus && hab.h.focus.until > Date.now()
            ? <button onClick={async () => { await send({ type: 'focus:stop' }); setHab({ ...hab, h: { ...hab.h, focus: null } }); }} className="mt-2 w-full rounded-full bg-cobalt py-1.5 text-xs font-bold">Focus on · {Math.ceil((hab.h.focus.until - Date.now()) / 60_000)} min left · end</button>
            : null}
        </div>
      )}
      {ready && <button onClick={() => open('#play')} className="mt-4 w-full rounded-full py-3 font-display text-lg font-black text-ink" style={{ background: 'linear-gradient(110deg,#c8ff1f,#ff3d9a,#7a2bff,#1fd5ff)' }}>▶ PLAY MY WRAPPED</button>}
      <div className="mt-2 flex gap-2">
        <button onClick={() => open()} className="flex-1 rounded-full bg-lime py-2 text-sm font-bold text-ink">{status?.consent ? 'Open WebWrapped' : 'Get started'}</button>
        {ready && <button onClick={async () => { await setMeta('paused', !status!.paused); refresh(); }} className="rounded-full bg-white/10 px-4 py-2 text-sm font-bold">{status!.paused ? 'Resume' : 'Pause'}</button>}
      </div>
    </div>
  );
}
const Mini = ({ n, l }: { n: string; l: string }) => <div className="rounded-xl bg-white/5 py-2"><div className="font-display text-xl font-black">{n}</div><div className="text-[10px] uppercase text-white/50">{l}</div></div>;

ReactDOM.createRoot(document.getElementById('root')!).render(<Popup />);
