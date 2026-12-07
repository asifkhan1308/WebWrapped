import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RoastLevel, Wrapped } from '@core/analytics/types';
import { buildStory } from './slides';

interface Props {
  w: Wrapped;
  sample: boolean;
  onClose: () => void;
  onRoast: (r: RoastLevel) => void;
  onCards: () => void;
  onNumbers: () => void;
}

/** Full-screen player: arrows, swipe, tap zones, progress, skip and replay. */
export function Story({ w, sample, onClose, onRoast, onCards, onNumbers }: Props) {
  const slides = useMemo(() => buildStory(w), [w]);
  const [i, setI] = useState(0);
  const [run, setRun] = useState(0); // bump to replay entrance animations
  const reduce = useReducedMotion();
  const touch = useRef<{ x: number; y: number } | null>(null);
  const last = slides.length - 1;
  const go = useCallback((d: number) => setI((x) => Math.max(0, Math.min(last, x + d))), [last]);
  const s = slides[Math.min(i, last)];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'SELECT') return;
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(-1);
      else if (e.key === 'Escape') onClose();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [go, onClose]);
  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);

  const btn = 'rounded-full px-4 py-2 text-sm font-bold backdrop-blur';
  return (
    <div role="dialog" aria-modal="true" aria-label="Your Wrapped" className="fixed inset-0 z-50 flex flex-col overflow-hidden"
      style={{ background: s.bg, color: s.fg, transition: reduce ? 'none' : 'background-color .5s, color .5s' }}
      onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={(e) => {
        const t = touch.current; touch.current = null;
        if (!t) return;
        const dx = e.changedTouches[0].clientX - t.x, dy = e.changedTouches[0].clientY - t.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
      }}>
      <div className="z-20 flex gap-1 px-4 pt-3" role="progressbar" aria-valuemin={1} aria-valuenow={i + 1} aria-valuemax={slides.length} aria-label={`Slide ${i + 1} of ${slides.length}: ${s.title}`}>
        {slides.map((x, k) => <button key={x.key} aria-label={`Go to ${x.title}`} onClick={() => setI(k)} className="h-1.5 flex-1 rounded-full" style={{ background: 'currentColor', opacity: k <= i ? 1 : 0.25 }} />)}
      </div>
      <div className="z-20 flex flex-wrap items-center justify-between gap-2 px-4 pt-3">
        <span className="text-xs font-bold uppercase tracking-wide opacity-70">{sample ? 'Sample Wrapped · made-up data' : 'WebWrapped'} · {i + 1}/{slides.length}</span>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="roast">Roast level</label>
          <select id="roast" value={w.roast} onChange={(e) => onRoast(e.target.value as RoastLevel)} className={`${btn} bg-black/20 text-inherit`} style={{ color: 'inherit' }}>
            <option value="gentle">Gentle</option><option value="sarcastic">Sarcastic</option><option value="savage">Savage</option>
          </select>
          {i < last && <button onClick={() => setI(last)} className={`${btn} bg-black/20`}>Skip</button>}
          <button onClick={onClose} className={`${btn} bg-black/20`} aria-label="Close the story">Close ✕</button>
        </div>
      </div>

      <div className="relative min-h-0 flex-1">
        <AnimatePresence mode="wait">
          <motion.section key={`${s.key}-${run}`} className="absolute inset-0 overflow-y-auto overflow-x-hidden px-5 pb-40 pt-4 sm:pb-24 sm:px-12 lg:px-20"
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: 80 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, x: -80 }}
            transition={{ duration: reduce ? 0.15 : 0.35, ease: [0.22, 1, 0.36, 1] }}>
            <div className="mx-auto flex min-h-full max-w-6xl flex-col [container-type:inline-size]">{s.render()}</div>
          </motion.section>
        </AnimatePresence>
        {i < last && <>
          <button aria-label="Previous slide" tabIndex={-1} onClick={() => go(-1)} className="absolute inset-y-0 left-0 z-10 w-[18%] cursor-w-resize opacity-0" />
          <button aria-label="Next slide" tabIndex={-1} onClick={() => go(1)} className="absolute inset-y-0 right-0 z-10 w-[18%] cursor-e-resize opacity-0" />
        </>}
      </div>

      <div className="absolute inset-x-0 bottom-0 z-20 flex flex-wrap justify-center gap-2 px-4 pb-4">
        <button onClick={() => go(-1)} disabled={i === 0} className={`${btn} bg-black/25 disabled:opacity-30`}>← Back</button>
        {i < last ? (
          <button onClick={() => go(1)} className={`${btn} bg-black/40`}>Next →</button>
        ) : (
          <>
            <button onClick={onCards} className={`${btn} bg-ink text-lime`}>Make a share card</button>
            <button onClick={() => { setI(0); setRun((r) => r + 1); }} className={`${btn} bg-black/25`}>↺ Replay</button>
            <button onClick={onNumbers} className={`${btn} bg-black/25`}>See the numbers</button>
          </>
        )}
      </div>
    </div>
  );
}
