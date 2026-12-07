import { CATEGORY_COLOURS, label } from '../categories/catalogue';
import type { Wrapped } from '../analytics/types';

const col = (c: string) => CATEGORY_COLOURS[c as keyof typeof CATEGORY_COLOURS] ?? '#888';
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function Vert({ values, labels, colour = '#D7FF3D', every = 1, ariaLabel }: { values: number[]; labels: string[]; colour?: string; every?: number; ariaLabel: string }) {
  const max = Math.max(...values, 1);
  return (
    <div role="img" aria-label={ariaLabel}>
      <div className="flex h-40 items-end gap-[2px]">
        {values.map((v, i) => <div key={i} title={`${labels[i]}: ${v}`} className="flex-1 rounded-t-sm" style={{ height: `${Math.max(2, (v / max) * 100)}%`, background: colour, opacity: v ? 1 : 0.2 }} />)}
      </div>
      <div className="mt-1 flex gap-[2px] text-[10px] text-white/50">{labels.map((l, i) => <span key={i} className="flex-1 text-center">{i % every === 0 ? l : ''}</span>)}</div>
    </div>
  );
}
export const DailyChart = ({ w }: { w: Wrapped }) => <Vert ariaLabel="Visits per day" values={w.daily.map((d) => d.visits)} labels={w.daily.map((d) => d.date.slice(5))} every={Math.max(1, Math.ceil(w.daily.length / 8))} />;
export const WeekdayChart = ({ w }: { w: Wrapped }) => <Vert ariaLabel="Visits by weekday" values={w.weekdayTotals} labels={DAYS} colour="#7FD6FF" />;
export const HourChart = ({ w }: { w: Wrapped }) => <Vert ariaLabel="Visits by hour" values={w.hourTotals} labels={w.hourTotals.map((_, h) => String(h))} every={3} colour="#FF8AD8" />;

export function HBars({ rows, ariaLabel }: { rows: { name: string; value: number; colour: string; note?: string }[]; ariaLabel: string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-2" aria-label={ariaLabel}>
      {rows.map((r) => (
        <li key={r.name} className="flex items-center gap-3 text-sm">
          <span className="w-40 shrink-0 truncate">{r.name}</span>
          <span className="h-4 flex-1 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: r.colour }} /></span>
          <span className="w-16 shrink-0 text-right text-white/60">{r.note ?? r.value}</span>
        </li>
      ))}
    </ul>
  );
}
export const CategoryBars = ({ w }: { w: Wrapped }) => <HBars ariaLabel="Categories" rows={w.categories.map((c) => ({ name: label(c.category), value: c.visits, colour: col(c.category), note: `${Math.round(c.share * 100)}%` }))} />;
export const TopSitesBars = ({ w }: { w: Wrapped }) => <HBars ariaLabel="Top sites" rows={w.top10.map((s) => ({ name: s.domain, value: s.visits, colour: col(s.category) }))} />;

export function NewVsReturning({ w }: { w: Wrapped }) {
  const r = Math.round(w.returningRatio * 100);
  return (
    <div>
      <div className="flex h-8 overflow-hidden rounded-full"><div style={{ width: `${r}%`, background: '#2B3BFF' }} /><div style={{ width: `${100 - r}%`, background: '#D7FF3D' }} /></div>
      <p className="mt-2 text-sm text-white/70"><span className="font-bold text-white">{r}%</span> of visits were to sites you go back to, <span className="font-bold text-white">{100 - r}%</span> to sites that were new or one-offs.</p>
    </div>
  );
}
