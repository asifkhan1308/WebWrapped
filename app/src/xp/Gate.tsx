import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import type { NameMode, RoastLevel, Wrapped } from '../analytics/types';
import { makeNamer, NAME_MODE_LABEL } from './aliases';
import { at, LEVELS, numbersQuip, roastDeck } from './copy';
import { rewardsFor } from './rewards';
import { sound } from './sound';
import { cq, In, isExtension, Kin, P, Shape } from './ui';

export interface GateChoice { level: RoastLevel; names: NameMode; sound: boolean; niches: boolean }
const LEVEL_COL: Record<RoastLevel, string> = { gentle: P.cyan, sarcastic: P.yellow, savage: P.tang };

export function Gate({ w, initial, nichesAvailable, onStart, onClose }: { w: Wrapped; initial: GateChoice; nichesAvailable: boolean; onStart: (c: GateChoice) => void; onClose: () => void }) {
  const [c, setC] = useState<GateChoice>(initial);
  const [shake, setShake] = useState(0);
  const r = useMemo(() => rewardsFor(w), [w]);
  const sample = useMemo(() => roastDeck(w, r)[0] ?? numbersQuip(w), [w, r]);
  const top = w.topSites[0];
  const preview = top ? makeNamer(c.names)(top.domain, top.category) : null;
  const pick = (level: RoastLevel) => {
    setC((x) => ({ ...x, level }));
    if (c.sound) sound.play(level === 'savage' ? 'airhorn' : level === 'sarcastic' ? 'rimshot' : 'sparkle');
    if (level === 'savage') setShake((s) => s + 1);
  };
  const tog = (on: boolean) => ({ background: on ? P.lime : 'rgba(255,255,255,.1)', color: on ? P.ink : '#fff' });

  return (
    <div key={shake} className={`xp-fill xp-col ${shake ? 'xp-shake' : ''}`} style={{ background: P.ink, padding: `${cq(6)} ${cq(6)} ${cq(5)}`, gap: cq(2.4), overflowY: 'auto', overflowX: 'hidden', scrollbarWidth: 'none' }}>
      <Shape kind="rings" color={P.purple} size={70} className="xp-spin" style={{ right: cq(-28), top: cq(-20), opacity: .55 }} />
      <Shape kind="burst" color={LEVEL_COL[c.level]} size={34} className="xp-spin" style={{ left: cq(-12), bottom: cq(30), opacity: .25 }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
        <span className="xp-chip xp-d" style={{ background: P.purple, fontSize: cq(3.4) }}>WebWrapped</span>
        <button className="xp-btn" onClick={onClose} aria-label="Close" style={{ background: 'rgba(255,255,255,.1)', width: cq(10), height: cq(10), fontSize: cq(4.5) }}>✕</button>
      </div>
      <div style={{ position: 'relative' }}>
        <In><p style={{ margin: 0, fontSize: cq(3.6), fontWeight: 800, color: P.lime, letterSpacing: '.08em' }}>BEFORE THE SHOW</p></In>
        <Kin text="HOW HARD SHOULD WE ROAST YOU?" size={8.4} d={0.1} stagger={0.018} style={{ marginTop: cq(1.2) }} />
      </div>

      <div role="radiogroup" aria-label="Roast level" className="xp-col" style={{ gap: cq(1.6), position: 'relative' }}>
        {LEVELS.map((L, i) => {
          const on = c.level === L.id;
          return (
            <In key={L.id} d={0.35 + i * 0.08} from="left">
              <button role="radio" aria-checked={on} className="xp-btn" onClick={() => pick(L.id)}
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: cq(3), padding: `${cq(1.8)} ${cq(3.6)}`, borderRadius: cq(4.5), textAlign: 'left', background: on ? LEVEL_COL[L.id] : 'rgba(255,255,255,.07)', color: on ? P.ink : '#fff', boxShadow: on ? `0 0 0 ${cq(.8)} #fff inset` : 'none', transform: on ? 'scale(1.02)' : undefined }}>
                <span style={{ fontSize: cq(7.4) }}>{L.emoji}</span>
                <span style={{ flex: 1 }}>
                  <span className="xp-d" style={{ display: 'block', fontSize: cq(5.6) }}>{L.name.toUpperCase()}</span>
                  <span style={{ display: 'block', fontSize: cq(3.1), fontWeight: 600, opacity: .8, marginTop: cq(.4) }}>{L.blurb}</span>
                </span>
                {on && <span className="xp-dn" style={{ fontSize: cq(5) }}>✓</span>}
              </button>
            </In>
          );
        })}
      </div>

      <div style={{ minHeight: cq(14), position: 'relative' }}>
        <AnimatePresence mode="wait">
          <motion.div key={c.level} initial={{ opacity: 0, y: 12, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: .22 }}
            style={{ background: 'rgba(255,255,255,.08)', borderRadius: cq(4), padding: `${cq(2)} ${cq(3.4)}`, fontSize: cq(3.5), fontWeight: 700, lineHeight: 1.28 }}>
            <span style={{ color: LEVEL_COL[c.level], fontSize: cq(2.6), letterSpacing: '.08em', display: 'block', marginBottom: cq(.6) }}>A TASTE, FROM YOUR OWN DATA</span>
            “{at(sample, c.level)}”
          </motion.div>
        </AnimatePresence>
      </div>

      <div style={{ position: 'relative' }}>
        <p style={{ margin: `0 0 ${cq(1.2)}`, fontSize: cq(3), fontWeight: 800, letterSpacing: '.06em', opacity: .8 }}>WEBSITE NAMES</p>
        <div style={{ display: 'flex', gap: cq(1.6) }}>
          {(['roast', 'cool', 'real'] as NameMode[]).map((m) => (
            <button key={m} className="xp-btn" aria-pressed={c.names === m} onClick={() => { setC((x) => ({ ...x, names: m })); if (c.sound) sound.play('click'); }}
              style={{ flex: 1, padding: `${cq(1.8)} 0`, fontSize: cq(3.3), fontWeight: 800, ...tog(c.names === m) }}>{NAME_MODE_LABEL[m]}</button>
          ))}
        </div>
        {preview && <p style={{ margin: `${cq(1.6)} 0 0`, fontSize: cq(3.2), opacity: .75 }}>Your #1 site shows as <b style={{ color: P.lime }}>{preview}</b></p>}
      </div>

      <div style={{ display: 'flex', gap: cq(1.6), position: 'relative' }}>
        <button className="xp-btn" aria-pressed={c.sound} onClick={() => setC((x) => ({ ...x, sound: !x.sound }))} style={{ flex: 1, padding: `${cq(1.8)} 0`, fontSize: cq(3.3), fontWeight: 800, ...tog(c.sound) }}>{c.sound ? '🔊 Sound on' : '🔇 Sound off'}</button>
        {nichesAvailable && <button className="xp-btn" aria-pressed={c.niches} onClick={() => setC((x) => ({ ...x, niches: !x.niches }))} style={{ flex: 1, padding: `${cq(1.8)} 0`, fontSize: cq(3.3), fontWeight: 800, ...tog(c.niches) }}>{c.niches ? '🎯 Niches on' : '🎯 Niches off'}</button>}
      </div>

      <div style={{ marginTop: 'auto', position: 'relative' }}>
        <button className="xp-btn xp-holo xp-pulse xp-d" onClick={() => { if (c.sound) { sound.setMuted(false); sound.start(); sound.play('drop'); } else sound.setMuted(true); onStart(c); }}
          style={{ width: '100%', padding: `${cq(3.4)} 0`, fontSize: cq(6.4), color: P.ink }}>START THE SHOW ▶</button>
        <p style={{ margin: `${cq(1.8)} 0 0`, textAlign: 'center', fontSize: cq(2.8), opacity: .55 }}>Every number is real. Jokes are labelled. Nothing leaves this {isExtension() ? 'computer' : 'browser tab'}.</p>
      </div>
    </div>
  );
}
