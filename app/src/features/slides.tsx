import { motion } from 'motion/react';
import { CATEGORY_COLOURS, label } from '../categories/catalogue';
import type { Wrapped } from '../analytics/types';
import { MODE_NAMES } from '../analytics/roast';
import { fmtNum } from '../ui/format';
import { Big, Figure, KindChip, Rise, Small } from './bits';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'AM' : 'PM'}`;
const dateLabel = (ts: number) => new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const pc = (x: number) => `${Math.round(x * 100)}%`;
const col = (c: string) => CATEGORY_COLOURS[c as keyof typeof CATEGORY_COLOURS] ?? '#888';

export interface SlideDef { key: string; bg: string; fg: string; render: (w: Wrapped) => React.ReactNode }

/** Twelve slides at most. Slides without enough data are skipped rather than padded with guesses. */
export function buildSlides(w: Wrapped): SlideDef[] {
  const S: SlideDef[] = [];
  const top = w.categories[0];
  const p = w.personality;
  const ready = p.status === 'ready';

  S.push({ key: 'intro', bg: '#2B3BFF', fg: '#fff', render: () => (
    <>
      <Rise><Small>{w.nickname ? `${w.nickname}, here is your internet` : 'Here is your internet'} · {w.periodLabel}</Small></Rise>
      <Rise i={1}><Big>Your internet has a plot.</Big></Rise>
      <Rise i={2}><Small>{dateLabel(w.start)} → {dateLabel(w.end)} · {w.daysCovered} days covered, {w.activeDays} of them active</Small></Rise>
    </>) });

  S.push({ key: 'numbers', bg: '#0E0E12', fg: '#fff', render: () => (
    <>
      <Rise><Small>{fmtNum(w.visits)} pages later…</Small></Rise>
      <Rise i={1}><Figure value={w.visits} label="recorded visits" /></Rise>
      <Rise i={2}><Figure value={w.uniqueSites} label="different sites" /></Rise>
      {w.activeMinutes !== null && <Rise i={3}><Figure value={Math.round(w.activeMinutes / 60)} label="hours actively browsing (estimate)" /></Rise>}
      <Rise i={4}><p className="text-sm opacity-60">Visits are page loads Chrome recorded. {w.activeMinutes !== null ? 'Hours are an estimate from the minutes you were active in Chrome.' : 'Time tracking is off, so no hours are shown.'}</p></Rise>
    </>) });

  if (top) {
    const shown = w.categories.slice(0, 5);
    S.push({ key: 'genre', bg: '#D7FF3D', fg: '#0E0E12', render: () => (
      <>
        <Rise><Small>Your internet genre</Small></Rise>
        <Rise i={1}><Big>{label(top.category)}</Big></Rise>
        <Rise i={2}><Small>{pc(top.share)} of your categorised visits.</Small></Rise>
        <div className="mt-2 flex h-14 w-full overflow-hidden rounded-2xl">
          {shown.map((c) => <motion.div key={c.category} initial={{ flexGrow: 0 }} animate={{ flexGrow: c.share }} transition={{ duration: 0.8 }} style={{ background: col(c.category), flexBasis: 0 }} />)}
        </div>
        <ul className="grid grid-cols-1 gap-1 text-lg font-semibold sm:grid-cols-2">
          {shown.map((c) => <li key={c.category} className="flex items-center gap-2"><span className="inline-block h-3 w-3 rounded-full" style={{ background: col(c.category) }} />{label(c.category)} <span className="opacity-60">{pc(c.share)}</span></li>)}
        </ul>
        {w.otherShare > 0.01 && <p className="text-sm opacity-60">Plus {pc(w.otherShare)} of visits to sites we could not categorise.</p>}
      </>) });
  }

  if (w.topSites.length) S.push({ key: 'sites', bg: '#FF4F3A', fg: '#fff', render: () => (
    <>
      <Rise><Small>Your favourites</Small></Rise>
      <ol className="space-y-3">
        {w.topSites.map((s, i) => (
          <Rise i={i + 1} key={s.domain}>
            <li className="flex items-center gap-4">
              <span className="font-display text-5xl font-black opacity-70">{i + 1}</span>
              <span className="grid h-12 w-12 place-items-center rounded-xl border-2 border-[#0E0E12] font-display text-xl font-black text-[#0E0E12]" style={{ background: col(s.category) }}>{s.domain[0].toUpperCase()}</span>
              <span className="min-w-0 flex-1"><span className="block truncate text-xl font-bold sm:text-2xl">{s.domain}</span><span className="text-sm opacity-80">{fmtNum(s.visits)} visits</span></span>
            </li>
          </Rise>
        ))}
      </ol>
      <p className="text-xs opacity-70">Site names show only here, on your screen. Share cards hide them unless you switch that on.</p>
    </>) });

  if (w.peakHour !== null && w.peakWeekday !== null) {
    const max = Math.max(...w.hours.flat(), 1);
    S.push({ key: 'time', bg: '#7FD6FF', fg: '#0E0E12', render: () => (
      <>
        <Rise><Small>Your time machine</Small></Rise>
        <Rise i={1}><Big>{hourLabel(w.peakHour!)}</Big></Rise>
        <Rise i={2}><Small>Your busiest hour, most often on a {DAYS[w.peakWeekday!]}. (By visits, not time.)</Small></Rise>
        <div className="mt-2 grid gap-[3px]" style={{ gridTemplateColumns: 'repeat(24, 1fr)' }} aria-label="Visits by weekday and hour">
          {w.hours.flatMap((row, d) => row.map((n, h) => <div key={`${d}-${h}`} className="aspect-square rounded-[3px]" style={{ background: '#0E0E12', opacity: 0.08 + 0.92 * (n / max) }} title={`${DAYS[d]} ${hourLabel(h)}: ${n}`} />))}
        </div>
      </>) });
  }

  if (w.curiosity !== null) S.push({ key: 'curiosity', bg: '#FF8AD8', fg: '#0E0E12', render: () => (
    <>
      <Rise><Small>Rabbit holes & curiosity</Small></Rise>
      <Rise i={1}><Figure value={w.curiosity!} label={`out of 100 · ${w.curiosityLabel}`} /></Rise>
      <Rise i={2}><Small>{w.newSites} new sites found ({w.discoveryRate.toFixed(1)} a week). {w.rabbitHoles} rabbit {w.rabbitHoles === 1 ? 'hole' : 'holes'}.</Small></Rise>
      <Rise i={3}><Small>{w.longestRabbitHole ? `Deepest dive: ${w.longestRabbitHole.hops} pages of ${label(w.longestRabbitHole.category)} over ${w.longestRabbitHole.minutes} minutes.` : 'No full rabbit holes this time — you surfaced before 15 minutes.'}</Small></Rise>
      <p className="text-xs opacity-60">For fun. The formula is under “How scores work” in Settings.</p>
    </>) });

  S.push({ key: 'personality', bg: '#0E0E12', fg: '#D7FF3D', render: () => ready ? (
    <>
      <Rise><Small>Your digital personality</Small></Rise>
      <Rise i={1}><Big>{p.mix.length > 1 ? p.mix.map((m) => `${m.pct}% ${m.archetype.name.replace(/^The /, '')}`).join(' · ') : p.mix[0].archetype.name}</Big></Rise>
      <Rise i={2}><Small>{p.mix[0].archetype.tagline}</Small></Rise>
      <Rise i={3}><div><p className="text-sm font-bold uppercase tracking-wide opacity-70">Why you got this</p><ul className="mt-1 list-disc pl-5 opacity-90">{p.why.map((l) => <li key={l}>{l}</li>)}</ul></div></Rise>
      <p className="text-xs opacity-60">A bit of fun from your habits — not psychology.</p>
    </>) : (
    <>
      <Rise><Small>Your digital personality</Small></Rise>
      <Rise i={1}><Big>Still forming…</Big></Rise>
      <Rise i={2}><Small>We need at least 7 active days and 300 visits to say anything honest.</Small></Rise>
      <div className="h-3 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-[#D7FF3D]" style={{ width: `${p.progress * 100}%` }} /></div>
    </>) });

  const I = w.interests;
  if (I.recurring.length || I.ambitions.length || w.age) S.push({ key: 'interests', bg: '#2B3BFF', fg: '#fff', render: () => (
    <>
      <Rise><Small>Interests & ambitions</Small></Rise>
      {!!I.recurring.length && <Rise i={1}><Big>Always: {I.recurring.slice(0, 2).map(label).join(' + ')}</Big></Rise>}
      <Rise i={2}><ul className="space-y-1 text-lg">
        {!!I.emerging.length && <li><b>Rising:</b> {I.emerging.map(label).join(', ')}</li>}
        {!!I.fresh.length && <li><b>New this time:</b> {I.fresh.map(label).join(', ')}</li>}
        {!!I.forgotten.length && <li><b>Faded:</b> {I.forgotten.map(label).join(', ')}</li>}
      </ul></Rise>
      {I.ambitions.map((a, k) => <Rise i={3 + k} key={a.id}><p className="text-lg">{a.text} <KindChip kind="interpretation" /></p></Rise>)}
      {w.age && <Rise i={6}><Small>{w.age.generation} · Your internet era: {w.age.era} {w.age.line}</Small></Rise>}
    </>) });

  if (w.insights.length) S.push({ key: 'insights', bg: '#D7FF3D', fg: '#0E0E12', render: () => (
    <>
      <Rise><Small>What we noticed · {w.roast} mode</Small></Rise>
      <ul className="space-y-4">
        {w.insights.slice(0, 4).map((ins, k) => (
          <Rise i={k + 1} key={ins.id}>
            <li><div className="mb-1 flex flex-wrap items-center gap-2 text-xs font-bold uppercase opacity-70">{MODE_NAMES[ins.mode]} <KindChip kind={ins.kind} /></div><p className="text-xl font-bold sm:text-2xl">{ins.text}</p></li>
          </Rise>
        ))}
      </ul>
    </>) });

  if (w.evolution.length >= 2 && (w.unexpected || w.biggestRiser)) {
    const cats = [...new Set(w.evolution.flatMap((e) => Object.keys(e.shares)))];
    S.push({ key: 'twist', bg: '#FF8AD8', fg: '#0E0E12', render: () => (
      <>
        <Rise><Small>The plot twist</Small></Rise>
        <Rise i={1}><Big>{w.unexpected ? `Lately: ${label(w.unexpected.category)}` : `${label(w.biggestRiser!.category)} rose`}</Big></Rise>
        <Rise i={2}><Small>{w.unexpected ? `Recently ${pc(w.unexpected.recent)} of your visits, against ${pc(w.unexpected.normal)} before.` : `From ${pc(w.biggestRiser!.from)} to ${pc(w.biggestRiser!.to)} of your categorised visits.`}</Small></Rise>
        <div className="flex h-36 items-end gap-2">
          {w.evolution.map((e) => (
            <div key={e.label} className="flex h-full flex-1 flex-col justify-end">
              <div className="flex h-full flex-col-reverse overflow-hidden rounded-lg">{cats.map((c) => <div key={c} style={{ height: `${(e.shares[c] ?? 0) * 100}%`, background: col(c) }} />)}</div>
              <span className="mt-1 text-center text-xs opacity-80">{e.label}</span>
            </div>
          ))}
        </div>
      </>) });
  }

  if (w.awards.length) S.push({ key: 'awards', bg: '#0E0E12', fg: '#fff', render: () => (
    <>
      <Rise><Small>Your awards</Small></Rise>
      <ul className="space-y-3">
        {w.awards.slice(0, 3).map((a, k) => (
          <Rise i={k + 1} key={a.id}>
            <li className="flex items-start gap-4"><span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border-2 border-white/20 text-3xl" style={{ background: a.colour }}>{a.glyph}</span>
              <span><b className="block font-display text-xl sm:text-2xl">{a.name}</b><span className="opacity-80">{a.description}</span></span></li>
          </Rise>
        ))}
      </ul>
      {w.awards.length > 3 && <p className="text-sm opacity-60">+{w.awards.length - 3} more on the Awards page.</p>}
    </>) });

  S.push({ key: 'finale', bg: '#FF4F3A', fg: '#fff', render: () => (
    <>
      <Rise><Small>Final verdict · {w.nickname || 'you'}</Small></Rise>
      <Rise i={1}><Big>{ready ? p.mix[0].archetype.name : `${fmtNum(w.visits)} visits`}</Big></Rise>
      <Rise i={2}><Small>{top ? `${label(top.category)} led.` : ''} {w.curiosityLabel ? `Curiosity: ${w.curiosityLabel}.` : ''}</Small></Rise>
      <Rise i={3}><p className="font-display text-3xl font-black">That’s your internet. That’s your plot.</p></Rise>
    </>) });
  return S;
}
