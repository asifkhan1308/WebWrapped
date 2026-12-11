import { motion, useReducedMotion } from 'motion/react';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export const P = { purple: '#7a2bff', pink: '#ff3d9a', tang: '#ff7a1a', lime: '#c8ff1f', blue: '#1e2bff', yellow: '#ffe01a', ink: '#0b0b0f', paper: '#f4f1ea', cyan: '#1fd5ff', white: '#ffffff', red: '#ff3b3b', green: '#21d07a' };
export const cq = (n: number) => `${n}cqw`;
/** Biggest size (in cqw) at which the longest word still fits across `avail` cqw. */
export const fit = (text: string, max: number, avail = 86) => Math.min(max, avail / (Math.max(3, ...text.split(/\s+/).map((w) => w.length)) * 0.86));
export const isExtension = () => !!(globalThis as { chrome?: { runtime?: { id?: string } } }).chrome?.runtime?.id;

type From = 'slam' | 'rise' | 'drop' | 'spin' | 'left' | 'right' | 'pop';
const FROM: Record<From, { initial: Record<string, number>; spring: { stiffness: number; damping: number } }> = {
  slam: { initial: { scale: 2.6, opacity: 0, rotate: -8 }, spring: { stiffness: 520, damping: 22 } },
  rise: { initial: { y: 60, opacity: 0 }, spring: { stiffness: 260, damping: 24 } },
  drop: { initial: { y: -90, opacity: 0, rotate: 6 }, spring: { stiffness: 420, damping: 18 } },
  spin: { initial: { rotate: -180, scale: 0, opacity: 0 }, spring: { stiffness: 300, damping: 18 } },
  left: { initial: { x: -160, opacity: 0 }, spring: { stiffness: 300, damping: 26 } },
  right: { initial: { x: 160, opacity: 0 }, spring: { stiffness: 300, damping: 26 } },
  pop: { initial: { scale: 0, opacity: 0 }, spring: { stiffness: 600, damping: 16 } },
};

/** One element with a springy entrance after `d` seconds. */
export function In({ children, d = 0, from = 'rise', style, className }: { children: ReactNode; d?: number; from?: From; style?: CSSProperties; className?: string }) {
  const reduce = useReducedMotion();
  const f = FROM[from];
  return (
    <motion.div className={className} style={style} initial={reduce ? { opacity: 0 } : f.initial}
      animate={{ x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 }} transition={reduce ? { duration: .3, delay: d } : { type: 'spring', ...f.spring, delay: d }}>
      {children}
    </motion.div>
  );
}

/** Kinetic headline: letters fly in one by one. */
export function Kin({ text, d = 0, size, color, bg, stagger = 0.028, from = 'drop', className, style, avail = 86 }: { text: string; d?: number; size: number; color?: string; bg?: string; stagger?: number; from?: 'drop' | 'rise' | 'pop'; className?: string; style?: CSSProperties; avail?: number }) {
  const reduce = useReducedMotion();
  const words = text.split(' ');
  let k = 0;
  const init = from === 'drop' ? { y: '-0.9em', opacity: 0, rotate: 12 } : from === 'pop' ? { scale: 0, opacity: 0 } : { y: '0.7em', opacity: 0 };
  return (
    <div className={`xp-d ${className ?? ''}`} style={{ fontSize: cq(fit(text, size, avail)), color, ...style }} aria-label={text}>
      {words.map((w, wi) => (
        <span key={wi} className={bg ? 'xp-blk' : undefined} style={{ display: 'inline-block', whiteSpace: 'nowrap', background: bg, marginRight: wi < words.length - 1 ? '0.22em' : 0 }}>
          {[...w].map((ch, ci) => {
            const i = k++;
            return (
              <motion.span key={ci} aria-hidden style={{ display: 'inline-block' }} initial={reduce ? { opacity: 0 } : init}
                animate={{ y: 0, opacity: 1, rotate: 0, scale: 1 }} transition={reduce ? { delay: d, duration: .2 } : { type: 'spring', stiffness: 500, damping: 20, delay: d + i * stagger }}>
                {ch}
              </motion.span>
            );
          })}
        </span>
      ))}
    </div>
  );
}

/** Counts up from 0 to `to` over `ms`, ticking a sound if given. */
export function useCount(to: number, ms = 1400, delay = 0, onTick?: () => void) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0, last = -1;
    const t0 = performance.now() + delay;
    const loop = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / ms));
      const e = 1 - Math.pow(1 - p, 3);
      const n = Math.round(to * e);
      setV(n);
      const step = Math.floor(p * 18);
      if (onTick && step !== last && p > 0 && p < 1) { last = step; onTick(); }
      if (p < 1) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, delay]); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}
export function Count({ to, ms, delay, onTick }: { to: number; ms?: number; delay?: number; onTick?: () => void }) {
  return <>{useCount(to, ms, delay, onTick).toLocaleString('en-GB')}</>;
}

/** Sticker shapes for the background. */
export function Shape({ kind, color, size, style, className }: { kind: 'rings' | 'burst' | 'dots' | 'stripes' | 'blob' | 'star'; color: string; size: number; style?: CSSProperties; className?: string }) {
  const s: CSSProperties = { position: 'absolute', width: cq(size), height: cq(size), pointerEvents: 'none', ...style };
  if (kind === 'rings') return <svg viewBox="0 0 100 100" style={s} className={className}>{[46, 34, 22, 10].map((r) => <circle key={r} cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="6" />)}</svg>;
  if (kind === 'burst') return <svg viewBox="0 0 100 100" style={s} className={className}><path fill={color} d={Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 30 : 50; return `${i ? 'L' : 'M'}${50 + r * Math.cos(a)} ${50 + r * Math.sin(a)}`; }).join(' ') + 'Z'} /></svg>;
  if (kind === 'dots') return <svg viewBox="0 0 100 100" style={s} className={className}>{Array.from({ length: 25 }, (_, i) => <circle key={i} cx={10 + (i % 5) * 20} cy={10 + Math.floor(i / 5) * 20} r="6" fill={color} />)}</svg>;
  if (kind === 'stripes') return <svg viewBox="0 0 100 100" style={s} className={className}>{Array.from({ length: 6 }, (_, i) => <rect key={i} x="0" y={i * 17} width="100" height="9" fill={color} />)}</svg>;
  if (kind === 'star') return <svg viewBox="0 0 100 100" style={s} className={className}><path fill={color} d="M50 0 C55 38 62 45 100 50 C62 55 55 62 50 100 C45 62 38 55 0 50 C38 45 45 38 50 0Z" /></svg>;
  return <svg viewBox="0 0 100 100" style={s} className={className}><path fill={color} d="M50 4c20 0 42 10 44 32s-6 50-30 56S6 86 5 60 30 4 50 4z" /></svg>;
}

/** A moving band of text, like a ticker. */
export function Marquee({ items, bg, fg, size = 4.4, rotate = -3, style }: { items: string[]; bg: string; fg: string; size?: number; rotate?: number; style?: CSSProperties }) {
  const row = items.join('  ✦  ') + '  ✦  ';
  return (
    <div style={{ position: 'absolute', left: '-10%', right: '-10%', background: bg, color: fg, transform: `rotate(${rotate}deg)`, padding: `${cq(1.4)} 0`, overflow: 'hidden', ...style }}>
      <div className="xp-marquee xp-dn" style={{ fontSize: cq(size) }}><span style={{ whiteSpace: 'pre' }}>{row}</span><span style={{ whiteSpace: 'pre' }}>{row}</span></div>
    </div>
  );
}

export interface ConfettiHandle { burst: (x?: number, y?: number, n?: number) => void }
const CONFETTI_COLS = [P.lime, P.pink, P.yellow, P.cyan, P.purple, P.tang, '#fff'];
/** Canvas confetti. Call burst(x, y) with frame-relative 0..1 coordinates. */
export const Confetti = forwardRef<ConfettiHandle>(function Confetti(_, ref) {
  const cv = useRef<HTMLCanvasElement>(null);
  const parts = useRef<{ x: number; y: number; vx: number; vy: number; r: number; vr: number; c: string; w: number; h: number; life: number }[]>([]);
  const raf = useRef(0);
  const reduce = useReducedMotion();
  useImperativeHandle(ref, () => ({
    burst(x = 0.5, y = 0.45, n = 110) {
      const c = cv.current; if (!c || reduce) return;
      const W = c.width, H = c.height;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = (0.4 + Math.random()) * W * 0.022;
        parts.current.push({ x: x * W, y: y * H, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - W * 0.018, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: CONFETTI_COLS[i % CONFETTI_COLS.length], w: W * (0.012 + Math.random() * 0.014), h: W * (0.006 + Math.random() * 0.01), life: 1 });
      }
      if (!raf.current) raf.current = requestAnimationFrame(tick);
    },
  }));
  const tick = () => {
    const c = cv.current; if (!c) { raf.current = 0; return; }
    const g = c.getContext('2d')!; const W = c.width, H = c.height;
    g.clearRect(0, 0, W, H);
    parts.current = parts.current.filter((p) => p.life > 0 && p.y < H + 40);
    for (const p of parts.current) {
      p.vy += W * 0.0011; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= 0.006;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.globalAlpha = Math.min(1, p.life * 2);
      g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 1); g.restore();
    }
    raf.current = parts.current.length ? requestAnimationFrame(tick) : 0;
  };
  useEffect(() => {
    const c = cv.current; if (!c) return;
    const fit = () => { c.width = c.offsetWidth * Math.min(2, devicePixelRatio || 1); c.height = c.offsetHeight * Math.min(2, devicePixelRatio || 1); };
    fit(); addEventListener('resize', fit);
    return () => { removeEventListener('resize', fit); cancelAnimationFrame(raf.current); };
  }, []);
  return <canvas ref={cv} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 30 }} />;
});

/** Labels which lines are facts and which are jokes. */
export function Tag({ kind, dark }: { kind: 'stat' | 'joke' | 'reading'; dark?: boolean }) {
  const t = kind === 'stat' ? 'REAL NUMBER' : kind === 'reading' ? 'OUR READING' : 'JUST FOR LAUGHS';
  return <span className="xp-chip" style={{ fontSize: cq(2.4), padding: `${cq(.6)} ${cq(1.6)}`, background: dark ? 'rgba(11,11,15,.14)' : 'rgba(255,255,255,.16)', letterSpacing: '.06em', verticalAlign: 'middle' }}>{t}</span>;
}
