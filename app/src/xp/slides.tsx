import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState, type FC, type ReactNode } from 'react';
import { CATEGORY_COLOURS, label, type Category } from '../categories/catalogue';
import type { RoastLevel, Wrapped } from '../analytics/types';
import { at, fmt, GENRE, guessHourLine, guessRight, guessWrong, holeQuip, hourName, intro, levelQuip, meterQuip, NICHE_QUIP, numbersQuip, pct, peakQuip, personalityHype, roastDeck, signOff, sitesQuip, topQuip, type L3 } from './copy';
import { lineAt, type Rewards } from './rewards';
import type { Sfx } from './sound';
import { Count, cq, fit, In, Kin, Marquee, P, Shape, Tag, useCount } from './ui';

export interface Ctx {
  w: Wrapped; r: Rewards; level: RoastLevel;
  name: (domain: string, cat?: Category) => string;
  sfx: (s: Sfx) => void; build: (secs: number) => void; drop: () => void;
  shake: () => void; confetti: (x?: number, y?: number, n?: number) => void;
  done: () => void; share: () => void; replay: () => void; close: () => void;
  extras: { label: string; onClick: () => void }[];
}
export interface SlideDef { key: string; title: string; bg: string; fg: string; intensity: number; ms: number; interactive?: boolean; C: FC<{ c: Ctx }> }

const catCol = (c: string) => CATEGORY_COLOURS[c] ?? '#888';
const savage = (c: Ctx) => c.level === 'savage';
const Body = ({ children, pad = 7, top = 15, gap = 3 }: { children: ReactNode; pad?: number; top?: number; gap?: number }) => (
  <div className="xp-col" style={{ position: 'absolute', inset: 0, padding: `${cq(top)} ${cq(pad)} ${cq(17)}`, gap: cq(gap), pointerEvents: 'none' }}>{children}</div>
);
const Line = ({ l, c, d = 0, size = 5, color, kind }: { l: L3; c: Ctx; d?: number; size?: number; color?: string; kind?: 'stat' | 'joke' | 'reading' }) => (
  <In d={d}><p style={{ margin: 0, fontSize: cq(size), fontWeight: 800, lineHeight: 1.22, color }}>{at(l, c.level)} {kind && <Tag kind={kind} dark={color === P.ink} />}</p></In>
);
/** Run effects at given seconds after the slide mounts. */
function useBeats(beats: [number, () => void][]) {
  useEffect(() => {
    const ts = beats.map(([s, f]) => setTimeout(f, s * 1000));
    return () => ts.forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
const clickable = { pointerEvents: 'auto' as const };

// ------------------------------------------------------------------ 1 intro
const Intro: FC<{ c: Ctx }> = ({ c }) => {
  const L = intro(c.w);
  useBeats([[0.1, () => c.sfx('glitch')], [1.1, () => c.sfx('glitch')], [2.2, () => c.sfx('whoosh')], [3.3, () => { c.sfx('slam'); if (savage(c)) c.shake(); }]]);
  return (
    <>
      <Shape kind="rings" color={P.pink} size={95} className="xp-spin" style={{ right: cq(-38), top: cq(-18), opacity: .8 }} />
      <Shape kind="dots" color={P.yellow} size={38} className="xp-float" style={{ left: cq(-6), bottom: cq(26) }} />
      <Marquee items={['YOUR INTERNET HAS A PLOT', 'NO SKIPPING', 'EVERY NUMBER IS REAL']} bg={P.lime} fg={P.ink} style={{ bottom: cq(24) }} />
      <Body top={24} gap={2.4}>
        <In d={0.05}><p className="xp-d" style={{ margin: 0, fontSize: cq(7) }}>{at(L[0], c.level)}</p></In>
        <In d={1.05} from="left"><p className="xp-glitch xp-d" data-text={at(L[1], c.level)} style={{ margin: 0, fontSize: cq(7.4) }}>{at(L[1], c.level)}</p></In>
        <In d={2.15} from="right"><p style={{ margin: 0, fontSize: cq(5.4), fontWeight: 800 }}>{at(L[2], c.level)}</p></In>
        <In d={3.25} from="slam"><p className="xp-d xp-blk" style={{ margin: `${cq(4)} 0 0`, fontSize: cq(17), background: P.ink, color: P.lime, display: 'inline-block', transform: 'rotate(-3deg)' }}>{at(L[3], c.level)}</p></In>
      </Body>
    </>
  );
};

// ------------------------------------------------------------------ 2 numbers
const Numbers: FC<{ c: Ctx }> = ({ c }) => {
  const w = c.w;
  const chips = w.top10.slice(0, 8);
  useBeats([[3.2, () => c.sfx('pop')], [4.4, () => c.sfx('pop')]]);
  return (
    <>
      {chips.map((s, i) => (
        <motion.span key={s.domain} className="xp-chip" initial={{ opacity: 0, scale: 0 }} animate={{ opacity: .9, scale: 1, y: [0, -8, 0] }}
          transition={{ delay: 1.6 + i * 0.12, y: { repeat: Infinity, duration: 3 + (i % 3), ease: 'easeInOut' } }}
          style={{ position: 'absolute', left: `${[4, 52, 30, 62, 8, 44, 70, 18][i]}%`, top: `${[66, 70, 76, 80, 84, 88, 62, 92][i]}%`, background: catCol(s.category), color: P.ink, fontSize: cq(2.8), whiteSpace: 'nowrap', transform: `rotate(${(i % 2 ? 4 : -5)}deg)` }}>{c.name(s.domain, s.category)}</motion.span>
      ))}
      <Body top={17}>
        <In><p style={{ margin: 0, fontSize: cq(4.4), fontWeight: 800, opacity: .8 }}>PAGES YOU WENT LOOKING FOR</p></In>
        <In d={0.2} from="slam"><p className="xp-d" style={{ margin: 0, fontSize: cq(w.visits >= 100000 ? 19 : 24), color: P.lime }}><Count to={w.visits} ms={1500} delay={200} onTick={() => c.sfx('tick')} /></p></In>
        <Line l={numbersQuip(w)} c={c} d={1.6} size={5.6} kind="stat" />
        <In d={3} from="left"><p style={{ margin: 0, fontSize: cq(4.6), fontWeight: 700, lineHeight: 1.3 }}><b className="xp-dn" style={{ fontSize: cq(9), color: P.pink }}>{fmt(w.uniqueSites)}</b> <span>{at(sitesQuip(w), c.level).replace(/^[\d,]+ /, '')}</span></p></In>
        <In d={4.2}><p style={{ margin: 0, fontSize: cq(2.8), opacity: .55 }}>A visit is one page load in your history. Not time spent.</p></In>
      </Body>
    </>
  );
};

// ------------------------------------------------------------------ 3 guess your #1 (game)
const GuessTop: FC<{ c: Ctx }> = ({ c }) => {
  const opts = useMemo(() => {
    const pool = c.w.top10.slice(0, 6);
    const pick = [pool[0], ...pool.slice(1).sort((a, b) => (a.visits * 7919) % 13 - (b.visits * 7919) % 13).slice(0, 3)];
    return pick.sort((a, b) => (a.domain.length * 31 + a.visits) % 7 - (b.domain.length * 31 + b.visits) % 7);
  }, [c.w]);
  const [chosen, setChosen] = useState<string | null>(null);
  const answer = c.w.top10[0];
  const right = chosen === answer.domain;
  const choose = (d: string) => {
    if (chosen) return;
    setChosen(d);
    if (d === answer.domain) { c.sfx('ding'); c.confetti(0.5, 0.5); } else { c.sfx('buzzer'); c.shake(); }
    setTimeout(c.done, 600);
  };
  return (
    <>
      <Shape kind="star" color={P.pink} size={26} className="xp-spin" style={{ right: cq(6), top: cq(16) }} />
      <Body top={16} gap={3}>
        <In><span className="xp-chip" style={{ background: P.ink, color: P.yellow, fontSize: cq(3.2), letterSpacing: '.08em' }}>🎮 QUICK GAME</span></In>
        <Kin text="GUESS YOUR #1 WEBSITE." size={10} d={0.15} stagger={0.02} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: cq(2.6), marginTop: cq(2) }}>
          {opts.map((s, i) => {
            const isAns = s.domain === answer.domain;
            const state = !chosen ? 'idle' : isAns ? 'right' : s.domain === chosen ? 'wrong' : 'dim';
            return (
              <In key={s.domain} d={0.6 + i * 0.1} from="pop">
                <button className="xp-btn" onClick={() => choose(s.domain)} disabled={!!chosen}
                  style={{ ...clickable, width: '100%', minHeight: cq(26), borderRadius: cq(4.5), padding: cq(3), textAlign: 'left', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                    background: state === 'right' ? P.green : state === 'wrong' ? P.red : P.ink, color: '#fff', opacity: state === 'dim' ? .35 : 1, transform: state === 'right' ? 'scale(1.05)' : undefined, boxShadow: `inset 0 -${cq(1.4)} 0 ${catCol(s.category)}` }}>
                  <span style={{ fontSize: cq(2.8), fontWeight: 700, opacity: .7 }}>{label(s.category)}</span>
                  <span className="xp-dn" style={{ fontSize: cq(4.6), lineHeight: 1.05 }}>{c.name(s.domain, s.category)}</span>
                  {chosen && <span style={{ fontSize: cq(3), fontWeight: 800 }}>{fmt(s.visits)} visits</span>}
                </button>
              </In>
            );
          })}
        </div>
        <AnimatePresence>{chosen && (
          <motion.p initial={{ opacity: 0, y: 20, scale: .9 }} animate={{ opacity: 1, y: 0, scale: 1 }} style={{ margin: 0, fontSize: cq(5.4), fontWeight: 900, lineHeight: 1.2 }}>
            {at(right ? guessRight : guessWrong, c.level)}
          </motion.p>)}
        </AnimatePresence>
        {!chosen && <In d={1.3}><p className="xp-pulse" style={{ margin: 0, fontSize: cq(3.6), fontWeight: 800 }}>👆 Tap your answer</p></In>}
      </Body>
    </>
  );
};

// ------------------------------------------------------------------ 4 top 5 countdown
const Top5: FC<{ c: Ctx }> = ({ c }) => {
  const list = c.w.top10.slice(0, 5);
  const max = list[0]?.visits ?? 1;
  const order = [...list].reverse();
  useBeats([...order.map((_, i) => [0.5 + i * 0.6, () => c.sfx(i === order.length - 1 ? 'slam' : 'pop')] as [number, () => void]), [0.5 + order.length * 0.6, () => c.confetti(0.5, 0.3, 60)]]);
  const share = c.w.visits ? list[0].visits / c.w.visits : 0;
  return (
    <>
      <Shape kind="burst" color={P.yellow} size={44} className="xp-spin" style={{ right: cq(-14), top: cq(8), opacity: .9 }} />
      <Body top={15} gap={2.2}>
        <Kin text="YOUR TOP 5." size={13} stagger={0.03} />
        <div className="xp-col" style={{ gap: cq(1.8), marginTop: cq(1) }}>
          {list.map((s, rank) => {
            const step = list.length - 1 - rank;
            return (
              <In key={s.domain} d={0.5 + step * 0.6} from={rank === 0 ? 'slam' : 'right'}>
                <div style={{ display: 'flex', alignItems: 'center', gap: cq(2.4), background: rank === 0 ? P.ink : 'rgba(11,11,15,.14)', color: rank === 0 ? P.lime : P.ink, borderRadius: cq(3.4), padding: `${cq(rank === 0 ? 3 : 2)} ${cq(3)}`, position: 'relative', overflow: 'hidden' }}>
                  <motion.span initial={{ width: 0 }} animate={{ width: `${(s.visits / max) * 100}%` }} transition={{ delay: 0.7 + step * 0.6, duration: .7 }} style={{ position: 'absolute', left: 0, top: 0, bottom: 0, background: rank === 0 ? 'rgba(200,255,31,.14)' : 'rgba(255,255,255,.35)' }} />
                  <span className="xp-d" style={{ fontSize: cq(rank === 0 ? 11 : 7), position: 'relative', minWidth: cq(9) }}>{rank + 1}</span>
                  <span className="xp-dn" style={{ fontSize: cq(rank === 0 ? 5.6 : 4.2), position: 'relative', flex: 1, lineHeight: 1.05 }}>{c.name(s.domain, s.category)}</span>
                  <span style={{ fontSize: cq(3), fontWeight: 800, position: 'relative' }}>{fmt(s.visits)}</span>
                </div>
              </In>
            );
          })}
        </div>
        <Line l={topQuip(share)} c={c} d={0.8 + list.length * 0.6} size={4.8} color={P.ink} />
      </Body>
    </>
  );
};

// ------------------------------------------------------------------ 5 genre bar race
const Genre: FC<{ c: Ctx }> = ({ c }) => {
  const cats = c.w.categories.filter((x) => x.category !== 'Other').slice(0, 6);
  const top = cats[0];
  useBeats([[2.6, () => { c.sfx('slam'); if (savage(c)) c.shake(); }]]);
  return (
    <>
      <Shape kind="stripes" color={P.ink} size={30} style={{ right: cq(-6), bottom: cq(14), opacity: .12 }} />
      <Body top={15} gap={2.4}>
        <In><p style={{ margin: 0, fontSize: cq(4.4), fontWeight: 800 }}>Your brain's favourite playground</p></In>
        <div className="xp-col" style={{ gap: cq(1.3) }}>
          {cats.map((x, i) => (
            <div key={x.category} style={{ display: 'flex', alignItems: 'center', gap: cq(2) }}>
              <span style={{ width: cq(28), fontSize: cq(3.1), fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label(x.category)}</span>
              <div style={{ flex: 1, height: cq(5), background: 'rgba(11,11,15,.1)', borderRadius: cq(1.5), overflow: 'hidden' }}>
                <motion.div initial={{ width: 0 }} animate={{ width: `${(x.share / top.share) * 100}%` }} transition={{ delay: 0.3 + i * 0.12, type: 'spring', stiffness: 90, damping: 16 }} style={{ height: '100%', background: i === 0 ? P.ink : catCol(x.category), borderRadius: cq(1.5) }} />
              </div>
              <span className="xp-dn" style={{ width: cq(10), textAlign: 'right', fontSize: cq(3.6) }}>{pct(x.share)}</span>
            </div>
          ))}
        </div>
        <In d={2.6} from="slam"><p className="xp-d" style={{ margin: `${cq(2)} 0 0`, fontSize: cq(fit(label(top.category) + '.', 13)), lineHeight: .9 }}>{label(top.category).toUpperCase()}.</p></In>
        <Line l={GENRE[top.category] ?? GENRE.Other} c={c} d={3.3} size={5} color={P.ink} kind="joke" />
      </Body>
    </>
  );
};

// ------------------------------------------------------------------ 6 guess your peak hour (game)
function Clock({ hours, peak, size }: { hours: number[]; peak: number; size: number }) {
  const max = Math.max(...hours, 1);
  return (
    <svg viewBox="-110 -110 220 220" style={{ width: cq(size), height: cq(size) }}>
      <circle r="104" fill="none" stroke="rgba(255,255,255,.2)" strokeWidth="2" />
      {hours.map((v, h) => {
        const a = (h / 24) * Math.PI * 2 - Math.PI / 2, r0 = 34, r1 = 34 + 64 * (v / max);
        return <motion.line key={h} x1={r0 * Math.cos(a)} y1={r0 * Math.sin(a)} initial={{ x2: r0 * Math.cos(a), y2: r0 * Math.sin(a) }} animate={{ x2: r1 * Math.cos(a), y2: r1 * Math.sin(a) }}
          transition={{ delay: h * 0.03, type: 'spring', stiffness: 120, damping: 14 }} stroke={h === peak ? P.yellow : 'rgba(255,255,255,.85)'} strokeWidth={h === peak ? 11 : 7} strokeLinecap="round" />;
      })}
      <circle r="26" fill={P.yellow} />
      <text textAnchor="middle" dy="6" fontSize="17" fontWeight="900" fill={P.ink} fontFamily="Archivo Variable, Archivo, sans-serif">{hourName(peak)}</text>
    </svg>
  );
}
const GuessHour: FC<{ c: Ctx }> = ({ c }) => {
  const peak = c.w.peakHour!;
  const [g, setG] = useState(21);
  const [locked, setLocked] = useState(false);
  const diff = Math.min(Math.abs(g - peak), 24 - Math.abs(g - peak));
  const lock = () => {
    setLocked(true); c.sfx(diff <= 1 ? 'ding' : diff <= 3 ? 'coin' : 'sad');
    if (diff <= 1) c.confetti(0.5, 0.4);
    setTimeout(c.done, 700);
  };
  return (
    <>
      <Body top={15} gap={2.6}>
        <In><span className="xp-chip" style={{ background: P.yellow, color: P.ink, fontSize: cq(3.2), letterSpacing: '.08em', alignSelf: 'flex-start' }}>🎮 GAME 2</span></In>
        <Kin text="WHEN ARE YOU MOST ONLINE?" size={9.6} d={0.1} stagger={0.018} />
        {!locked ? (
          <div className="xp-col" style={{ gap: cq(4), marginTop: cq(6), ...clickable }}>
            <p className="xp-d" style={{ margin: 0, fontSize: cq(24), textAlign: 'center', color: P.yellow }}>{hourName(g)}</p>
            <input aria-label="Your guess" className="xp-range" type="range" min={0} max={23} value={g} onChange={(e) => { setG(Number(e.target.value)); c.sfx('tick'); }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: cq(3), fontWeight: 700, opacity: .7 }}><span>12AM</span><span>6AM</span><span>12PM</span><span>6PM</span><span>11PM</span></div>
            <button className="xp-btn xp-d" onClick={lock} style={{ background: P.lime, color: P.ink, padding: `${cq(3.4)} 0`, fontSize: cq(6) }}>LOCK IT IN 🔒</button>
          </div>
        ) : (
          <>
            <In from="pop" style={{ alignSelf: 'center' }}><Clock hours={c.w.hourTotals} peak={peak} size={66} /></In>
            <In d={0.3}><p className="xp-dn" style={{ margin: 0, fontSize: cq(7), color: P.yellow }}>You guessed {hourName(g)}. It's {hourName(peak)}.</p></In>
            <Line l={guessHourLine(diff)} c={c} d={0.6} size={4.8} />
            <Line l={peakQuip(peak)} c={c} d={1.1} size={4.4} kind="joke" />
          </>
        )}
      </Body>
    </>
  );
};

// ------------------------------------------------------------------ 7 rabbit hole
const Hole: FC<{ c: Ctx }> = ({ c }) => {
  const h = c.w.longestRabbitHole!;
  const hops = useCount(h.hops, 2000, 600, () => c.sfx('tick'));
  useBeats([[0.2, () => c.build(2.4)], [2.7, () => { c.drop(); if (savage(c)) c.shake(); }]]);
  return (
    <>
      <div className="xp-fill" style={{ display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} style={{ position: 'absolute', width: cq(60), height: cq(60), border: `${cq(1.2)} solid ${[P.purple, P.pink, P.cyan][i % 3]}`, borderRadius: cq(6), animation: `xp-zoomtunnel 3.2s ${i * 0.36}s linear infinite`, opacity: 0 }} />
        ))}
      </div>
      <Body top={16} gap={2.4}>
        <In><p style={{ margin: 0, fontSize: cq(4.4), fontWeight: 800 }}>YOU WENT IN FOR ONE THING…</p></In>
        <In d={0.4} from="slam"><p className="xp-d" style={{ margin: 0, fontSize: cq(36), color: P.lime, lineHeight: .85 }}>{hops}</p></In>
        <In d={0.8}><p className="xp-d" style={{ margin: 0, fontSize: cq(9) }}>PAGES DEEP.</p></In>
        <In d={2.7} from="left"><p style={{ margin: 0, fontSize: cq(4.6), fontWeight: 700 }}>One sitting · {h.minutes} minutes · all {label(h.category)}</p></In>
        <Line l={holeQuip(h.hops, h.category)} c={c} d={3.2} size={5} kind="stat" />
      </Body>
    </>
  );
};

// ------------------------------------------------------------------ 8 niches
const Niches: FC<{ c: Ctx }> = ({ c }) => {
  const N = c.w.niches!;
  const top = N.top[0];
  const site = N.bySite[0];
  useBeats([[0.5, () => c.build(1.4)], [1.9, () => { c.drop(); c.confetti(0.5, 0.35, 70); }], ...N.top.slice(1, 5).map((_, i) => [2.4 + i * 0.25, () => c.sfx('pop')] as [number, () => void])]);
  return (
    <>
      {N.top.slice(1, 5).map((n, i) => (
        <motion.span key={n.id} className="xp-chip" initial={{ y: -500, rotate: -30 + i * 14, opacity: 0 }} animate={{ y: 0, opacity: 1, rotate: (i % 2 ? 6 : -7) }}
          transition={{ delay: 2.4 + i * 0.25, type: 'spring', stiffness: 220, damping: 11 }}
          style={{ position: 'absolute', left: `${[5, 40, 12, 36][i]}%`, top: `${[73, 76, 81, 85][i]}%`, maxWidth: '58%', overflow: 'hidden', textOverflow: 'ellipsis', background: [P.lime, P.yellow, P.cyan, P.pink][i], color: P.ink, fontSize: cq(3.2), whiteSpace: 'nowrap' }}>{n.emoji} {n.label} · {pct(n.share)}</motion.span>
      ))}
      <Body top={15} gap={2.2}>
        <In><p style={{ margin: 0, fontSize: cq(4.4), fontWeight: 800 }}>YOUR ALGORITHM THINKS YOU'RE INTO…</p></In>
        <In d={1.9} from="slam"><p style={{ margin: 0, fontSize: cq(20) }}>{top.emoji}</p></In>
        <In d={1.95} from="slam"><p className="xp-d" style={{ margin: 0, fontSize: cq(fit(top.label + '.', 10.5)), color: P.lime }}>{top.label.toUpperCase()}.</p></In>
        <Line l={NICHE_QUIP[top.id] ?? NICHE_QUIP.gaming} c={c} d={2.4} size={4.8} kind="joke" />
        {site && <In d={3.4} from="left"><p style={{ margin: 0, fontSize: cq(3.8), fontWeight: 700, background: 'rgba(255,255,255,.1)', borderRadius: cq(3), padding: `${cq(2)} ${cq(3)}` }}>On <b>{c.name(site.site)}</b>: {site.top.map((x) => `${x.emoji} ${pct(x.share)} ${x.label}`).join(' · ')}</p></In>}
        <In d={3.8}><p style={{ margin: 0, fontSize: cq(2.6), opacity: .55 }}>From page titles, read on this device and never saved.</p></In>
      </Body>
    </>
  );
};

// ------------------------------------------------------------------ 9 productivity vs chaos
const Meter: FC<{ c: Ctx }> = ({ c }) => {
  const m = c.r.meter!;
  const prodPct = Math.round(m.ratio * 100);
  useBeats([[0.6, () => c.sfx('whoosh')], [2.2, () => c.sfx(m.ratio >= 0.5 ? 'coin' : 'sad')]]);
  return (
    <>
      <Body top={15} gap={2.8}>
        <Kin text="PRODUCTIVITY VS CHAOS" size={10.5} stagger={0.02} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: cq(3) }}>
          <In d={0.4} from="left"><div><div style={{ fontSize: cq(12) }}>🧠</div><div className="xp-dn" style={{ fontSize: cq(9), color: P.blue }}><Count to={prodPct} ms={1600} delay={600} />%</div><div style={{ fontSize: cq(3), fontWeight: 800 }}>BUILDING</div></div></In>
          <In d={0.4} from="right"><div style={{ textAlign: 'right' }}><div style={{ fontSize: cq(12) }}>🌀</div><div className="xp-dn" style={{ fontSize: cq(9), color: P.pink }}><Count to={100 - prodPct} ms={1600} delay={600} />%</div><div style={{ fontSize: cq(3), fontWeight: 800 }}>CHAOS</div></div></In>
        </div>
        <div style={{ position: 'relative', height: cq(10), borderRadius: 99, background: `linear-gradient(90deg, ${P.blue}, ${P.purple} 50%, ${P.pink})`, overflow: 'visible' }}>
          <motion.div initial={{ left: '50%' }} animate={{ left: [`50%`, `${Math.max(8, Math.min(92, prodPct - 9))}%`, `${Math.max(8, Math.min(92, prodPct + 7))}%`, `${Math.max(6, Math.min(94, prodPct))}%`] }} transition={{ delay: 0.7, duration: 1.8, times: [0, .5, .75, 1] }}
            style={{ position: 'absolute', top: cq(-3), width: cq(16), height: cq(16), marginLeft: cq(-8), borderRadius: '50%', background: P.yellow, border: `${cq(1.4)} solid ${P.ink}`, display: 'grid', placeItems: 'center', fontSize: cq(7) }}>🪢</motion.div>
        </div>
        <Line l={meterQuip(m.ratio)} c={c} d={2.4} size={5.2} color={P.ink} kind="reading" />
        {c.r.doom && <In d={3.2}><p style={{ margin: 0, fontSize: cq(4), fontWeight: 700 }}>📱 <b className="xp-dn" style={{ fontSize: cq(6), color: P.pink }}>{fmt(c.r.doom.perDay)}</b> feed and video pages a day. Pages, not scrolls. We can't see scrolling.</p></In>}
        <In d={3.6}><p style={{ margin: 0, fontSize: cq(2.6), opacity: .6 }}>Building = work, learning, tech, design, money. Chaos = social, video, games, shopping.</p></In>
      </Body>
    </>
  );
};

// ------------------------------------------------------------------ 10 the roast (rapid fire)
const Roast: FC<{ c: Ctx }> = ({ c }) => {
  const lines = useMemo(() => {
    const fromEngine = c.w.insights.filter((i) => i.mode === 'roaster' || i.mode === 'twister').map((i) => i.text);
    const deck = roastDeck(c.w, c.r).map((l) => at(l, c.level));
    const seen = new Set<string>(); const out: string[] = [];
    for (const t of [...deck.slice(0, 2), ...fromEngine, ...deck.slice(2)]) { const k = t.slice(0, 24); if (!seen.has(k)) { seen.add(k); out.push(t); } if (out.length === 4) break; }
    return out;
  }, [c.w, c.r, c.level]);
  useBeats(lines.map((_, i) => [0.9 + i * 2.1, () => {
    const last = i === lines.length - 1;
    c.sfx(c.level === 'gentle' ? 'sparkle' : last && savage(c) ? 'airhorn' : 'rimshot');
    if (savage(c)) c.shake();
  }] as [number, () => void]));
  return (
    <>
      <Shape kind="burst" color={P.ink} size={60} className="xp-spin" style={{ right: cq(-26), top: cq(-14), opacity: .12 }} />
      <Body top={14} gap={2.4}>
        <div style={{ display: 'flex', alignItems: 'center', gap: cq(3) }}>
          <In from="spin"><span style={{ fontSize: cq(15) }}>🎤</span></In>
          <Kin text={c.level === 'gentle' ? 'THE COMPLIMENT ROAST.' : c.level === 'savage' ? 'NO MERCY ROUND.' : 'THE ROAST.'} size={10} avail={64} stagger={0.025} />
        </div>
        <div className="xp-col" style={{ gap: cq(2.2), marginTop: cq(1) }}>
          {lines.map((t, i) => (
            <In key={i} d={0.9 + i * 2.1} from={i % 2 ? 'right' : 'left'}>
              <p style={{ margin: 0, background: i % 2 ? P.ink : '#fff', color: i % 2 ? '#fff' : P.ink, borderRadius: cq(4), padding: `${cq(2.8)} ${cq(3.4)}`, fontSize: cq(4.3), fontWeight: 800, lineHeight: 1.25, transform: `rotate(${i % 2 ? 1.2 : -1.2}deg)` }}>{t}</p>
            </In>
          ))}
        </div>
        <In d={1.2 + lines.length * 2.1}><p style={{ margin: 0, fontSize: cq(2.8), fontWeight: 700, opacity: .7 }}>Every roast is built on a real number from your history.</p></In>
      </Body>
    </>
  );
};

// ------------------------------------------------------------------ 11 personality (hold to reveal)
const Personality: FC<{ c: Ctx }> = ({ c }) => {
  const p = c.w.personality;
  const [charge, setCharge] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const holding = useRef(false);
  const raf = useRef(0);
  const ready = p.status === 'ready' && p.mix.length > 0;
  const val = useRef(0);
  const shown = useRef(false);
  const tick = () => {
    const n = Math.max(0, Math.min(1, val.current + (holding.current ? 0.022 : -0.04)));
    val.current = n;
    setCharge(n);
    if (n >= 1 && !shown.current) {
      shown.current = true; holding.current = false; raf.current = 0;
      setRevealed(true); c.drop(); c.sfx('levelup'); c.confetti(0.5, 0.4, 160); if (savage(c)) c.shake();
      setTimeout(c.done, 900);
      return;
    }
    raf.current = n > 0 || holding.current ? requestAnimationFrame(tick) : 0;
  };
  const down = () => { if (shown.current) return; holding.current = true; c.build(1.3); if (!raf.current) raf.current = requestAnimationFrame(tick); };
  const up = () => { holding.current = false; };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  useEffect(() => { if (!ready) c.done(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const top = p.mix[0];
  return (
    <>
      <Shape kind="rings" color={P.purple} size={110} className="xp-spin" style={{ left: cq(-25), top: cq(20), opacity: .4 }} />
      <Body top={15} gap={2.6}>
        <In><p style={{ margin: 0, fontSize: cq(4.4), fontWeight: 800, color: P.pink }}>MEET YOUR INTERNET ALTER EGO</p></In>
        {!ready && <>
          <Kin text="STILL FORMING." size={12} />
          <In d={.5}><p style={{ margin: 0, fontSize: cq(4.6), fontWeight: 700 }}>We need about a week of browsing to tell. {Math.round(p.progress * 100)}% there.</p></In>
        </>}
        {ready && !revealed && <>
          <Line l={personalityHype} c={c} size={5.6} />
          <div style={{ display: 'grid', placeItems: 'center', marginTop: cq(8), ...clickable }}>
            <button className="xp-btn" onPointerDown={down} onPointerUp={up} onPointerLeave={up} onPointerCancel={up} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') down(); }} onKeyUp={up}
              aria-label="Hold to reveal" style={{ position: 'relative', width: cq(56), height: cq(56), borderRadius: '50%', background: P.ink, border: `${cq(1)} solid rgba(255,255,255,.2)`, touchAction: 'none', transform: `scale(${1 + charge * 0.12}) rotate(${charge > 0.05 ? Math.sin(charge * 90) * 3 * charge : 0}deg)` }}>
              <svg viewBox="0 0 100 100" style={{ position: 'absolute', inset: cq(-2), width: 'calc(100% + 4cqw)', height: 'calc(100% + 4cqw)', transform: 'rotate(-90deg)' }}>
                <circle cx="50" cy="50" r="46" fill="none" stroke={P.lime} strokeWidth="6" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - charge} />
              </svg>
              <span className="xp-d" style={{ fontSize: cq(6.4), color: P.lime, lineHeight: 1 }}>{charge > 0.05 ? `${Math.round(charge * 100)}%` : 'HOLD'}<br /><span style={{ fontSize: cq(3.6), color: '#fff' }}>{charge > 0.05 ? 'KEEP HOLDING' : 'TO REVEAL'}</span></span>
            </button>
          </div>
        </>}
        {ready && revealed && <>
          <In from="slam"><p className="xp-d" style={{ margin: 0, fontSize: cq(fit(top.archetype.name + '.', 12.5)), color: P.lime, lineHeight: .9 }}>{top.archetype.name.toUpperCase()}.</p></In>
          <In d={0.4}><p style={{ margin: 0, fontSize: cq(4.8), fontWeight: 700, fontStyle: 'italic' }}>“{top.archetype.tagline}”</p></In>
          <div className="xp-col" style={{ gap: cq(1.6), marginTop: cq(2) }}>
            {p.mix.map((m, i) => (
              <div key={m.archetype.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: cq(3.4), fontWeight: 800 }}><span>{m.archetype.name}</span><span>{m.pct}%</span></div>
                <div style={{ height: cq(3), background: 'rgba(255,255,255,.12)', borderRadius: 99, overflow: 'hidden' }}><motion.div initial={{ width: 0 }} animate={{ width: `${m.pct}%` }} transition={{ delay: 0.6 + i * 0.15, duration: .8 }} style={{ height: '100%', background: [P.lime, P.pink, P.cyan][i] }} /></div>
              </div>
            ))}
          </div>
          {p.why[0] && <In d={1.2}><p style={{ margin: 0, fontSize: cq(3.4), opacity: .75 }}>Why: {p.why[0]}</p></In>}
        </>}
      </Body>
    </>
  );
};

// ------------------------------------------------------------------ 12 rewards / level up
const Rewards: FC<{ c: Ctx }> = ({ c }) => {
  const r = c.r;
  const [flip, setFlip] = useState<string | null>(null);
  const span = Math.max(1, r.nextAt - r.prevAt);
  const into = Math.min(1, (r.xp - r.prevAt) / span);
  const xp = useCount(r.xp, 1800, 400, () => c.sfx('coin'));
  const badges = r.badges.slice(0, 8);
  useBeats([[2.3, () => { c.sfx('levelup'); c.confetti(0.5, 0.25, 140); }], ...badges.map((_, i) => [3 + i * 0.22, () => c.sfx('pop')] as [number, () => void])]);
  return (
    <>
      <Body top={14} gap={2}>
        <In><span className="xp-chip" style={{ background: P.lime, color: P.ink, fontSize: cq(3.2), letterSpacing: '.08em', alignSelf: 'flex-start' }}>🏆 REWARDS UNLOCKED</span></In>
        <In d={2.3} from="slam"><p className="xp-d" style={{ margin: 0, fontSize: cq(12) }}>LEVEL {r.level}</p></In>
        <In d={2.5}><p className="xp-dn" style={{ margin: 0, fontSize: cq(6), color: P.yellow }}>{r.title}</p></In>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: cq(3), fontWeight: 800, opacity: .8 }}><span>{fmt(xp)} XP</span><span>Next level at {fmt(r.nextAt)}</span></div>
          <div style={{ height: cq(3.6), borderRadius: 99, background: 'rgba(255,255,255,.12)', overflow: 'hidden', marginTop: cq(1) }}>
            <motion.div className="xp-holo" initial={{ width: 0 }} animate={{ width: `${Math.max(4, into * 100)}%` }} transition={{ delay: 0.4, duration: 1.8, ease: 'easeOut' }} style={{ height: '100%' }} />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: cq(1.8), marginTop: cq(1.2) }}>
          {badges.map((b, i) => {
            const open = flip === b.id;
            return (
              <In key={b.id} d={3 + i * 0.22} from="pop">
                <button className="xp-btn" onClick={() => { setFlip(open ? null : b.id); c.sfx('click'); }} aria-expanded={open}
                  style={{ ...clickable, width: '100%', minHeight: cq(15.5), borderRadius: cq(3.4), padding: `${cq(1.8)} ${cq(2.2)}`, textAlign: 'left', background: b.kind === 'good' ? 'rgba(33,208,122,.2)' : 'rgba(255,61,154,.2)', border: `${cq(.5)} solid ${b.kind === 'good' ? P.green : P.pink}` }}>
                  {!open ? (
                    <span style={{ display: 'flex', alignItems: 'center', gap: cq(1.8) }}><span style={{ fontSize: cq(7) }}>{b.emoji}</span>
                      <span><span className="xp-dn" style={{ display: 'block', fontSize: cq(3.4), lineHeight: 1.05 }}>{b.name}</span><span style={{ fontSize: cq(2.4), fontWeight: 800, color: b.kind === 'good' ? P.green : P.pink }}>{b.kind === 'good' ? `+${b.xp} XP · EARNED` : `+${b.xp} XP · GUILTY`}</span></span></span>
                  ) : (
                    <span style={{ display: 'block', fontSize: cq(2.7), fontWeight: 700, lineHeight: 1.25 }}><b>{b.stat}.</b> {lineAt(b, c.level)}</span>
                  )}
                </button>
              </In>
            );
          })}
        </div>
        {badges.length > 0 && <In d={3.2 + badges.length * 0.22}><p style={{ margin: 0, fontSize: cq(3), fontWeight: 700, opacity: .7 }}>Tap a badge to see the number behind it.</p></In>}
        <Line l={levelQuip(r)} c={c} d={3.6 + badges.length * 0.22} size={3.9} />
      </Body>
    </>
  );
};

// ------------------------------------------------------------------ 13 finale
const Finale: FC<{ c: Ctx }> = ({ c }) => {
  const w = c.w, r = c.r;
  const p = w.personality.status === 'ready' ? w.personality.mix[0]?.archetype.name : null;
  const rows: [string, string][] = [
    ['Alter ego', p ?? 'Still forming'],
    ['Genre', w.categories[0] ? label(w.categories[0].category) : '—'],
    ['#1 site', w.top10[0] ? c.name(w.top10[0].domain, w.top10[0].category) : '—'],
    ...(w.niches?.top[0] ? [['Niche', `${w.niches.top[0].emoji} ${w.niches.top[0].label}`] as [string, string]] : []),
    ['Peak hour', w.peakHour !== null ? hourName(w.peakHour) : '—'],
    ['Level', `${r.level} · ${r.title}`],
  ];
  useBeats([[0.3, () => c.sfx('sparkle')]]);
  return (
    <>
      <Shape kind="burst" color={P.yellow} size={46} className="xp-spin" style={{ right: cq(-16), top: cq(-10) }} />
      <Shape kind="dots" color={P.lime} size={30} className="xp-float" style={{ left: cq(-4), bottom: cq(30) }} />
      <Body top={13} gap={2.2}>
        <Kin text={`${w.nickname ? w.nickname.toUpperCase() + "'S" : 'MY'} INTERNET HAS A PLOT.`} size={9.4} stagger={0.02} />
        <In d={0.5} from="rise">
          <div style={{ background: P.ink, borderRadius: cq(5), padding: `${cq(3)} ${cq(4)}`, display: 'grid', gap: cq(1.4) }}>
            {rows.map(([k, v], i) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: cq(3), borderBottom: i < rows.length - 1 ? '1px solid rgba(255,255,255,.1)' : 0, paddingBottom: cq(1.2) }}>
                <span style={{ fontSize: cq(3.2), fontWeight: 700, opacity: .6 }}>{k}</span>
                <span className="xp-dn" style={{ fontSize: cq(3.8), textAlign: 'right', color: [P.lime, P.pink, P.yellow, P.cyan, '#fff', P.lime][i] }}>{v}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: cq(3.2), fontWeight: 800 }}><span>{fmt(w.visits)} visits</span><span>{fmt(w.uniqueSites)} sites</span><span>{r.badges.length} badges</span></div>
          </div>
        </In>
        <Line l={signOff} c={c} d={0.9} size={4.2} />
        <div data-nocapture className="xp-col" style={{ gap: cq(1.8), marginTop: 'auto', ...clickable }}>
          <button className="xp-btn xp-d xp-holo xp-pulse" onClick={c.share} style={{ padding: `${cq(3.4)} 0`, fontSize: cq(5.8), color: P.ink }}>📤 SHARE MY PLOT</button>
          <div style={{ display: 'flex', gap: cq(1.6) }}>
            <button className="xp-btn" onClick={c.replay} style={{ flex: 1, padding: `${cq(2.6)} 0`, background: 'rgba(255,255,255,.12)', fontSize: cq(3.6), fontWeight: 800 }}>↻ Replay</button>
            {c.extras.map((x) => <button key={x.label} className="xp-btn" onClick={x.onClick} style={{ flex: 1, padding: `${cq(2.6)} 0`, background: 'rgba(255,255,255,.12)', fontSize: cq(3.6), fontWeight: 800 }}>{x.label}</button>)}
            <button className="xp-btn" onClick={c.close} style={{ flex: 1, padding: `${cq(2.6)} 0`, background: 'rgba(255,255,255,.12)', fontSize: cq(3.6), fontWeight: 800 }}>✕ Done</button>
          </div>
        </div>
      </Body>
    </>
  );
};

/** The slides this person's data can honestly support, in order. */
export function buildSlides(w: Wrapped, r: Rewards): SlideDef[] {
  const S: SlideDef[] = [];
  S.push({ key: 'intro', title: 'Intro', bg: P.purple, fg: '#fff', intensity: 2, ms: 6200, C: Intro });
  S.push({ key: 'numbers', title: 'The numbers', bg: P.ink, fg: '#fff', intensity: 2, ms: 7600, C: Numbers });
  if (w.top10.length >= 4 && w.visits >= 80) S.push({ key: 'guess', title: 'Guess your #1', bg: P.yellow, fg: P.ink, intensity: 1, ms: 5200, interactive: true, C: GuessTop });
  if (w.top10.length >= 3) S.push({ key: 'top5', title: 'Top sites', bg: P.pink, fg: P.ink, intensity: 3, ms: 8200, C: Top5 });
  if (w.categories.length) S.push({ key: 'genre', title: 'Genre', bg: P.lime, fg: P.ink, intensity: 3, ms: 7800, C: Genre });
  if (w.peakHour !== null && w.visits >= 120) S.push({ key: 'hour', title: 'Peak hour', bg: P.blue, fg: '#fff', intensity: 1, ms: 6200, interactive: true, C: GuessHour });
  if (w.longestRabbitHole && w.longestRabbitHole.hops >= 6) S.push({ key: 'hole', title: 'Rabbit hole', bg: P.ink, fg: '#fff', intensity: 2, ms: 7600, C: Hole });
  if (w.niches && w.niches.top.length) S.push({ key: 'niches', title: 'Niches', bg: P.purple, fg: '#fff', intensity: 3, ms: 8800, C: Niches });
  if (r.meter) S.push({ key: 'meter', title: 'Productivity vs chaos', bg: P.paper, fg: P.ink, intensity: 2, ms: 7800, C: Meter });
  if (w.visits >= 150 && (w.insights.length || roastDeck(w, r).length)) S.push({ key: 'roast', title: 'The roast', bg: P.tang, fg: P.ink, intensity: 3, ms: 10500, C: Roast });
  S.push({ key: 'personality', title: 'Alter ego', bg: '#140b2e', fg: '#fff', intensity: 1, ms: 7000, interactive: w.personality.status === 'ready', C: Personality });
  S.push({ key: 'rewards', title: 'Rewards', bg: P.ink, fg: '#fff', intensity: 3, ms: 11500, C: Rewards });
  S.push({ key: 'finale', title: 'Your plot', bg: P.purple, fg: '#fff', intensity: 2, ms: 0, C: Finale });
  return S;
}
