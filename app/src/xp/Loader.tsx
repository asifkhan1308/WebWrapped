import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { RoastLevel, Wrapped } from '../analytics/types';
import { fmt } from './copy';
import { sound } from './sound';
import { cq, P, Shape } from './ui';

const SEGS = 20;
const SEG_COLS = [P.purple, P.pink, P.tang, P.yellow, P.lime, P.cyan];
const BURST = ['⚡', '🔥', '👀', '😂', '💀', '✨', '🫠', '📈'];

/**
 * The "analysing" screen. It is honest about what it shows (the counters are the user's
 * real numbers), playful about the wait, and reacts to taps: each tap speeds it up.
 * `progress` (0..1) can drive it from a real job such as the extension's history import.
 */
export function Loader({ w, level, name, progress, onDone }: { w: Wrapped; level: RoastLevel; name: (d: string) => string; progress?: number | null; onDone: () => void }) {
  const [p, setP] = useState(0);
  const [line, setLine] = useState(0);
  const [taps, setTaps] = useState(0);
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number; e: string; dx: number }[]>([]);
  const [stuck, setStuck] = useState(false);
  const [flash, setFlash] = useState(false);
  const boost = useRef(0);
  const doneRef = useRef(false);
  const external = useRef<number | null>(null);
  external.current = progress ?? null;

  const lines = useMemo(() => {
    const top = w.topSites[0];
    const L = [
      `Reading ${fmt(w.visits)} visits…`,
      `Found ${fmt(w.uniqueSites)} websites. Some of them are… choices.`,
      w.features.night > 0 ? `Counting what happened after midnight… ${fmt(w.features.night * w.visits)} visits.` : 'Checking your bedtime… surprisingly normal.',
      top ? `Asking ${name(top.domain)} for a statement…` : 'Asking your tabs for a statement…',
      `Calibrating sarcasm to ${level.toUpperCase()}…`,
      `Sorting ${w.categories.length} categories of chaos…`,
      w.longestRabbitHole ? `Measuring a ${w.longestRabbitHole.hops}-page rabbit hole…` : 'Measuring the rabbit holes…',
      'Checking how often you "just quickly checked"…',
      w.niches ? `Decoding your algorithm… ${w.niches.top.length} niches found.` : 'Consulting the roast committee…',
      level === 'savage' ? 'Removing the politeness filter…' : level === 'gentle' ? 'Being extra nice about it…' : 'Writing jokes your friends will screenshot…',
    ];
    return L;
  }, [w, level, name]);

  useEffect(() => {
    sound.setIntensity(0);
    const t0 = performance.now();
    const minMs = level === 'gentle' ? 4200 : 5200;
    let raf = 0, last = 0, stuckAt = 0;
    const gag = level !== 'gentle';
    const loop = (t: number) => {
      const sim = Math.min(1, (t - t0) / minMs);
      const ext = external.current;
      let target = ext === null ? sim : Math.min(sim, 0.15 + ext * 0.75 + (ext >= 1 ? 0.1 : 0));
      target = Math.min(1, target + boost.current);
      if (gag && target >= 0.99 && !stuckAt) { stuckAt = t; setStuck(true); sound.build(1.1); }
      if (stuckAt && t - stuckAt < 1100) target = 0.99;
      const eased = Math.min(1, target);
      setP(eased);
      const seg = Math.floor(eased * SEGS);
      if (seg !== last) { last = seg; sound.play('tick'); if (seg === Math.floor(SEGS * 0.55)) sound.setIntensity(1); }
      if (eased >= 1 && !doneRef.current) {
        doneRef.current = true;
        setFlash(true); sound.drop(); sound.setIntensity(2);
        setTimeout(onDone, 420);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    if (!gag) sound.build(minMs / 1000);
    raf = requestAnimationFrame(loop);
    const lt = setInterval(() => setLine((l) => (l + 1) % lines.length), 720);
    return () => { cancelAnimationFrame(raf); clearInterval(lt); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const tap = (e: React.PointerEvent) => {
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const id = Date.now() + Math.random();
    setBursts((b) => [...b.slice(-14), { id, x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height, e: BURST[Math.floor(Math.random() * BURST.length)], dx: (Math.random() - .5) * 80 }]);
    setTaps((n) => n + 1);
    boost.current += 0.045;
    sound.play('pop');
  };

  const pct = Math.round(p * 100);
  const nightN = Math.round(w.features.night * w.visits * Math.min(1, p * 1.4));
  return (
    <div className="xp-fill" onPointerDown={tap} style={{ background: P.ink, cursor: 'pointer', overflow: 'hidden' }} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Building your Wrapped">
      <div className="xp-fill" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.05) 1px, transparent 1px)', backgroundSize: `${cq(8)} ${cq(8)}`, transform: `translateY(${(p * 40) % 8}cqw)` }} />
      <Shape kind="rings" color={P.purple} size={90} className="xp-spin" style={{ left: cq(-30), top: cq(-25), opacity: .35 }} />
      <Shape kind="burst" color={P.pink} size={40} className="xp-spin" style={{ right: cq(-12), bottom: cq(20), opacity: .3 }} />

      <div className="xp-col" style={{ position: 'absolute', inset: 0, padding: `${cq(14)} ${cq(7)} ${cq(9)}`, gap: cq(4) }}>
        <span className="xp-chip xp-blink" style={{ alignSelf: 'flex-start', background: stuck ? P.tang : P.pink, color: P.ink, fontSize: cq(3.4), letterSpacing: '.08em' }}>{stuck ? '⚠ HOLD ON' : '● ANALYSING YOUR INTERNET'}</span>
        <div className="xp-d xp-glitch" data-text={`${pct}%`} style={{ fontSize: cq(34), color: stuck ? P.tang : P.lime, lineHeight: .85, marginTop: cq(6) }}>{pct}%</div>

        <div style={{ position: 'relative', display: 'flex', gap: cq(1), height: cq(7) }}>
          {Array.from({ length: SEGS }, (_, i) => {
            const on = i < Math.floor(p * SEGS);
            return <motion.span key={i} animate={{ scaleY: on ? 1 : 0.45, opacity: on ? 1 : 0.25 }} transition={{ type: 'spring', stiffness: 600, damping: 18 }}
              style={{ flex: 1, borderRadius: cq(1), background: on ? SEG_COLS[i % SEG_COLS.length] : '#fff' }} />;
          })}
          <span style={{ position: 'absolute', top: cq(-1), bottom: cq(-1), width: '22%', background: 'linear-gradient(90deg, transparent, rgba(255,255,255,.55), transparent)', animation: 'xp-scan 1.1s linear infinite', mixBlendMode: 'overlay' }} />
        </div>

        <div style={{ minHeight: cq(16) }}>
          <AnimatePresence mode="wait">
            <motion.p key={stuck ? 'stuck' : line} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: .18 }}
              style={{ margin: 0, fontSize: cq(5.2), fontWeight: 800, lineHeight: 1.2 }}>
              {stuck ? (level === 'savage' ? 'Found something embarrassing. Give us a second.' : 'Wait… we found something interesting.') : lines[line]}
            </motion.p>
          </AnimatePresence>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: cq(2), marginTop: 'auto' }}>
          {[[fmt(w.visits * Math.min(1, p * 1.2)), 'visits read', P.lime], [fmt(w.uniqueSites * Math.min(1, p * 1.5)), 'websites', P.pink], [fmt(nightN), 'after midnight', P.cyan]].map(([v, l, col]) => (
            <div key={l} style={{ background: 'rgba(255,255,255,.07)', borderRadius: cq(3.5), padding: `${cq(2.6)} ${cq(2.4)}` }}>
              <div className="xp-dn" style={{ fontSize: cq(6.4), color: col }}>{v}</div>
              <div style={{ fontSize: cq(2.8), fontWeight: 700, opacity: .7, marginTop: cq(.6) }}>{l}</div>
            </div>
          ))}
        </div>
        <p style={{ margin: 0, textAlign: 'center', fontSize: cq(3.4), fontWeight: 800, color: taps ? P.yellow : 'rgba(255,255,255,.55)' }}>
          {taps >= 6 ? `COMBO ×${taps}! Impatient? Noted. +1 to the roast.` : taps ? `COMBO ×${taps}` : 'Tap anywhere to speed it up ⚡'}
        </p>
      </div>

      {bursts.map((b) => (
        <motion.span key={b.id} initial={{ scale: 0.4, opacity: 1, x: 0, y: 0 }} animate={{ scale: 1.8, opacity: 0, y: -80, x: b.dx }} transition={{ duration: .8, ease: 'easeOut' }}
          style={{ position: 'absolute', left: `${b.x * 100}%`, top: `${b.y * 100}%`, fontSize: cq(8), pointerEvents: 'none', translate: '-50% -50%' }}>{b.e}</motion.span>
      ))}
      <AnimatePresence>{flash && <motion.div className="xp-fill" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: .45 }} style={{ background: '#fff' }} />}</AnimatePresence>
    </div>
  );
}
