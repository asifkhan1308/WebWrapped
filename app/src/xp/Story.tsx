import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RoastLevel, Wrapped } from '../analytics/types';
import type { Rewards } from './rewards';
import { captureFrame, shareBlob } from './share';
import { buildSlides, type Ctx } from './slides';
import { sound, type Sfx } from './sound';
import { Confetti, cq, P, type ConfettiHandle } from './ui';

export interface StoryProps {
  w: Wrapped; r: Rewards; level: RoastLevel; name: Ctx['name'];
  frame: React.RefObject<HTMLDivElement | null>;
  onClose: () => void; onReplay: () => void;
  extras: { label: string; onClick: () => void }[];
}

/** The playable story: tap right/left, hold to pause, arrows and space on a keyboard. */
export function Story({ w, r, level, name, frame, onClose, onReplay, extras }: StoryProps) {
  const slides = useMemo(() => buildSlides(w, r), [w, r]);
  const [i, setI] = useState(0);
  const [prog, setProg] = useState(0);
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const shaker = useRef<HTMLDivElement>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [muted, setMuted] = useState(sound.muted);
  const confetti = useRef<ConfettiHandle>(null);
  const holdT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const s = slides[i];
  const waiting = !!s.interactive && !done[s.key];
  const last = i === slides.length - 1;

  const go = useCallback((n: (cur: number) => number) => {
    setI((cur) => {
      const nx = Math.max(0, Math.min(slides.length - 1, n(cur)));
      if (nx !== cur) { setProg(0); sound.play('whoosh'); }
      return nx;
    });
  }, [slides.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = useCallback(() => go((c) => c + 1), [go]);
  const prev = useCallback(() => go((c) => c - 1), [go]);

  useEffect(() => { sound.setIntensity(s.intensity); }, [s]);

  // auto-advance; an interactive slide waits until played, then gives 4.5s to read
  useEffect(() => {
    if (last || paused || waiting) return;
    const ms = s.interactive ? 4500 : s.ms;
    let raf = 0;
    const t0 = performance.now() - prog * ms;
    const loop = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      setProg(p);
      if (p >= 1) next(); else raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [i, paused, waiting, last]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); if (!waiting) next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
      else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement) && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); setPaused((p) => !p); }
      else if (e.key === 'Escape') onClose();
      else if (e.key.toLowerCase() === 'm') toggleMute();
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleMute = () => { const m = !sound.muted; sound.setMuted(m); if (!m) sound.start(); setMuted(m); };
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(null), 2200); };
  const share = async () => {
    if (!frame.current) return;
    sound.play('click');
    setPaused(true);
    try {
      const blob = await captureFrame(frame.current);
      const res = await shareBlob(blob, `webwrapped-${s.key}.png`);
      if (res === 'downloaded') flash('Saved the image ✓ Post it to your story!');
      else if (res === 'shared') flash('Shared ✓');
    } catch { flash("Couldn't make the image. Try a screenshot."); }
    setPaused(false);
  };

  const ctx: Ctx = {
    w, r, level, name, extras,
    sfx: (x: Sfx) => sound.play(x), build: (t) => sound.build(t), drop: () => sound.drop(),
    shake: () => { const el = shaker.current; if (!el) return; el.classList.remove('xp-shake'); void el.offsetWidth; el.classList.add('xp-shake'); },
    confetti: (x, y, n) => confetti.current?.burst(x, y, n),
    done: () => setDone((d) => ({ ...d, [s.key]: true })),
    share, replay: onReplay, close: onClose,
  };

  const down = (e: React.PointerEvent) => { if ((e.target as HTMLElement).closest('button:not(.xp-tap), input')) return; held.current = false; holdT.current = setTimeout(() => { held.current = true; setPaused(true); }, 230); };
  const up = () => { if (holdT.current) clearTimeout(holdT.current); if (held.current) setPaused(false); };
  const tap = (dir: 1 | -1) => () => { if (held.current) { held.current = false; return; } if (dir === 1 && !waiting) next(); else if (dir === -1) prev(); };

  return (
    <div className="xp-fill" style={{ background: s.bg, color: s.fg, transition: 'background .35s ease' }}
      onPointerDown={down} onPointerUp={up} onPointerCancel={up}>
      <button data-nocapture aria-label="Previous" className="xp-tap" onClick={tap(-1)} style={{ left: 0, width: '30%', zIndex: 1 }} />
      <button data-nocapture aria-label="Next" className="xp-tap" onClick={tap(1)} style={{ right: 0, width: '70%', zIndex: 1 }} />

      <div ref={shaker} className="xp-fill" style={{ zIndex: 2, pointerEvents: 'none' }}>
        <AnimatePresence mode="wait">
          <motion.div key={s.key} className="xp-fill" initial={{ opacity: 0, scale: 1.06, filter: 'blur(8px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, scale: .96 }} transition={{ duration: .28 }}>
            <s.C c={ctx} />
          </motion.div>
        </AnimatePresence>
      </div>
      <Confetti ref={confetti} />

      {/* progress + controls (left out of shared images) */}
      <div data-nocapture style={{ position: 'absolute', left: cq(3), right: cq(3), top: cq(3), zIndex: 40, display: 'flex', gap: cq(.8) }}>
        {slides.map((x, k) => (
          <span key={x.key} style={{ flex: 1, height: cq(.9), borderRadius: 99, background: 'currentColor', opacity: .25, position: 'relative', overflow: 'hidden' }}>
            <span style={{ position: 'absolute', inset: 0, background: 'currentColor', opacity: 1, transformOrigin: 'left', transform: `scaleX(${k < i ? 1 : k > i ? 0 : waiting ? 0.08 : prog})` }} />
          </span>
        ))}
      </div>
      <div data-nocapture style={{ position: 'absolute', left: cq(3), right: cq(3), top: cq(6.2), zIndex: 40, display: 'flex', alignItems: 'center', gap: cq(1.6) }}>
        <span className="xp-chip xp-d" style={{ background: 'rgba(11,11,15,.85)', color: '#fff', fontSize: cq(3) }}>WebWrapped</span>
        <span style={{ fontSize: cq(2.8), fontWeight: 800, opacity: .7 }}>{paused ? '❚❚ PAUSED' : s.title}</span>
        <span style={{ flex: 1 }} />
        <button className="xp-btn" onClick={toggleMute} aria-label={muted ? 'Sound on' : 'Sound off'} style={{ background: 'rgba(11,11,15,.85)', color: '#fff', width: cq(9), height: cq(9), fontSize: cq(4) }}>{muted ? '🔇' : '🔊'}</button>
        <button className="xp-btn" onClick={onClose} aria-label="Close" style={{ background: 'rgba(11,11,15,.85)', color: '#fff', width: cq(9), height: cq(9), fontSize: cq(4) }}>✕</button>
      </div>

      {/* footer: the brand line stays in shared images, the buttons don't */}
      <div style={{ position: 'absolute', left: cq(4), right: cq(4), bottom: cq(3.4), zIndex: 40, display: 'flex', alignItems: 'center', gap: cq(2) }}>
        <span style={{ fontSize: cq(2.8), fontWeight: 800, opacity: .75 }}>webwrapped.vercel.app</span>
        <span style={{ flex: 1 }} />
        {!last && <button data-nocapture className="xp-btn" onClick={share} style={{ background: 'rgba(11,11,15,.85)', color: '#fff', padding: `${cq(2)} ${cq(3.4)}`, fontSize: cq(3.2), fontWeight: 800 }}>📤 Share</button>}
        {!last && <button data-nocapture className="xp-btn" onClick={() => (waiting ? ctx.done() : next())} style={{ background: waiting ? 'rgba(11,11,15,.45)' : P.lime, color: P.ink, padding: `${cq(2)} ${cq(3.4)}`, fontSize: cq(3.2), fontWeight: 900 }}>{waiting ? 'Skip' : 'Next ›'}</button>}
      </div>

      <AnimatePresence>{toast && (
        <motion.div data-nocapture initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
          style={{ position: 'absolute', left: cq(6), right: cq(6), bottom: cq(14), zIndex: 50, background: P.ink, color: '#fff', borderRadius: cq(4), padding: `${cq(3)} ${cq(4)}`, fontSize: cq(3.6), fontWeight: 800, textAlign: 'center' }}>{toast}</motion.div>)}
      </AnimatePresence>
    </div>
  );
}
