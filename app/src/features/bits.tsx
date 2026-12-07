import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { Kind } from '../analytics/types';
import { fmtNum } from '../ui/format';

export function useCount(target: number, ms = 900) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? target : 0);
  useEffect(() => {
    if (reduce) return setN(target);
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduce]);
  return n;
}
export const Rise = ({ i = 0, children, className = '' }: { i?: number; children: React.ReactNode; className?: string }) => {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? { opacity: 0 } : { opacity: 0, y: 28 }} animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0.18 : 0.6, delay: reduce ? 0 : 0.12 * i, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
};
export const Big = ({ children }: { children: React.ReactNode }) => (
  <div className="font-display text-5xl font-black leading-[0.95] tracking-tight sm:text-7xl">{children}</div>
);
export const Small = ({ children }: { children: React.ReactNode }) => <p className="text-lg opacity-80 sm:text-xl">{children}</p>;
export function Figure({ value, label }: { value: number; label: string }) {
  const n = useCount(value);
  return (
    <div>
      <div className="font-display text-6xl font-black sm:text-8xl">{fmtNum(n)}</div>
      <div className="mt-1 text-lg opacity-80">{label}</div>
    </div>
  );
}
const KIND: Record<Kind, [string, string]> = {
  stat: ['Real numbers', 'Counted straight from your visits'],
  interpretation: ['Our interpretation', 'A reading of a pattern — not a fact about you'],
  joke: ['Just for laughs', 'A joke built around a real number'],
};
export const KindChip = ({ kind }: { kind: Kind }) => (
  <span title={KIND[kind][1]} className="inline-block rounded-full border border-current px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide opacity-70">{KIND[kind][0]}</span>
);
