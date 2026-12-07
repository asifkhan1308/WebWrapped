import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { Insight, Kind } from '@core/analytics/types';
import { MODE_NAMES } from '@core/analytics/roast';

export function useCount(target: number, ms = 1400, delay = 0) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? target : 0);
  useEffect(() => {
    if (reduce) return setN(target);
    let raf = 0;
    const t0 = performance.now() + delay;
    const tick = (t: number) => {
      const p = Math.max(0, Math.min(1, (t - t0) / ms));
      setN(Math.round(target * (1 - Math.pow(1 - p, 4))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms, delay, reduce]);
  return n;
}

/** A word or line that rises into place. `d` is the delay in steps. */
export function In({ d = 0, children, className = '', from = 'up', style }: { d?: number; children: React.ReactNode; className?: string; from?: 'up' | 'left' | 'right' | 'scale' | 'slam'; style?: React.CSSProperties }) {
  const reduce = useReducedMotion();
  const start = reduce ? { opacity: 0 } : from === 'left' ? { opacity: 0, x: -60 } : from === 'right' ? { opacity: 0, x: 60 } : from === 'scale' ? { opacity: 0, scale: 0.6 } : from === 'slam' ? { opacity: 0, scale: 1.8, rotate: -4 } : { opacity: 0, y: 36 };
  return (
    <motion.div className={className} style={style} initial={start} animate={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
      transition={reduce ? { duration: 0.2 } : { type: from === 'slam' ? 'spring' : 'tween', stiffness: 260, damping: 18, duration: 0.7, delay: 0.14 * d, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}

const KIND: Record<Kind, [string, string]> = {
  stat: ['Real numbers', 'Counted straight from your visits'],
  interpretation: ['Our interpretation', 'A reading of a pattern, not a fact about you'],
  joke: ['Just for laughs', 'A joke built around a real number'],
};
export const KindChip = ({ kind }: { kind: Kind }) => (
  <span title={KIND[kind][1]} className="inline-block whitespace-nowrap rounded-full border border-current px-2 py-0.5 align-middle font-sans text-[11px] font-bold uppercase tracking-wide opacity-75">{KIND[kind][0]}</span>
);

/** A roast line with who is speaking and what kind of statement it is. */
export function Line({ ins, d = 0, className = '' }: { ins?: Insight; d?: number; className?: string }) {
  if (!ins) return null;
  return (
    <In d={d} className={className}>
      <p className="max-w-[34ch] text-lg font-semibold leading-snug sm:text-2xl">{ins.text}</p>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs font-bold uppercase opacity-70">{MODE_NAMES[ins.mode]} <KindChip kind={ins.kind} /></p>
    </In>
  );
}

/** Bold cropped shapes used across slides and cards. Pure decoration, hidden from screen readers. */
export function Shape({ kind, color, className = '', style }: { kind: 'rings' | 'stripes' | 'dots' | 'checker' | 'scribble' | 'burst'; color: string; className?: string; style?: React.CSSProperties }) {
  const p = { className, style, 'aria-hidden': true as const };
  if (kind === 'rings') return <svg viewBox="0 0 200 200" {...p}>{[90, 70, 50, 30, 12].map((r) => <circle key={r} cx="100" cy="100" r={r} fill="none" stroke={color} strokeWidth="11" />)}</svg>;
  if (kind === 'stripes') return <svg viewBox="0 0 200 200" {...p}>{Array.from({ length: 7 }, (_, i) => <rect key={i} x={i * 30} y="0" width="15" height="200" fill={color} />)}</svg>;
  if (kind === 'dots') return <svg viewBox="0 0 200 200" {...p}>{Array.from({ length: 16 }, (_, i) => <circle key={i} cx={25 + (i % 4) * 50} cy={25 + Math.floor(i / 4) * 50} r="17" fill={color} />)}</svg>;
  if (kind === 'checker') return <svg viewBox="0 0 200 200" {...p}>{Array.from({ length: 25 }, (_, i) => ((i % 5) + Math.floor(i / 5)) % 2 ? null : <rect key={i} x={(i % 5) * 40} y={Math.floor(i / 5) * 40} width="40" height="40" fill={color} />)}</svg>;
  if (kind === 'burst') return <svg viewBox="0 0 200 200" {...p}><path fill={color} d={Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12, r = i % 2 ? 62 : 98; return `${i ? 'L' : 'M'}${100 + r * Math.cos(a)} ${100 + r * Math.sin(a)}`; }).join('') + 'Z'} /></svg>;
  return <svg viewBox="0 0 400 120" fill="none" {...p}><path d="M5 95 C 60 10, 90 120, 140 60 S 220 5, 250 70 S 330 110, 395 20" stroke={color} strokeWidth="4" strokeLinecap="round" /></svg>;
}
