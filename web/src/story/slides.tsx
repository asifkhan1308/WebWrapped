import { motion, useReducedMotion } from 'motion/react';
import { CATEGORY_COLOURS, label } from '@core/categories/catalogue';
import type { Insight, Wrapped } from '@core/analytics/types';
import { C, DAYS, GENRE_QUIP, hourName, hoursHeadline, pct, signatureHabit } from '../theme';
import { In, KindChip, Line, Shape, useCount } from '../ui/bits';

export interface Slide { key: string; title: string; bg: string; fg: string; render: () => React.ReactNode }
const fmt = (n: number) => n.toLocaleString('en-GB');
/** Font size that keeps the longest word inside its column (needs a size container above it). */
export const fit = (text: string, max: number, minChars = 4) => {
  const longest = Math.max(minChars, ...text.split(/\s+/).map((x) => x.length));
  return `min(${max}px, calc(100cqw / ${(longest * 0.92).toFixed(2)}))`;
};
const catCol = (c: string) => CATEGORY_COLOURS[c as keyof typeof CATEGORY_COLOURS] ?? '#888';

/** Picks the roast line for a slide: the first insight from `ids` not already used elsewhere. */
function picker(w: Wrapped) {
  const used = new Set<string>();
  return (...ids: string[]): Insight | undefined => {
    const hit = ids.map((id) => w.insights.find((i) => i.id === id)).find((i) => i && !used.has(i.id));
    if (hit) used.add(hit.id);
    return hit;
  };
}

function Big({ value, className = '' }: { value: number; className?: string }) {
  const n = useCount(value, 1600, 300);
  return <span className={className}>{fmt(n)}</span>;
}

/** Every slide has one idea, one composition and one entrance. Slides without honest data are left out. */
export function buildStory(w: Wrapped): Slide[] {
  const line = picker(w);
  const S: Slide[] = [];
  const top = w.categories[0];
  const p = w.personality;
  const ready = p.status === 'ready';
  const range = `${new Date(w.start).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${new Date(w.end).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;

  // 1 · Introduction
  S.push({ key: 'intro', title: 'Introduction', bg: C.purple, fg: '#fff', render: () => (
    <div className="relative flex flex-1 flex-col justify-center">
      <Shape kind="rings" color={C.pink} className="spin absolute -z-10 -right-24 -top-16 w-72 opacity-90 sm:w-[28rem]" />
      <Shape kind="dots" color={C.yellow} className="drift absolute -z-10 -bottom-10 left-[55%] w-40 sm:w-56" />
      <In><p className="text-base font-semibold sm:text-xl">{w.nickname ? `${w.nickname}, ` : ''}{range}</p></In>
      <div className="display mt-4" style={{ fontSize: fit('INTERNET', 132) }}>
        {['YOUR', 'INTERNET', 'HAS BEEN', 'BUSY.'].map((word, i) => (
          <In key={word} d={i + 1} from="slam" className="block"><span className={`blk ${i === 3 ? 'bg-lime text-ink' : ''}`}>{word}</span></In>
        ))}
      </div>
      <In d={6}><p className="mt-6 text-xl font-semibold sm:text-2xl">Let&apos;s discuss your decisions.</p></In>
    </div>) });

  // 2 · The numbers
  S.push({ key: 'numbers', title: 'The numbers', bg: C.ink, fg: '#fff', render: () => (
    <div className="relative flex flex-1 flex-col justify-center">
      <Shape kind="stripes" color={C.tang} className="absolute -z-10 -right-14 -top-2 w-32 opacity-80 sm:bottom-0 sm:top-auto sm:w-72" />
      <In><p className="text-lg font-semibold opacity-80 sm:text-2xl">Pages you went looking for</p></In>
      <In d={1} from="scale"><p className="display text-lime" style={{ fontSize: fit(fmt(w.visits) + 'x', 280) }}><Big value={w.visits} /></p></In>
      <In d={3}><p className="mt-4 max-w-[28ch] text-2xl font-bold sm:text-4xl">That&apos;s a lot of clicking. Are we okay?</p></In>
      <In d={4}><p className="mt-6 text-lg sm:text-2xl"><b className="display-n text-3xl text-pink sm:text-5xl">{fmt(w.uniqueSites)}</b> different websites. Your curiosity has commitment issues.</p></In>
      <In d={5}><p className="mt-6 max-w-[52ch] text-sm opacity-60">A visit is one page load recorded in your history. It is not time spent.</p></In>
    </div>) });

  // 3 · Internet genre
  if (top) {
    const rest = w.categories.slice(1, 6);
    const ins = line('genre', 'creative', 'learn', 'learnrelax');
    S.push({ key: 'genre', title: 'Your internet genre', bg: C.lime, fg: C.ink, render: () => (
      <div className="relative flex flex-1 flex-col justify-center">
        {rest.map((c, i) => (
          <In key={c.category} d={4 + i} from="scale" className="absolute hidden sm:block" style={{ right: `${2 + (i % 2) * 16}%`, top: `${50 + i * 9}%` }}>
            <span className="blk rotate-[-4deg] bg-ink text-base font-bold text-lime" style={{ transform: `rotate(${i % 2 ? 5 : -6}deg)` }}>{label(c.category)} {pct(c.share)}</span>
          </In>
        ))}
        <In><p className="text-lg font-bold sm:text-2xl">Your brain&apos;s favourite playground?</p></In>
        <In d={1} from="slam"><p className="display mt-3 max-w-[11ch]" style={{ fontSize: fit(label(top.category) + '.', 128) }}>{label(top.category).toUpperCase()}.</p></In>
        <In d={2}><p className="mt-4 text-xl font-bold sm:text-3xl">{pct(top.share)} of everything we could sort.</p></In>
        <In d={3}><p className="mt-3 max-w-[36ch] text-lg sm:text-2xl">{GENRE_QUIP[top.category] ?? 'Apparently, this is your personality now.'} <KindChip kind="joke" /></p></In>
        <Line ins={ins} d={5} className="mt-8" />
      </div>) });
  }

  // 4 · Favourite websites
  if (w.topSites.length >= 3) {
    const max = w.topSites[0].visits;
    const ins = line('relationship');
    S.push({ key: 'sites', title: 'Your favourites', bg: C.tang, fg: C.ink, render: () => (
      <div className="relative flex flex-1 flex-col justify-center">
        <Shape kind="scribble" color={C.ink} className="absolute -z-10 -left-6 bottom-6 w-[110%] opacity-30" />
        <In><p className="text-lg font-bold sm:text-2xl">Some websites were just a phase. These ones became family.</p></In>
        <ol className="mt-6 space-y-2">
          {w.topSites.map((s, i) => (
            <In key={s.domain} d={w.topSites.length - i} from="left">
              <li className="flex items-center gap-3 sm:gap-5">
                <span className="display-n w-8 text-2xl sm:w-12 sm:text-4xl">{i + 1}</span>
                <span className="display blk min-w-0 truncate bg-ink text-paper" style={{ fontSize: `clamp(22px, ${3 + 4.5 * (s.visits / max)}vw, ${44 + 52 * (s.visits / max)}px)` }}>{s.domain}</span>
                <span className="shrink-0 text-sm font-bold sm:text-base">{fmt(s.visits)}</span>
              </li>
            </In>
          ))}
        </ol>
        <Line ins={ins} d={7} className="mt-8" />
      </div>) });
  }

  // 5 · Browsing hours
  if (w.peakHour !== null && w.peakWeekday !== null) {
    const h = w.peakHour;
    const [l1, l2] = hoursHeadline(h);
    const max = Math.max(...w.hourTotals, 1);
    const ins = line('night', 'peakhour', 'weekend');
    S.push({ key: 'hours', title: 'Your browsing hours', bg: C.blue, fg: '#fff', render: () => (
      <div className="grid flex-1 items-center gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="[container-type:inline-size]">
          <In from="slam"><p className="display" style={{ fontSize: fit(`${l1} ${l2}`, 96) }}>{l1}</p></In>
          <In d={1} from="slam"><p className="display text-yellow" style={{ fontSize: fit(`${l1} ${l2}`, 96) }}>{l2}</p></In>
          <In d={3}><p className="mt-5 text-lg sm:text-2xl">Busiest hour: <b>{hourName(h)}</b>, most often on a <b>{DAYS[w.peakWeekday!]}</b>.</p></In>
          <Line ins={ins} d={4} className="mt-6" />
        </div>
        <In d={2} from="scale" className="mx-auto w-[min(70vw,380px)]">
          <svg viewBox="-120 -120 240 240" role="img" aria-label={`A clock of your visits by hour; busiest at ${hourName(h)}`}>
            <circle r="112" fill="none" stroke="#ffffff33" strokeWidth="2" />
            {w.hourTotals.map((v, i) => {
              const a = (i / 24) * Math.PI * 2 - Math.PI / 2, r0 = 40, r1 = 40 + 66 * (v / max);
              return <line key={i} x1={r0 * Math.cos(a)} y1={r0 * Math.sin(a)} x2={r1 * Math.cos(a)} y2={r1 * Math.sin(a)} stroke={i === h ? C.yellow : '#ffffffaa'} strokeWidth={i === h ? 11 : 7} strokeLinecap="round" />;
            })}
            <circle r="30" fill={C.yellow} style={{ filter: 'drop-shadow(0 0 12px #ffe01a)' }} />
            <text textAnchor="middle" dy="6" fontSize="15" fontWeight="900" fill={C.ink}>{hourName(h)}</text>
            {[0, 6, 12, 18].map((t) => { const a = (t / 24) * Math.PI * 2 - Math.PI / 2; return <text key={t} x={100 * Math.cos(a)} y={100 * Math.sin(a) + 4} textAnchor="middle" fontSize="10" fill="#ffffffaa">{hourName(t)}</text>; })}
          </svg>
        </In>
      </div>) });
  }

  // 6 · Rabbit holes and curiosity
  if (w.longestRabbitHole || w.curiosity !== null) {
    const hole = w.longestRabbitHole;
    const ins = line('tabs', 'explorer', 'backforth', 'busyday');
    S.push({ key: 'holes', title: 'Your rabbit holes', bg: C.pink, fg: C.ink, render: () => (
      <div className="relative flex flex-1 flex-col justify-center">
        <div className="pointer-events-none absolute -z-10 -right-24 top-1/2 w-[22rem] -translate-y-1/2 opacity-30 sm:w-[38rem] sm:opacity-90">
          <Shape kind="rings" color={C.ink} className="spin w-full" />
        </div>
        <In from="slam"><p className="display max-w-[12ch]" style={{ fontSize: fit('YOU WENT IN FOR ONE THING', 88, 9) }}>YOU WENT IN FOR ONE THING.</p></In>
        {hole ? (
          <In d={2}><p className="mt-5 max-w-[30ch] text-xl font-semibold sm:text-3xl">Your deepest dive: <b className="blk bg-ink text-pink">{hole.hops} pages</b> of {label(hole.category)} in {hole.minutes} minutes.</p></In>
        ) : (
          <In d={2}><p className="mt-5 max-w-[30ch] text-xl font-semibold sm:text-3xl">No full rabbit hole this time. You always surfaced within 15 minutes.</p></In>
        )}
        {w.rabbitHoles >= 3 && <In d={3}><p className="mt-3 max-w-[34ch] text-lg sm:text-2xl">{w.rabbitHoles} rabbit holes in total. You&apos;re not falling in anymore. You&apos;re establishing permanent residence. <KindChip kind="joke" /></p></In>}
        {w.curiosity !== null && <In d={4}><p className="mt-6 text-lg sm:text-2xl">Curiosity score <b className="display-n text-4xl sm:text-6xl">{w.curiosity}</b>/100 · {w.curiosityLabel}</p></In>}
        <Line ins={ins} d={5} className="mt-6" />
      </div>) });
  }

  // 7 · Personality reveal
  S.push({ key: 'persona', title: 'Personality reveal', bg: C.ink, fg: '#fff', render: () => ready ? <Persona w={w} /> : (
    <div className="flex flex-1 flex-col justify-center">
      <In><p className="text-xl font-semibold">Your internet alter ego is</p></In>
      <In d={1} from="slam"><p className="display text-lime" style={{ fontSize: fit('FORMING.', 120) }}>STILL FORMING.</p></In>
      <In d={2}><p className="mt-4 max-w-[40ch] text-lg">We need at least 7 active days and 300 visits before we say anything about your personality. We would rather wait than guess.</p></In>
      <div className="mt-6 h-3 max-w-md overflow-hidden rounded-full bg-white/15"><div className="h-full bg-lime" style={{ width: `${p.progress * 100}%` }} /></div>
    </div>) });

  // 8 · Interests and aspirations
  const I = w.interests;
  if (I.recurring.length) {
    const ins = line('creativetech', 'wholesome', 'learn');
    S.push({ key: 'interests', title: 'Interests and ambitions', bg: C.yellow, fg: C.ink, render: () => (
      <div className="flex flex-1 flex-col justify-center">
        <In><p className="text-lg font-bold sm:text-2xl">Your curiosity is preparing its next chapter.</p></In>
        <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          {I.recurring.map((c, i) => <In key={c} d={1 + i} from="scale"><span className="display" style={{ fontSize: `clamp(26px, ${7 - i}vw, ${96 - i * 12}px)` }}>{label(c)}</span></In>)}
          {I.emerging.filter((c) => !I.recurring.includes(c)).map((c, i) => <In key={c} d={6 + i} from="slam"><span className="display blk bg-ink text-lime" style={{ fontSize: 'clamp(26px,5vw,64px)' }}>↑ {label(c)}</span></In>)}
          {I.forgotten.map((c, i) => <In key={c} d={8 + i}><span className="display-n line-through opacity-40" style={{ fontSize: 'clamp(20px,3vw,40px)' }}>{label(c)}</span></In>)}
        </div>
        {I.ambitions.slice(0, 2).map((a, i) => <In key={a.id} d={9 + i}><p className="mt-5 max-w-[40ch] text-lg font-semibold sm:text-2xl">{a.text} <KindChip kind="interpretation" /></p></In>)}
        {!I.ambitions.length && <Line ins={ins} d={9} className="mt-6" />}
        {w.age && <In d={11}><p className="mt-5 text-sm font-semibold sm:text-base">{w.age.generation} · {w.age.era} Just for fun, no comparisons.</p></In>}
      </div>) });
  }

  // 9 · Plot twist
  const tw = w.unexpected ?? (w.biggestRiser ? { category: w.biggestRiser.category, normal: w.biggestRiser.from, recent: w.biggestRiser.to } : null);
  if (tw) {
    const used = line('unexpected', 'riser');
    const extra = line('backforth', 'busyday', 'procrastinate');
    S.push({ key: 'twist', title: 'The plot twist', bg: C.paper, fg: C.ink, render: () => (
      <div className="relative flex flex-1 flex-col justify-center">
        <Shape kind="burst" color={C.tang} className="absolute -z-10 -right-10 -top-6 w-56 sm:w-80" />
        <In from="slam"><p className="display inline-block rotate-[-6deg]" style={{ fontSize: fit('WAIT.WH', 150) }}><span className="blk bg-ink text-paper">WAIT.</span></p></In>
        <In d={1} from="slam"><p className="display ml-[6%] inline-block rotate-[4deg] text-tang" style={{ fontSize: fit('WAIT.WH', 150) }}>WHAT?</p></In>
        <In d={3}><p className="mt-6 max-w-[30ch] text-2xl font-bold sm:text-4xl">{label(tw.category)} went from {pct(tw.normal)} to {pct(tw.recent)} of your visits{w.unexpected ? ' lately' : ''}.</p></In>
        <In d={4}><p className="mt-2 text-sm font-bold uppercase opacity-60">{used ? 'The Plot Twister' : 'Real numbers'} <KindChip kind="stat" /></p></In>
        <Line ins={extra} d={5} className="mt-6" />
      </div>) });
  }

  // 10 · Character development
  if (w.evolution.length >= 2) {
    S.push({ key: 'evolution', title: 'Character development', bg: C.purple, fg: '#fff', render: () => <Evolution w={w} /> });
  }

  // 11 · Awards
  if (w.awards.length) {
    S.push({ key: 'awards', title: 'Your awards', bg: C.ink, fg: '#fff', render: () => (
      <div className="flex flex-1 flex-col justify-center">
        <In><p className="display text-[clamp(36px,6vw,80px)]">THE COMMITTEE HAS DECIDED.</p></In>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {w.awards.slice(0, 3).map((a, i) => (
            <In key={a.id} d={2 + i * 2} from="slam">
              <div className="relative h-full overflow-hidden rounded-[28px] p-5 text-ink" style={{ background: [C.lime, C.pink, C.yellow][i], transform: `rotate(${[-3, 2, -1][i]}deg)` }}>
                <div className="text-5xl" aria-hidden>{a.glyph}</div>
                <p className="display-n mt-3 text-2xl">{a.name}</p>
                <p className="mt-2 text-sm font-semibold">{a.description}</p>
              </div>
            </In>
          ))}
        </div>
        {w.awards.length > 3 && <In d={9}><p className="mt-5 text-sm opacity-70">+{w.awards.length - 3} more: {w.awards.slice(3).map((a) => a.name.replace(/^The /, '').replace(/ Award$/, '')).join(', ')}.</p></In>}
      </div>) });
  }

  // 12 · Final verdict
  const closer = line('wholesome', 'consistent', 'procrastinate', 'backforth', 'learn', 'numbers', 'explorer');
  S.push({ key: 'verdict', title: 'Final verdict', bg: C.lime, fg: C.ink, render: () => (
    <div className="grid flex-1 content-center items-center gap-6 lg:grid-cols-[1fr_1fr]">
      <In from="scale">
        <div className="rotate-[-2deg] rounded-[32px] bg-ink p-6 text-white [container-type:inline-size] sm:p-8">
          <p className="text-sm font-bold uppercase tracking-wide text-lime">WebWrapped identity · {w.periodLabel}</p>
          <p className="display mt-3 text-lime" style={{ fontSize: fit(ready ? p.mix[0].archetype.name : 'Still forming', 56) }}>{ready ? p.mix[0].archetype.name : 'Still forming'}</p>
          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:text-base">
            <div><dt className="opacity-60">Name</dt><dd className="font-bold">{w.nickname || 'You'}</dd></div>
            <div><dt className="opacity-60">Secondary</dt><dd className="font-bold">{ready && p.mix[1] ? p.mix[1].archetype.name.replace(/^The /, '') : '—'}</dd></div>
            <div><dt className="opacity-60">Top interest</dt><dd className="font-bold">{top ? label(top.category) : '—'}</dd></div>
            <div><dt className="opacity-60">Special award</dt><dd className="font-bold">{w.awards[0]?.name.replace(/^The /, '') ?? 'Next time'}</dd></div>
            <div className="col-span-2"><dt className="opacity-60">Signature habit</dt><dd className="font-bold">{signatureHabit(w.features, w)}</dd></div>
          </dl>
          {closer && <p className="mt-5 border-t border-white/20 pt-4 text-base font-semibold sm:text-lg">“{closer.text}”</p>}
        </div>
      </In>
      <div className="[container-type:inline-size]">
        <In d={2} from="slam"><p className="display" style={{ fontSize: fit('INTERNET.', 96) }}>THAT&apos;S YOUR INTERNET.</p></In>
        <In d={3} from="slam"><p className="display" style={{ fontSize: fit('INTERNET.', 96) }}><span className="blk bg-ink text-lime">THAT&apos;S YOUR PLOT.</span></p></In>
      </div>
    </div>) });

  return S;
}

function Persona({ w }: { w: Wrapped }) {
  const p = w.personality;
  const reduce = useReducedMotion();
  const main = p.mix[0];
  const cols = [C.lime, C.pink, C.yellow];
  return (
    <div className="flex flex-1 flex-col justify-center">
      <In><p className="display text-[clamp(28px,4.6vw,60px)]">MEET YOUR INTERNET ALTER EGO.</p></In>
      <motion.div initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ delay: reduce ? 0.2 : 1.1, type: 'spring', stiffness: 180, damping: 14 }}>
        <p className="display mt-4 text-lime" style={{ fontSize: fit(main.archetype.name + '.', 132) }}>{main.archetype.name.toUpperCase()}.</p>
      </motion.div>
      <In d={10}><p className="mt-3 max-w-[38ch] text-xl font-semibold sm:text-2xl">{main.archetype.tagline}</p></In>
      {p.mix.length > 1 && (
        <div className="mt-6 flex h-14 w-full max-w-3xl overflow-hidden rounded-2xl sm:h-16" aria-label="Your personality mix">
          {p.mix.map((m, i) => (
            <motion.div key={m.archetype.id} className="flex items-center overflow-hidden px-3 text-ink" style={{ background: cols[i] }}
              initial={{ flexGrow: 0.001 }} animate={{ flexGrow: m.pct }} transition={{ delay: reduce ? 0 : 1.8 + i * 0.25, duration: 0.8 }}>
              <span className="truncate text-sm font-bold sm:text-base">{m.pct}% {m.archetype.name.replace(/^The /, '')}</span>
            </motion.div>
          ))}
        </div>
      )}
      <In d={14}><div className="mt-6"><p className="text-xs font-bold uppercase tracking-wide opacity-60">Why you got this</p><ul className="mt-1 list-disc pl-5 text-sm opacity-90 sm:text-base">{p.why.map((t) => <li key={t}>{t}</li>)}</ul></div></In>
      <In d={15}><p className="mt-3 text-xs opacity-50">A bit of fun from your habits, scored by published rules. Not psychology.</p></In>
    </div>
  );
}

function Evolution({ w }: { w: Wrapped }) {
  const rows = w.evolution.map((e) => {
    const [c, s] = Object.entries(e.shares).sort((a, b) => b[1] - a[1])[0] ?? ['Other', 0];
    return { label: e.label, cat: c, share: s };
  });
  const changed = new Set(rows.map((r) => r.cat)).size > 1;
  return (
    <div className="flex flex-1 flex-col justify-center">
      <In><p className="text-lg font-bold sm:text-2xl">Character development</p></In>
      <In d={1}><p className="display mt-2 text-[clamp(34px,6vw,84px)]">{changed ? 'YOU CHANGED.' : 'LOYAL TO THE CORE.'}</p></In>
      <ol className="mt-6 space-y-1">
        {rows.map((r, i) => (
          <In key={r.label} d={2 + i} from="left">
            <li className="flex items-baseline gap-3 sm:gap-5">
              <span className="w-16 shrink-0 text-sm font-bold uppercase opacity-70 sm:w-24 sm:text-lg">{r.label}</span>
              <span className="display min-w-0 truncate" style={{ fontSize: `min(${40 + 70 * r.share}px, ${5 + 5 * r.share}cqw)`, color: i === rows.length - 1 ? C.lime : '#fff' }}>{label(r.cat as never)}</span>
              <span className="shrink-0 text-sm font-bold opacity-80">{pct(r.share)}</span>
              <span className="hidden h-3 w-3 shrink-0 rounded-full sm:inline-block" style={{ background: catCol(r.cat) }} />
            </li>
          </In>
        ))}
      </ol>
      <In d={3 + rows.length}><p className="mt-5 max-w-[46ch] text-sm opacity-70">Your biggest category in each {rows[0]?.label.startsWith('Week') ? 'week' : 'month'}, by share of categorised visits.</p></In>
    </div>
  );
}
