import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Wrapped } from '../analytics/types';
import { ShareStudio } from './ShareCard';
import type { RoastLevel } from '../analytics/types';
import { buildSlides } from './slides';

export function Player({ w, onClose, onSave, onRoast }: { w: Wrapped; onClose: () => void; onSave?: () => Promise<void>; onRoast?: (r: RoastLevel) => void }) {
  const [saved, setSaved] = useState(false);
  const slides = useMemo(() => buildSlides(w), [w]);
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  const touch = useRef<number | null>(null);
  const go = useCallback((d: number) => setI((x) => Math.max(0, Math.min(slides.length - 1, x + d))), [slides.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, onClose]);

  const s = slides[i];
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col"
      style={{ background: s.bg, color: s.fg, transition: reduce ? 'none' : 'background 0.4s' }}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        touch.current = null;
      }}
    >
      <div className="flex gap-1 p-4" role="progressbar" aria-valuenow={i + 1} aria-valuemax={slides.length}>
        {slides.map((x, k) => (
          <div key={x.key} className="h-1 flex-1 rounded-full" style={{ background: 'currentColor', opacity: k <= i ? 1 : 0.25 }} />
        ))}
      </div>
      <div className="absolute right-4 top-8 z-10 flex items-center gap-2">
        {onRoast && (
          <select aria-label="Roast intensity" value={w.roast} onChange={(e) => onRoast(e.target.value as RoastLevel)} className="rounded-full bg-black/30 px-3 py-1 text-sm font-bold text-white">
            <option value="gentle">Gentle</option><option value="sarcastic">Sarcastic</option><option value="savage">Savage (still kind)</option>
          </select>
        )}
        <button onClick={onClose} className="rounded-full bg-black/20 px-3 py-1 text-sm font-bold">Close ✕</button>
      </div>
      <div className="relative flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.section
            key={s.key}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0.12 : 0.3 }}
            className="mx-auto flex min-h-full max-w-3xl flex-col justify-center gap-6 px-6 pb-24 pt-8"
          >
            {s.render(w)}
            {s.key === 'finale' && <div className="rounded-2xl bg-ink p-5 text-white"><ShareStudio w={w} /></div>}
            {s.key === 'finale' && onSave && (
              <button disabled={saved} onClick={async () => { await onSave(); setSaved(true); }} className="self-start rounded-full bg-black/30 px-5 py-2 text-sm font-bold disabled:opacity-60">
                {saved ? 'Saved ✓' : 'Save this Wrapped'}
              </button>
            )}
          </motion.section>
        </AnimatePresence>
        {/* click zones */}
        <button aria-label="Previous slide" onClick={() => go(-1)} className="absolute inset-y-0 left-0 w-1/5 cursor-w-resize opacity-0" />
        {s.key !== 'finale' && <button aria-label="Next slide" onClick={() => go(1)} className="absolute inset-y-0 right-0 w-1/5 cursor-e-resize opacity-0" />}
      </div>
      <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-3">
        <button onClick={() => go(-1)} disabled={i === 0} className="rounded-full bg-black/20 px-5 py-2 font-bold disabled:opacity-30">← Back</button>
        <button onClick={() => go(1)} disabled={i === slides.length - 1} className="rounded-full bg-black/30 px-5 py-2 font-bold disabled:opacity-30">Next →</button>
      </div>
    </div>
  );
}
