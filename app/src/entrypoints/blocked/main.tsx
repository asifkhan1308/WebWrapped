import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import '../../assets/app.css';
import { db, getMeta } from '../../db/db';
import { blockLines, dayStart, DEFAULT_HABITS, weekCount, type BlockReason, type Habits } from '../../habits/habits';
import { send } from '../../ui/useStatus';

const q = new URLSearchParams(location.search);
const site = q.get('site') ?? 'this site';
const why = (['limit', 'focus', 'always'].includes(q.get('why') ?? '') ? q.get('why') : 'always') as BlockReason;
const back = (() => { try { const u = decodeURIComponent(location.hash.slice(1)); return /^https?:\/\//i.test(u) ? u : null; } catch { return null; } })();

function Blocked() {
  const [info, setInfo] = useState<{ h: Habits; today: number } | null>(null);
  const [hold, setHold] = useState(0);
  useEffect(() => {
    (async () => {
      const h = { ...DEFAULT_HABITS, ...(await getMeta<Partial<Habits>>('habits', {})) };
      const today = await db.visits.where('ts').aboveOrEqual(dayStart(Date.now())).filter((v) => v.site === site).count();
      setInfo({ h, today });
    })();
  }, []);
  // "let me in" needs a 3-second hold: enough friction to make it a decision
  useEffect(() => {
    if (hold <= 0 || hold >= 100) return;
    const id = setTimeout(() => setHold((x) => x + 100 / 30), 100);
    return () => clearTimeout(id);
  }, [hold]);
  useEffect(() => {
    if (hold < 100) return;
    (async () => { await send({ type: 'habits:pass', site }); location.replace(back ?? `https://${site}`); })();
  }, [hold]);

  const max = info?.h.limits.find((l) => l.site === site)?.max;
  const L = blockLines(site, why, info?.today ?? 0, info ? weekCount(info.h.caves, Date.now()) : 0, max);
  const focusLeft = info?.h.focus ? Math.max(0, Math.ceil((info.h.focus.until - Date.now()) / 60_000)) : 0;
  const leave = async () => { const t = await chrome.tabs.getCurrent(); if (t?.id !== undefined) chrome.tabs.remove(t.id); };

  return (
    <main className="grid min-h-screen place-items-center p-6" style={{ background: 'radial-gradient(1200px 600px at 20% 10%,#3a1060,transparent),radial-gradient(900px 500px at 90% 90%,#0b3a4a,transparent),#0e0e12' }}>
      <div className="w-full max-w-xl text-center">
        <div className="mx-auto mb-6 inline-block rounded-full bg-cobalt px-3 py-1 text-xs font-bold">WebWrapped · {why === 'focus' ? 'focus session' : why === 'limit' ? 'daily cap' : 'block list'}</div>
        <h1 className="font-display text-[clamp(52px,14vw,112px)] font-black leading-none tracking-tight" style={{ background: 'linear-gradient(110deg,#c8ff1f,#ff3d9a,#7a2bff,#1fd5ff)', WebkitBackgroundClip: 'text', color: 'transparent' }}>{L.head}</h1>
        <p className="mx-auto mt-6 max-w-md text-xl text-white/85">{L.body}</p>
        {why === 'focus' && focusLeft > 0 && <p className="mt-3 font-display text-2xl font-black text-lime">{focusLeft} min to go</p>}
        <p className="mt-4 text-sm text-white/50">{L.caved}</p>
        <div className="mt-10 flex flex-col items-center gap-3">
          <button onClick={leave} className="w-full max-w-xs rounded-full bg-lime py-3 font-display text-lg font-black text-ink">CLOSE THIS TAB</button>
          <button
            onPointerDown={() => setHold(1)} onPointerUp={() => setHold((x) => (x >= 100 ? x : 0))} onPointerLeave={() => setHold((x) => (x >= 100 ? x : 0))}
            onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && hold === 0) setHold(1); }} onKeyUp={() => setHold((x) => (x >= 100 ? x : 0))}
            className="relative w-full max-w-xs overflow-hidden rounded-full bg-white/10 py-3 text-sm font-bold text-white/80">
            <span className="absolute inset-y-0 left-0 bg-coral/60" style={{ width: `${Math.min(100, hold)}%` }} aria-hidden />
            <span className="relative">{hold > 0 && hold < 100 ? 'Keep holding… (this counts as caving)' : 'Hold to let me in for 5 minutes'}</span>
          </button>
        </div>
        <p className="mt-10 text-xs text-white/40">Change caps and focus mode in WebWrapped → Habits. Nothing here left your computer.</p>
      </div>
    </main>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(<Blocked />);
