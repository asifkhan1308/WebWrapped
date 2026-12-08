import { useMemo, useState } from 'react';
import {
  AWARD_CATEGORY_LABELS,
  AWARD_CATEGORY_ORDER,
  buildAwardItems,
  filterAndSortAwards,
  filterAndSortInsights,
  type AwardCategoryFilter,
  type AwardSort,
  type AwardStatusFilter,
  type InsightKindFilter,
  type InsightModeFilter,
  type InsightSort,
} from '../analytics/filters';
import { KIND_LABEL, MODE_NAMES } from '../analytics/roast';
import type { Award, Insight, Kind, Mode } from '../analytics/types';
import { KindChip } from './bits';

const KINDS: Kind[] = ['stat', 'interpretation', 'joke'];
const MODES: Mode[] = ['roaster', 'detective', 'hype', 'therapist', 'twister'];

const pill = (on: boolean) =>
  `rounded-full px-3 py-1.5 text-xs font-semibold ${on ? 'bg-lime text-ink' : 'bg-white/10 text-white/80'}`;

const selectCls =
  'rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/20';

export function FilteredInsightsList({ insights }: { insights: Insight[] }) {
  const [kind, setKind] = useState<InsightKindFilter>('all');
  const [mode, setMode] = useState<InsightModeFilter>('all');
  const [sort, setSort] = useState<InsightSort>('default');

  const visible = useMemo(
    () => filterAndSortInsights(insights, { kind, mode, sort }),
    [insights, kind, mode, sort],
  );
  const filtered = kind !== 'all' || mode !== 'all' || sort !== 'default';
  const reset = () => { setKind('all'); setMode('all'); setSort('default'); };

  if (!insights.length) {
    return <p className="mt-3 text-white/60">Not enough data for honest insights yet. We would rather say nothing than make something up.</p>;
  }

  return (
    <>
      <div className="mt-3 space-y-2">
        <div role="group" aria-label="Filter insights by category" className="flex flex-wrap gap-1.5">
          <button type="button" aria-pressed={kind === 'all'} onClick={() => setKind('all')} className={pill(kind === 'all')}>
            All
          </button>
          {KINDS.map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={pill(kind === k)}>
              {KIND_LABEL[k]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter insights by voice"
            value={mode}
            onChange={(e) => setMode(e.target.value as InsightModeFilter)}
            className={selectCls}
          >
            <option value="all">All voices</option>
            {MODES.map((m) => <option key={m} value={m}>{MODE_NAMES[m]}</option>)}
          </select>
          <select
            aria-label="Sort insights"
            value={sort}
            onChange={(e) => setSort(e.target.value as InsightSort)}
            className={selectCls}
          >
            <option value="default">Sort: Default</option>
            <option value="category">Sort: Category</option>
            <option value="voice">Sort: Voice</option>
          </select>
          <span className="text-xs text-white/50">Showing {visible.length} of {insights.length}</span>
          {filtered && (
            <button type="button" onClick={reset} className="text-xs font-semibold text-lime underline underline-offset-2">
              Reset
            </button>
          )}
        </div>
      </div>

      {visible.length ? (
        <ul className="mt-4 space-y-4">
          {visible.map((i) => (
            <li key={i.id} className="rounded-2xl bg-white/5 p-4">
              <div className="mb-1 flex flex-wrap items-center gap-2 text-xs font-bold uppercase text-white/50">
                {MODE_NAMES[i.mode]} <KindChip kind={i.kind} />
              </div>
              <p className="text-lg">{i.text}</p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 rounded-2xl bg-white/5 p-4 text-sm text-white/70">
          <p>No insights match these filters.</p>
          <button type="button" onClick={reset} className="mt-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white">
            Reset insight filters
          </button>
        </div>
      )}
    </>
  );
}

export function FilteredAwardsGrid({ awards }: { awards: Award[] }) {
  const [status, setStatus] = useState<AwardStatusFilter>('all');
  const [category, setCategory] = useState<AwardCategoryFilter>('all');
  const [sort, setSort] = useState<AwardSort>('default');

  const items = useMemo(() => buildAwardItems(awards), [awards]);
  const earnedCount = useMemo(() => items.filter((a) => a.earned).length, [items]);
  const lockedCount = items.length - earnedCount;
  const visible = useMemo(
    () => filterAndSortAwards(items, { status, category, sort }),
    [items, status, category, sort],
  );
  const filtered = status !== 'all' || category !== 'all' || sort !== 'default';
  const reset = () => { setStatus('all'); setCategory('all'); setSort('default'); };

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Filter awards by earned status" className="flex flex-wrap gap-1.5">
          <button type="button" aria-pressed={status === 'all'} onClick={() => setStatus('all')} className={pill(status === 'all')}>
            All ({items.length})
          </button>
          <button type="button" aria-pressed={status === 'earned'} onClick={() => setStatus('earned')} className={pill(status === 'earned')}>
            Earned ({earnedCount})
          </button>
          <button type="button" aria-pressed={status === 'locked'} onClick={() => setStatus('locked')} className={pill(status === 'locked')}>
            Locked ({lockedCount})
          </button>
        </div>

        <select
          aria-label="Filter awards by category"
          value={category}
          onChange={(e) => setCategory(e.target.value as AwardCategoryFilter)}
          className={selectCls}
        >
          <option value="all">All categories</option>
          {AWARD_CATEGORY_ORDER.map((c) => (
            <option key={c} value={c}>{AWARD_CATEGORY_LABELS[c]}</option>
          ))}
        </select>

        <select
          aria-label="Sort awards"
          value={sort}
          onChange={(e) => setSort(e.target.value as AwardSort)}
          className={selectCls}
        >
          <option value="default">Sort: Default</option>
          <option value="earned-first">Sort: Earned first</option>
          <option value="locked-first">Sort: Locked first</option>
          <option value="category">Sort: Category</option>
          <option value="name">Sort: A–Z</option>
        </select>

        <span className="text-xs text-white/50">Showing {visible.length} of {items.length}</span>
        {filtered && (
          <button type="button" onClick={reset} className="text-xs font-semibold text-lime underline underline-offset-2">
            Reset
          </button>
        )}
      </div>

      {visible.length ? (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {visible.map((a) => (
            <li key={a.id} className={`rounded-2xl border p-4 ${a.earned ? 'border-lime/60 bg-white/10' : 'border-white/10 bg-white/5 opacity-70'}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-2xl" style={{ background: a.earned ? a.colour : '#2a2a33', filter: a.earned ? 'none' : 'grayscale(1)' }}>
                    {a.glyph}
                  </span>
                  <b className="font-display text-lg">{a.name}</b>
                </div>
                <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/70">
                  {AWARD_CATEGORY_LABELS[a.category]}
                </span>
              </div>
              <p className="mt-2 text-sm">{a.earned ? a.description : 'Not earned yet.'}</p>
              <p className="mt-2 text-xs text-white/50"><b>Rule:</b> {a.rule} <b>Needs:</b> {a.minData}.</p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-2xl bg-white/5 p-5 text-sm text-white/70">
          <p>No awards match these filters.</p>
          <button type="button" onClick={reset} className="mt-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white">
            Reset award filters
          </button>
        </div>
      )}
    </div>
  );
}
