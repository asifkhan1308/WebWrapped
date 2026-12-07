import { useEffect, useMemo, useState } from 'react';
import { label } from '@core/categories/catalogue';
import { AWARD_DEFS } from '@core/analytics/awards';
import { MODE_NAMES } from '@core/analytics/roast';
import { DEFAULT_SETTINGS, type Settings } from '@core/analytics/types';
import { CategoryBars, DailyChart, HBars, HourChart, NewVsReturning, TopSitesBars, WeekdayChart } from '@core/features/Charts';
import { monthsIn, wrap, type Range } from './engine';
import type { Rec } from './import/parse';
import { sampleRecords } from './import/sample';
import { Studio } from './share/Cards';
import { loadSaved, save, saveSettings, wipe } from './store';
import { Story } from './story/Story';
import { KindChip } from './ui/bits';
import { Import, type ImportDone } from './ui/Import';
import { Landing } from './ui/Landing';

type View = 'landing' | 'import' | 'story' | 'cards' | 'numbers';
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SAMPLE = sampleRecords();
const SAMPLE_W = wrap(SAMPLE, 'all', DEFAULT_SETTINGS);

export function App() {
  const [view, setView] = useState<View>('landing');
  const [records, setRecords] = useState<Rec[] | null>(null);
  const [isSample, setIsSample] = useState(false);
  const [kind, setKind] = useState('');
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [range, setRange] = useState<Range>('all');
  const [remember, setRemember] = useState(false);
  const [saved, setSaved] = useState<Awaited<ReturnType<typeof loadSaved>>>(null);

  useEffect(() => { loadSaved().then(setSaved); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  const w = useMemo(() => (records ? wrap(records, range, settings) : null), [records, range, settings]);
  const months = useMemo(() => (records ? monthsIn(records) : []), [records]);

  const update = (patch: Partial<Settings>) => setSettings((s) => { const n = { ...s, ...patch }; if (remember && !isSample) saveSettings(n); return n; });
  const playSample = () => { setRecords(SAMPLE); setIsSample(true); setKind('Sample data'); setSettings({ ...DEFAULT_SETTINGS, nickname: '' }); setRange('all'); setView('story'); };
  const done = async (d: ImportDone) => {
    setRecords(d.records); setIsSample(false); setKind(d.kind); setSettings(d.settings); setRange('all'); setRemember(d.remember);
    if (d.remember) await save(d.records, d.settings, d.kind); else await wipe();
    setView('story');
  };
  const resume = () => { if (!saved) return; setRecords(saved.records); setIsSample(false); setKind(saved.kind); setSettings(saved.settings); setRemember(true); setRange('all'); setView('story'); };
  const forget = async () => { await wipe(); setSaved(null); setRecords(null); setRemember(false); setView('landing'); };

  if (view === 'import') return <Import settings={isSample ? DEFAULT_SETTINGS : settings} onDone={done} onSample={playSample} onBack={() => setView('landing')} />;
  if (view === 'landing' || !records || !w) {
    return <Landing sample={SAMPLE_W} hasSaved={!!saved} onStart={() => setView('import')} onSample={playSample} onResume={resume} onForget={forget} />;
  }

  const chip = (on: boolean) => `rounded-full px-4 py-2 text-sm font-bold ${on ? 'bg-lime text-ink' : 'bg-white/10 hover:bg-white/20'}`;
  const Shell = ({ children, title }: { children: React.ReactNode; title: string }) => (
    <main className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-ink/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3 sm:px-8">
          <button onClick={() => setView('landing')} className="mr-2 rounded-full bg-purple px-4 py-1.5 font-display text-sm font-black" style={{ fontStretch: '125%' }}>WebWrapped</button>
          <button onClick={() => setView('story')} className={chip(false)}>▶ Play</button>
          <button onClick={() => setView('cards')} className={chip(view === 'cards')}>Share cards</button>
          <button onClick={() => setView('numbers')} className={chip(view === 'numbers')}>The numbers</button>
          <button onClick={() => { setView('landing'); setTimeout(() => document.getElementById('support')?.scrollIntoView({ behavior: 'smooth' }), 80); }} className="rounded-full bg-pink/20 px-4 py-2 text-sm font-bold text-pink hover:bg-pink/30">Support ♥</button>
          <span className="ml-auto text-xs text-white/50">{isSample ? 'Sample data, made up' : `${kind}${remember ? ' · kept in this browser' : ' · forgotten when you close this tab'}`}</span>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
        <h1 className="display text-[clamp(40px,6vw,76px)]">{title}</h1>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button onClick={() => setRange('all')} className={chip(range === 'all')}>Everything in the file</button>
          <button onClick={() => setRange('30')} className={chip(range === '30')}>Last 30 days</button>
          <button onClick={() => setRange('90')} className={chip(range === '90')}>Last 90 days</button>
          {months.slice(0, 6).map((m) => {
            const on = typeof range === 'object' && range.year === m.year && range.month === m.month;
            return <button key={`${m.year}-${m.month}`} onClick={() => setRange({ kind: 'month', year: m.year, month: m.month })} className={chip(on)}>{MON[m.month].slice(0, 3)} {m.year}</button>;
          })}
        </div>
        <p className="mt-2 text-sm text-white/50">Showing {w.periodLabel}: {w.visits.toLocaleString('en-GB')} visits.</p>
        <div className="mt-8">{children}</div>
      </div>
    </main>
  );

  if (view === 'story') return (
    <>
      <Shell title="Your Wrapped"><p className="text-white/70">Closed the story? Press Play to watch again.</p></Shell>
      <Story key={`${range}-${JSON.stringify(settings)}`} w={w} sample={isSample} onClose={() => setView('numbers')} onRoast={(r) => update({ roast: r })} onCards={() => setView('cards')} onNumbers={() => setView('numbers')} />
    </>
  );
  if (view === 'cards') return <Shell title="Share cards"><Studio key={w.periodLabel} w={w} sample={isSample} /></Shell>;

  const box = 'rounded-[28px] bg-white/5 p-6';
  return (
    <Shell title="The numbers">
      <p className="max-w-2xl text-white/70">The plain version, for people who like charts. Counts are page visits from your file, not time spent.</p>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className={box}><h2 className="display-n mb-4 text-xl">Visits per day</h2><DailyChart w={w} /></section>
        <section className={box}><h2 className="display-n mb-4 text-xl">By weekday</h2><WeekdayChart w={w} /></section>
        <section className={box}><h2 className="display-n mb-4 text-xl">By hour of day</h2><HourChart w={w} /></section>
        <section className={box}><h2 className="display-n mb-4 text-xl">New versus returning</h2><NewVsReturning w={w} /></section>
        <section className={box}><h2 className="display-n mb-4 text-xl">Categories</h2><CategoryBars w={w} /></section>
        <section className={box}><h2 className="display-n mb-4 text-xl">Top 10 sites</h2><TopSitesBars w={w} /></section>
        {w.personality.status === 'ready' && <section className={box}><h2 className="display-n mb-4 text-xl">All 15 personalities, by match</h2><HBars ariaLabel="Personality scores" rows={w.personality.scores.map((s) => ({ name: s.archetype.name.replace(/^The /, ''), value: s.score, colour: '#c8ff1f', note: String(Math.round(s.score * 100)) }))} /></section>}
        <section className={box}>
          <h2 className="display-n mb-4 text-xl">Everything we noticed</h2>
          {w.insights.length ? <ul className="space-y-3">{w.insights.map((i) => <li key={i.id}><p className="text-xs font-bold uppercase text-white/50">{MODE_NAMES[i.mode]} <KindChip kind={i.kind} /></p><p>{i.text}</p></li>)}</ul> : <p className="text-white/60">Not enough data for honest observations yet.</p>}
        </section>
        <section className={`${box} lg:col-span-2`}>
          <h2 className="display-n mb-4 text-xl">Awards and their rules</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[...AWARD_DEFS.map((d) => ({ id: d.id, name: d.name, glyph: d.glyph, rule: d.rule })), { id: 'main', name: 'The Main Character Energy Award', glyph: '⭐', rule: 'Your top personality match scores 75 or more out of 100.' }].map((a) => {
              const got = w.awards.some((x) => x.id === a.id);
              return <li key={a.id} className={`rounded-2xl p-4 ${got ? 'bg-lime text-ink' : 'bg-white/5 text-white/60'}`}><p className="font-bold"><span aria-hidden>{a.glyph}</span> {a.name}{got ? ' · earned' : ''}</p><p className="mt-1 text-sm">{a.rule}</p></li>;
            })}
          </ul>
        </section>
        <section className={`${box} lg:col-span-2`}>
          <h2 className="display-n mb-4 text-xl">Settings</h2>
          <div className="grid gap-5 md:grid-cols-3">
            <label className="text-sm font-bold">Nickname<input value={settings.nickname} maxLength={24} onChange={(e) => update({ nickname: e.target.value })} className="mt-2 block w-full rounded-xl bg-white/10 px-3 py-2 text-base font-normal" /></label>
            <div className="text-sm font-bold">Roast level<div className="mt-2 flex flex-wrap gap-2">{(['gentle', 'sarcastic', 'savage'] as const).map((r) => <button key={r} onClick={() => update({ roast: r })} className={chip(settings.roast === r)}>{r[0].toUpperCase() + r.slice(1)}</button>)}</div></div>
            <div className="text-sm font-bold">Left out<p className="mt-2 font-normal text-white/70">{settings.excluded.length ? settings.excluded.join(', ') : 'Nothing besides health sites.'}</p></div>
          </div>
          <p className="mt-4 text-sm text-white/60">Top interest right now: {w.categories[0] ? label(w.categories[0].category) : '—'}.</p>
          {!isSample && <button onClick={forget} className="mt-6 rounded-full bg-pink/20 px-5 py-2.5 font-bold text-pink">Delete my data and start over</button>}
        </section>
      </div>
    </Shell>
  );
}
