import { toPng } from 'html-to-image';
import { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import { label } from '@core/categories/catalogue';
import { MODE_NAMES } from '@core/analytics/roast';
import type { Wrapped } from '@core/analytics/types';
import { C, pct, signatureHabit } from '../theme';
import { Shape } from '../ui/bits';

export type Format = 'story' | 'square' | 'portrait';
export type CardType = 'identity' | 'personality' | 'interest' | 'favourite' | 'roast' | 'award' | 'curiosity' | 'twist';
export const FORMATS: { k: Format; label: string; w: number; h: number }[] = [
  { k: 'story', label: 'Story 9:16', w: 1080, h: 1920 },
  { k: 'square', label: 'Square 1:1', w: 1080, h: 1080 },
  { k: 'portrait', label: 'Post 4:5', w: 1080, h: 1350 },
];
export const PALETTES = [
  { k: 'purple', bg: C.purple, fg: '#fff', hi: C.lime, blkBg: C.lime, blkFg: C.ink, shape: C.pink },
  { k: 'ink', bg: C.ink, fg: '#fff', hi: C.lime, blkBg: C.lime, blkFg: C.ink, shape: C.tang },
  { k: 'lime', bg: C.lime, fg: C.ink, hi: C.ink, blkBg: C.ink, blkFg: C.lime, shape: C.purple },
  { k: 'pink', bg: C.pink, fg: C.ink, hi: C.ink, blkBg: C.ink, blkFg: C.pink, shape: C.yellow },
  { k: 'blue', bg: C.blue, fg: '#fff', hi: C.yellow, blkBg: C.yellow, blkFg: C.ink, shape: C.pink },
  { k: 'tang', bg: C.tang, fg: C.ink, hi: C.ink, blkBg: C.ink, blkFg: C.paper, shape: C.blue },
];
export type Palette = (typeof PALETTES)[number];
export interface CardOpts { nickname: boolean; numbers: boolean; siteNames: boolean; award: number; roast: number }

/** Roast lines that are safe on a card: none that name a site unless site names are switched on. */
export function cardLines(w: Wrapped, siteNames: boolean) {
  const domains = w.top10.map((s) => s.domain);
  return w.insights.filter((i) => siteNames || !domains.some((d) => i.text.includes(d)));
}

export function availableCards(w: Wrapped): { k: CardType; label: string }[] {
  const all: [CardType, string, boolean][] = [
    ['identity', 'Final identity', true],
    ['personality', 'Personality', w.personality.status === 'ready'],
    ['interest', 'Top interest', w.categories.length > 0],
    ['favourite', 'Favourite site', w.topSites.length > 0],
    ['roast', 'Funny roast', cardLines(w, false).length > 0],
    ['award', 'Special award', w.awards.length > 0],
    ['curiosity', 'Curiosity score', w.curiosity !== null],
    ['twist', 'Plot twist', !!(w.unexpected || w.biggestRiser)],
  ];
  return all.filter((a) => a[2]).map(([k, l]) => ({ k, label: l }));
}
export const DEFAULT_PALETTE: Record<CardType, string> = { identity: 'ink', personality: 'purple', interest: 'lime', favourite: 'tang', roast: 'pink', award: 'ink', curiosity: 'blue', twist: 'lime' };

/** A card is drawn at its real export size (1080 wide); previews scale it down. */
export const Card = forwardRef<HTMLDivElement, { w: Wrapped; type: CardType; format: Format; pal: Palette; opts: CardOpts }>(({ w, type, format, pal, opts }, ref) => {
  const F = FORMATS.find((f) => f.k === format)!;
  const k = format === 'story' ? 1 : format === 'portrait' ? 0.82 : 0.68;
  const who = opts.nickname && w.nickname ? `${w.nickname}'s internet` : 'My internet';
  const p = w.personality;
  const top = w.categories[0];
  const disp = (size: number, extra: React.CSSProperties = {}): React.CSSProperties => ({ fontFamily: '"Archivo Variable", "Arial Black", sans-serif', fontStretch: '125%', fontWeight: 900, letterSpacing: '-0.02em', lineHeight: 0.92, fontSize: size * k, margin: 0, ...extra });
  const blk: React.CSSProperties = { background: pal.blkBg, color: pal.blkFg, padding: '0.04em 0.18em 0.1em', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' };
  const small = (t: string) => <p style={{ fontSize: 40 * k, fontWeight: 700, margin: 0, opacity: 0.9 }}>{t}</p>;
  const body = (t: string, extra: React.CSSProperties = {}) => <p style={{ fontSize: 44 * k, fontWeight: 600, lineHeight: 1.25, margin: `${28 * k}px 0 0`, maxWidth: 880, ...extra }}>{t}</p>;
  const award = w.awards[opts.award] ?? w.awards[0];
  const roast = cardLines(w, opts.siteNames)[opts.roast] ?? cardLines(w, opts.siteNames)[0];
  const tw = w.unexpected ?? (w.biggestRiser ? { category: w.biggestRiser.category, normal: w.biggestRiser.from, recent: w.biggestRiser.to } : null);
  const shapeKind = ({ identity: 'checker', personality: 'rings', interest: 'stripes', favourite: 'dots', roast: 'burst', award: 'rings', curiosity: 'dots', twist: 'burst' } as const)[type];

  let main: React.ReactNode = null;
  if (type === 'identity') {
    const rows: [string, string][] = [
      ['Main personality', p.status === 'ready' ? p.mix[0].archetype.name : 'Still forming'],
      ['Secondary', p.status === 'ready' && p.mix[1] ? p.mix[1].archetype.name : '—'],
      ['Top interest', top ? label(top.category) : '—'],
      ['Signature habit', signatureHabit(w.features, w)],
      ['Special award', w.awards[0]?.name ?? '—'],
    ];
    main = (<>
      {small(`${who} · identity card`)}
      <div style={{ marginTop: 30 * k, display: 'grid', gap: 22 * k }}>
        {rows.map(([a, b], i) => (
          <div key={a}><p style={{ margin: 0, fontSize: 30 * k, fontWeight: 700, opacity: 0.7 }}>{a}</p><p style={disp(i === 0 ? 92 : 58, i === 0 ? { color: pal.hi } : {})}>{b}</p></div>
        ))}
      </div>
    </>);
  } else if (type === 'personality') {
    main = (<>
      {small('Meet my internet alter ego')}
      <p style={disp(150, { marginTop: 30 * k, color: pal.hi })}>{p.mix[0]?.archetype.name.replace(/^The /, 'The\n')}</p>
      {p.mix.length > 1 && <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 40 * k }}>{p.mix.map((m) => <span key={m.archetype.id} style={{ ...blk, fontSize: 40 * k, fontWeight: 800 }}>{m.pct}% {m.archetype.name.replace(/^The /, '')}</span>)}</div>}
      {body(p.mix[0]?.archetype.tagline ?? '')}
    </>);
  } else if (type === 'interest' && top) {
    main = (<>
      {small("My brain's favourite playground")}
      <p style={disp(170, { marginTop: 30 * k })}><span style={blk}>{label(top.category)}</span></p>
      {opts.numbers && body(`${pct(top.share)} of my categorised visits`)}
    </>);
  } else if (type === 'favourite' && w.topSites[0]) {
    const s = w.topSites[0];
    main = (<>
      {small('My number one website')}
      <p style={disp(opts.siteNames ? 140 : 120, { marginTop: 30 * k, wordBreak: 'break-word' })}>{opts.siteNames ? s.domain : `A ${label(s.category)} site`}</p>
      {opts.numbers && body(`${s.visits.toLocaleString('en-GB')} visits. Some websites were just a phase. This one became family.`)}
      {!opts.siteNames && <p style={{ fontSize: 28 * k, opacity: 0.7, margin: `${20 * k}px 0 0` }}>Site name hidden.</p>}
    </>);
  } else if (type === 'roast' && roast) {
    main = (<>
      {small(`${MODE_NAMES[roast.mode]} says`)}
      <p style={disp(roast.text.length > 110 ? 70 : 88, { marginTop: 30 * k, lineHeight: 1.02, fontStretch: '110%' })}>“{roast.text}”</p>
    </>);
  } else if (type === 'award' && award) {
    main = (<>
      {small('And the award goes to… me')}
      <p style={{ fontSize: 220 * k, margin: `${20 * k}px 0 0`, lineHeight: 1 }}>{award.glyph}</p>
      <p style={disp(104, { marginTop: 20 * k, color: pal.hi })}>{award.name}</p>
      {body(award.description)}
    </>);
  } else if (type === 'curiosity' && w.curiosity !== null) {
    main = (<>
      {small(`${who}: curiosity score`)}
      <p style={disp(420, { color: 'transparent', WebkitTextStroke: `${10 * k}px ${pal.hi}`, marginTop: 10 * k })}>{w.curiosity}</p>
      <p style={disp(72)}><span style={blk}>{w.curiosityLabel}</span></p>
      {opts.numbers && body(`${w.newSites} new sites found · ${w.rabbitHoles} rabbit holes`)}
    </>);
  } else if (type === 'twist' && tw) {
    main = (<>
      <p style={disp(170, { transform: 'rotate(-5deg)', transformOrigin: 'left' })}><span style={blk}>PLOT TWIST.</span></p>
      <p style={disp(130, { marginTop: 50 * k, color: pal.hi })}>{label(tw.category)}</p>
      {body(`${pct(tw.normal)} → ${pct(tw.recent)} of my visits${w.unexpected ? ' lately' : ''}. Character development detected.`)}
    </>);
  }

  return (
    <div ref={ref} style={{ width: F.w, height: F.h, background: pal.bg, color: pal.fg, padding: 80 * k + 10, boxSizing: 'border-box', position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', fontFamily: 'Inter, system-ui, sans-serif', whiteSpace: 'pre-line' }}>
      <Shape kind={shapeKind} color={pal.shape} style={{ position: 'absolute', width: 420 * k, right: -90 * k, top: -60 * k, opacity: 0.95 }} />
      <Shape kind="scribble" color={pal.fg} style={{ position: 'absolute', width: 1300, left: -60, bottom: 150 * k, opacity: 0.35 }} />
      <div style={{ position: 'relative', fontFamily: '"Archivo Variable", sans-serif', fontStretch: '125%', fontWeight: 900, fontSize: 34 * k, alignSelf: 'flex-start', background: pal.fg, color: pal.bg, padding: '10px 26px', borderRadius: 999 }}>WebWrapped</div>
      <div style={{ position: 'relative' }}>{main}</div>
      <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', gap: 20, fontSize: 28 * k, fontWeight: 700 }}>
        <span>Your internet has a plot.</span><span style={{ opacity: 0.75 }}>{w.periodLabel}</span>
      </div>
    </div>
  );
});
Card.displayName = 'Card';

/** Scales a full-size card into whatever width it is given. */
export function Preview({ children, w, h, max = 420 }: { children: React.ReactNode; w: number; h: number; max?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(max);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(Math.min(max, el.clientWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [max]);
  const s = width / w;
  return (
    <div ref={box} className="w-full" style={{ maxWidth: max }}>
      <div style={{ width, height: h * s, overflow: 'hidden', borderRadius: 18 }}>
        <div style={{ width: w, height: h, transform: `scale(${s})`, transformOrigin: 'top left' }}>{children}</div>
      </div>
    </div>
  );
}

export function Studio({ w, sample, startType }: { w: Wrapped; sample: boolean; startType?: CardType }) {
  const cards = useMemo(() => availableCards(w), [w]);
  const [type, setType] = useState<CardType>(startType && cards.some((c) => c.k === startType) ? startType : cards[0].k);
  const [format, setFormat] = useState<Format>('story');
  const [palK, setPalK] = useState<string>(DEFAULT_PALETTE[type]);
  const [opts, setOpts] = useState<CardOpts>({ nickname: !!w.nickname, numbers: true, siteNames: false, award: 0, roast: 0 });
  const [msg, setMsg] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const F = FORMATS.find((f) => f.k === format)!;
  const pal = PALETTES.find((x) => x.k === palK) ?? PALETTES[0];
  const lines = cardLines(w, opts.siteNames);
  const framed = (() => { try { return window.top !== window; } catch { return true; } })();

  const pick = (t: CardType) => { setType(t); setPalK(DEFAULT_PALETTE[t]); setMsg(''); };
  async function download() {
    if (!ref.current) return;
    setMsg('Making your image…');
    try {
      const url = await toPng(ref.current, { pixelRatio: 1, width: F.w, height: F.h, cacheBust: true });
      const a = document.createElement('a');
      a.href = url; a.download = `webwrapped-${type}-${format}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setMsg(framed ? 'If nothing downloaded, this preview window blocks downloads. It works on the published site.' : 'Saved to your downloads.');
    } catch { setMsg('Could not make the image in this browser. Try Chrome or Safari.'); }
  }
  async function copyCaption() {
    const persona = w.personality.status === 'ready' ? w.personality.mix.map((m) => `${m.pct}% ${m.archetype.name.replace(/^The /, '')}`).join(', ') : null;
    const text = `My internet has a plot.${persona ? ` Apparently I'm ${persona}.` : ''} #WebWrapped`;
    try { await navigator.clipboard.writeText(text); setMsg('Caption copied.'); } catch { setMsg(text); }
  }
  const chip = (on: boolean) => `rounded-full px-4 py-2 text-sm font-bold ${on ? 'bg-lime text-ink' : 'bg-white/10 text-white hover:bg-white/20'}`;
  const Label = ({ children }: { children: React.ReactNode }) => <p className="mb-2 text-xs font-bold uppercase tracking-wide text-white/50">{children}</p>;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_420px]">
      <div className="space-y-6">
        {sample && <p className="rounded-2xl bg-white/10 px-4 py-3 text-sm">These cards use the made-up sample data. Import your own history to make yours.</p>}
        <div><Label>Card</Label><div className="flex flex-wrap gap-2">{cards.map((c) => <button key={c.k} onClick={() => pick(c.k)} className={chip(type === c.k)} aria-pressed={type === c.k}>{c.label}</button>)}</div></div>
        <div><Label>Size</Label><div className="flex flex-wrap gap-2">{FORMATS.map((f) => <button key={f.k} onClick={() => setFormat(f.k)} className={chip(format === f.k)} aria-pressed={format === f.k}>{f.label}</button>)}</div></div>
        <div><Label>Colours</Label><div className="flex flex-wrap gap-2">{PALETTES.map((x) => <button key={x.k} onClick={() => setPalK(x.k)} aria-label={`${x.k} colours`} aria-pressed={palK === x.k} className={`h-10 w-10 rounded-full border-4 ${palK === x.k ? 'border-white' : 'border-transparent'}`} style={{ background: `linear-gradient(135deg, ${x.bg} 55%, ${x.hi} 55%)` }} />)}</div></div>
        {type === 'award' && w.awards.length > 1 && <div><Label>Which award</Label><select value={opts.award} onChange={(e) => setOpts({ ...opts, award: +e.target.value })} className="w-full rounded-xl bg-white/10 px-3 py-2">{w.awards.map((a, i) => <option key={a.id} value={i} className="text-ink">{a.glyph} {a.name}</option>)}</select></div>}
        {type === 'roast' && lines.length > 1 && <div><Label>Which line</Label><select value={opts.roast} onChange={(e) => setOpts({ ...opts, roast: +e.target.value })} className="w-full rounded-xl bg-white/10 px-3 py-2">{lines.map((l, i) => <option key={l.id} value={i} className="text-ink">{l.text.slice(0, 90)}{l.text.length > 90 ? '…' : ''}</option>)}</select></div>}
        <div className="space-y-2 text-sm">
          {w.nickname && <label className="flex items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={opts.nickname} onChange={(e) => setOpts({ ...opts, nickname: e.target.checked })} />Show my nickname</label>}
          <label className="flex items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={opts.numbers} onChange={(e) => setOpts({ ...opts, numbers: e.target.checked })} />Show numbers</label>
          {(type === 'favourite' || type === 'roast') && <label className="flex items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={opts.siteNames} onChange={(e) => setOpts({ ...opts, siteNames: e.target.checked, roast: 0 })} />Show site names <span className="text-pink">(off is safer to post)</span></label>}
        </div>
        <div className="flex flex-wrap gap-3">
          <button onClick={download} className="rounded-full bg-lime px-7 py-3 font-bold text-ink">Download PNG</button>
          <button onClick={copyCaption} className="rounded-full bg-white/10 px-6 py-3 font-bold">Copy a caption</button>
        </div>
        {msg && <p className="text-sm text-white/80" role="status">{msg}</p>}
        <p className="max-w-md text-xs text-white/50">The image is made on this device. Site names never appear unless you switch them on.</p>
      </div>
      <div className="lg:sticky lg:top-6 lg:self-start">
        <Preview w={F.w} h={F.h}><Card ref={ref} w={w} type={type} format={format} pal={pal} opts={opts} /></Preview>
      </div>
    </div>
  );
}
