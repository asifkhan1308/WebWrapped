import { toPng } from 'html-to-image';
import { forwardRef, useMemo, useRef, useState } from 'react';
import { CATEGORY_COLOURS, label } from '../categories/catalogue';
import type { Wrapped } from '../analytics/types';
import { fmtNum } from '../ui/format';

export type Format = 'story' | 'square' | 'portrait';
export type CardType = 'recap' | 'personality' | 'award' | 'curiosity' | 'sites' | 'twist' | 'evolution';
export const FORMATS: { k: Format; label: string; size: [number, number] }[] = [
  { k: 'story', label: 'Story 9:16', size: [1080, 1920] },
  { k: 'square', label: 'Square 1:1', size: [1080, 1080] },
  { k: 'portrait', label: 'Post 4:5', size: [1080, 1350] },
];
const col = (c: string) => CATEGORY_COLOURS[c as keyof typeof CATEGORY_COLOURS] ?? '#888';
const pc = (x: number) => `${Math.round(x * 100)}%`;

export interface CardOpts { showNickname: boolean; showNumbers: boolean; showSiteNames: boolean; awardId?: string }

export function availableCards(w: Wrapped): { k: CardType; label: string; why?: string }[] {
  const all: { k: CardType; label: string; ok: boolean; why: string }[] = [
    { k: 'recap', label: 'Recap', ok: w.visits > 0, why: 'No data yet' },
    { k: 'personality', label: 'Personality', ok: w.personality.status === 'ready', why: 'Needs 7 active days and 300 visits' },
    { k: 'award', label: 'Award', ok: w.awards.length > 0, why: 'No award earned yet' },
    { k: 'curiosity', label: 'Curiosity', ok: w.curiosity !== null, why: 'Needs 14 days of data' },
    { k: 'sites', label: 'Favourites', ok: w.top10.length > 0, why: 'No data yet' },
    { k: 'twist', label: 'Plot twist', ok: !!w.unexpected || !!w.biggestRiser, why: 'No clear shift in this period' },
    { k: 'evolution', label: 'Evolution', ok: w.evolution.length >= 2, why: 'Needs two months or two weeks of data' },
  ];
  return all.filter((a) => a.ok).map(({ k, label: l }) => ({ k, label: l }));
}

/** Safe by design: numbers, categories and your type. Site names appear only on the Favourites card and only if switched on. */
export const Card = forwardRef<HTMLDivElement, { w: Wrapped; type: CardType; format: Format; opts: CardOpts }>(({ w, type, format, opts }, ref) => {
  const [W, H] = FORMATS.find((f) => f.k === format)!.size;
  const tall = format === 'story';
  const p = w.personality;
  const cats = w.categories.slice(0, 5);
  const award = w.awards.find((a) => a.id === opts.awardId) ?? w.awards[0];
  const bg: Record<CardType, [string, string]> = {
    recap: ['#0E0E12', '#D7FF3D'], personality: ['#2B3BFF', '#D7FF3D'], award: ['#0E0E12', '#fff'],
    curiosity: ['#FF8AD8', '#0E0E12'], sites: ['#FF4F3A', '#fff'], twist: ['#D7FF3D', '#0E0E12'], evolution: ['#7FD6FF', '#0E0E12'],
  };
  const [B, F] = bg[type];
  const who = opts.showNickname && w.nickname ? `${w.nickname}'s internet` : 'My internet';
  const big = (s: string) => <div style={{ fontSize: tall ? 140 : 112, fontWeight: 900, lineHeight: 0.95, marginTop: 24 }}>{s}</div>;
  const stat = (n: string, l: string) => <div><b style={{ fontSize: 84 }}>{n}</b><br />{l}</div>;

  let head = '', body: React.ReactNode = null, foot: React.ReactNode = null;
  if (type === 'recap') {
    head = `${who}, ${w.periodLabel}`;
    body = big(cats[0] ? label(cats[0].category) : `${fmtNum(w.visits)} visits`);
    foot = (<>
      {opts.showNumbers && <div style={{ display: 'flex', gap: 48, fontSize: 40 }}>{stat(fmtNum(w.visits), 'visits')}{stat(fmtNum(w.uniqueSites), 'sites')}{w.curiosity !== null && stat(String(w.curiosity), 'curiosity')}</div>}
      <Bar cats={cats} />
    </>);
  } else if (type === 'personality') {
    head = `${who} is a…`;
    body = <>{big(p.mix.length > 1 ? p.mix.map((m) => `${m.pct}% ${m.archetype.name.replace(/^The /, '')}`).join('\n') : p.mix[0].archetype.name)}<div style={{ fontSize: 44, marginTop: 32, opacity: 0.9 }}>{p.mix[0].archetype.tagline}</div></>;
    foot = <div style={{ fontSize: 30, opacity: 0.8 }}>A bit of fun from my habits — not psychology.</div>;
  } else if (type === 'award') {
    head = 'I just won…';
    body = <><div style={{ fontSize: 220, marginTop: 20 }}>{award.glyph}</div>{big(award.name)}</>;
    foot = <div style={{ fontSize: 40, opacity: 0.9 }}>{award.description}</div>;
  } else if (type === 'curiosity') {
    head = `${who} — curiosity score`;
    body = <>{big(String(w.curiosity))}<div style={{ fontSize: 54, marginTop: 20, fontWeight: 700 }}>{w.curiosityLabel}</div></>;
    foot = opts.showNumbers ? <div style={{ display: 'flex', gap: 48, fontSize: 40 }}>{stat(String(w.newSites), 'new sites')}{stat(String(w.rabbitHoles), 'rabbit holes')}</div> : null;
  } else if (type === 'sites') {
    head = opts.showSiteNames ? `${who}: top sites` : `${who}: where the time went`;
    body = opts.showSiteNames ? (
      <ol style={{ listStyle: 'none', padding: 0, margin: '30px 0 0', fontSize: 56, fontWeight: 800, lineHeight: 1.35 }}>
        {w.top10.slice(0, tall ? 7 : 5).map((s, i) => <li key={s.domain}>{i + 1}. {s.domain}</li>)}
      </ol>
    ) : (
      <ol style={{ listStyle: 'none', padding: 0, margin: '30px 0 0', fontSize: 56, fontWeight: 800, lineHeight: 1.35 }}>
        {w.categories.slice(0, tall ? 7 : 5).map((c, i) => <li key={c.category}>{i + 1}. {label(c.category)} <span style={{ opacity: 0.7 }}>{pc(c.share)}</span></li>)}
      </ol>
    );
    foot = <div style={{ fontSize: 30, opacity: 0.8 }}>{opts.showSiteNames ? 'Site names shown by choice.' : 'Site names hidden.'}</div>;
  } else if (type === 'twist') {
    head = `${who} — plot twist`;
    body = w.unexpected ? <>{big(label(w.unexpected.category))}<div style={{ fontSize: 50, marginTop: 24 }}>{pc(w.unexpected.normal)} → {pc(w.unexpected.recent)} of my visits lately</div></> : <>{big(label(w.biggestRiser!.category))}<div style={{ fontSize: 50, marginTop: 24 }}>{pc(w.biggestRiser!.from)} → {pc(w.biggestRiser!.to)} over this period</div></>;
  } else {
    const cs = [...new Set(w.evolution.flatMap((e) => Object.keys(e.shares)))];
    head = `${who}, evolving`;
    body = (
      <div style={{ display: 'flex', gap: 14, height: tall ? 760 : 430, alignItems: 'flex-end', marginTop: 40 }}>
        {w.evolution.map((e) => (
          <div key={e.label} style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column-reverse', borderRadius: 14, overflow: 'hidden' }}>{cs.map((c) => <div key={c} style={{ height: `${(e.shares[c] ?? 0) * 100}%`, background: col(c) }} />)}</div>
            <div style={{ textAlign: 'center', fontSize: 28, marginTop: 8 }}>{e.label}</div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div ref={ref} style={{ width: W, height: H, background: B, color: F, padding: 80, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', fontFamily: 'Archivo, Arial Black, system-ui, sans-serif', whiteSpace: 'pre-line' }}>
      <div style={{ fontSize: 36, fontWeight: 900, background: F, color: B, padding: '10px 28px', borderRadius: 999, alignSelf: 'flex-start' }}>WebWrapped</div>
      <div><div style={{ fontSize: 44, opacity: 0.85 }}>{head}</div>{body}</div>
      <div>{foot}<div style={{ marginTop: 24, fontSize: 28, opacity: 0.7 }}>Your internet has a plot.</div></div>
    </div>
  );
});
Card.displayName = 'Card';
const Bar = ({ cats }: { cats: Wrapped['categories'] }) => (
  <div style={{ marginTop: 28 }}>
    <div style={{ display: 'flex', height: 48, borderRadius: 24, overflow: 'hidden' }}>{cats.map((c) => <div key={c.category} style={{ flex: c.share, background: col(c.category) }} />)}</div>
    <div style={{ marginTop: 16, fontSize: 32, opacity: 0.9 }}>{cats.slice(0, 4).map((c) => `${label(c.category)} ${pc(c.share)}`).join(' · ')}</div>
  </div>
);

/** Preview + export. The preview is the real card scaled down, so what you see is what you save. */
export function ShareStudio({ w, defaultSiteNames = false, initialType }: { w: Wrapped; defaultSiteNames?: boolean; initialType?: CardType }) {
  const cards = useMemo(() => availableCards(w), [w]);
  const [type, setType] = useState<CardType>(initialType && cards.some((c) => c.k === initialType) ? initialType : cards[0]?.k ?? 'recap');
  const [format, setFormat] = useState<Format>('story');
  const [opts, setOpts] = useState<CardOpts>({ showNickname: !!w.nickname, showNumbers: true, showSiteNames: defaultSiteNames, awardId: w.awards[0]?.id });
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [W, H] = FORMATS.find((f) => f.k === format)!.size;
  const scale = 0.3;

  if (!cards.length) return <p className="text-white/60">Not enough data for a card yet.</p>;
  const cur = cards.some((c) => c.k === type) ? type : cards[0].k;

  async function save() {
    if (!ref.current) return;
    setBusy(true);
    try {
      const url = await toPng(ref.current, { pixelRatio: 1, cacheBust: true, width: W, height: H, style: { transform: 'none' } });
      const a = document.createElement('a');
      a.href = url;
      a.download = `webwrapped-${cur}-${format}.png`;
      a.click();
    } finally { setBusy(false); }
  }
  const chip = (on: boolean) => `rounded-full px-4 py-2 text-sm font-bold ${on ? 'bg-lime text-ink' : 'bg-white/10 text-white'}`;
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_auto]">
      <div className="space-y-5">
        <div><p className="mb-2 text-xs font-bold uppercase tracking-wide text-white/50">Card</p><div className="flex flex-wrap gap-2">{cards.map((c) => <button key={c.k} onClick={() => setType(c.k)} className={chip(cur === c.k)}>{c.label}</button>)}</div></div>
        <div><p className="mb-2 text-xs font-bold uppercase tracking-wide text-white/50">Format</p><div className="flex flex-wrap gap-2">{FORMATS.map((f) => <button key={f.k} onClick={() => setFormat(f.k)} className={chip(format === f.k)}>{f.label}</button>)}</div></div>
        {cur === 'award' && <div><p className="mb-2 text-xs font-bold uppercase tracking-wide text-white/50">Which award</p><div className="flex flex-wrap gap-2">{w.awards.map((a) => <button key={a.id} onClick={() => setOpts({ ...opts, awardId: a.id })} className={chip((opts.awardId ?? w.awards[0].id) === a.id)}>{a.glyph} {a.name.replace(/^The /, '').replace(/ Award$/, '')}</button>)}</div></div>}
        <div className="space-y-2 text-sm text-white/80">
          {w.nickname && <label className="flex items-center gap-2"><input type="checkbox" checked={opts.showNickname} onChange={(e) => setOpts({ ...opts, showNickname: e.target.checked })} />Show my nickname ({w.nickname})</label>}
          <label className="flex items-center gap-2"><input type="checkbox" checked={opts.showNumbers} onChange={(e) => setOpts({ ...opts, showNumbers: e.target.checked })} />Show visit and site counts</label>
          {cur === 'sites' && <label className="flex items-center gap-2"><input type="checkbox" checked={opts.showSiteNames} onChange={(e) => setOpts({ ...opts, showSiteNames: e.target.checked })} />Show site names <span className="text-coral">(off = safer to post)</span></label>}
        </div>
        <button onClick={save} disabled={busy} className="rounded-full bg-coral px-8 py-3 font-black text-white disabled:opacity-60">{busy ? 'Making…' : 'Save as PNG'}</button>
        <p className="max-w-sm text-xs text-white/50">Cards never include site names unless you switch that on for the Favourites card. Nothing is uploaded — the image is made on this computer.</p>
      </div>
      <div style={{ width: W * scale, height: H * scale }} className="overflow-hidden rounded-2xl border border-white/10">
        <div style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: 'top left' }}><Card ref={ref} w={w} type={cur} format={format} opts={opts} /></div>
      </div>
    </div>
  );
}
