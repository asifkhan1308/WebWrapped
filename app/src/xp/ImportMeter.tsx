import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { P } from './ui';

const LINES = [
  'Opening your history. Brace yourself…',
  'Reading page after page after page…',
  'Keeping site names. Throwing away the rest…',
  'Spotting your niches. Titles are not kept…',
  'Counting the 2am visits. There are some…',
  'Sorting websites into categories of chaos…',
  'Almost there. Your tabs are being judged…',
];
const SEGS = 24;
const COLS = [P.purple, P.pink, P.tang, P.yellow, P.lime, P.cyan];

/** The extension's import progress, with real counts and something to look at while it runs. */
export function ImportMeter({ processed, total }: { processed: number; total: number }) {
  const [line, setLine] = useState(0);
  useEffect(() => { const t = setInterval(() => setLine((l) => (l + 1) % LINES.length), 1400); return () => clearInterval(t); }, []);
  const p = total ? processed / total : 0.03;
  const lit = Math.floor(p * SEGS);
  return (
    <div style={{ marginTop: 24, maxWidth: 640, background: 'rgba(255,255,255,.05)', borderRadius: 24, padding: 20 }} role="progressbar" aria-valuenow={Math.round(p * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <span style={{ fontFamily: '"Archivo Variable", Archivo, sans-serif', fontWeight: 900, fontStretch: '125%', fontSize: 56, lineHeight: 1, color: P.lime }}>{Math.round(p * 100)}%</span>
        <span style={{ fontWeight: 700, opacity: .7 }}>{processed.toLocaleString('en-GB')} / {total.toLocaleString('en-GB')} pages read</span>
      </div>
      <div style={{ display: 'flex', gap: 4, height: 18, marginTop: 12 }}>
        {Array.from({ length: SEGS }, (_, i) => (
          <motion.span key={i} animate={{ scaleY: i < lit ? 1 : 0.45, opacity: i < lit ? 1 : 0.2 }} transition={{ type: 'spring', stiffness: 600, damping: 18 }} style={{ flex: 1, borderRadius: 4, background: i < lit ? COLS[i % COLS.length] : '#fff' }} />
        ))}
      </div>
      <div style={{ minHeight: 28, marginTop: 10 }}>
        <AnimatePresence mode="wait">
          <motion.p key={line} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} style={{ margin: 0, fontWeight: 700 }}>{LINES[line]}</motion.p>
        </AnimatePresence>
      </div>
      <p style={{ margin: '6px 0 0', fontSize: 13, opacity: .55 }}>Your Wrapped opens on its own when this finishes.</p>
    </div>
  );
}
