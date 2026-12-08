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
} from '@core/analytics/filters';
import { KIND_LABEL, MODE_NAMES } from '@core/analytics/roast';
import type { Award, Insight, Kind, Mode } from '@core/analytics/types';
import { KindChip } from './bits';

const KINDS: Kind[] = ['stat', 'interpretation', 'joke'];
const MODES: Mode[] = ['roaster', 'detective', 'hype', 'therapist', 'twister'];

const filterBtn = (on: boolean) =>
  `rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${on ? 'bg-lime text-ink' : 'bg-white/10 text-white/80 hover:bg-white/20'}`;

const selectCls =
  'rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/20 focus:ring-lime';

export function InsightsSection({ insights, boxClass }: { insights: Insight[]; boxClass: string }) {
  const [kind, setKind] = useState<InsightKindFilter>('all');
  const [mode, setMode] = useState<InsightModeFilter>('all');
  const [sort, setSort] = useState<InsightSort>('default');

  const visible = useMemo(
    () => filterAndSortInsights(insights, { kind, mode, sort }),
    [insights, kind, mode, sort],
  );
  const filtered = kind !== 'all' || mode !== 'all' || sort !== 'default';
  const reset = () => { setKind('all'); setMode('all'); setSort('default'); };

  return (
    <section className={boxClass}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="display-n text-xl">Everything we noticed</h2>
        {!!insights.length && (
          <p className="text-xs font-semibold text-white/50">
            Showing {visible.length} of {insights.length}
          </p>
        )}
      </div>

      {!insights.length ? (
        <p className="text-white/60">Not enough data for honest observations yet.</p>
      ) : (
        <>
          <div className="mb-5 space-y-2.5">
            <div role="group" aria-label="Filter insights by category" className="flex flex-wrap gap-1.5">
              <button type="button" aria-pressed={kind === 'all'} onClick={() => setKind('all')} className={filterBtn(kind === 'all')}>
                All
              </button>
              {KINDS.map((k) => (
                <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={filterBtn(kind === k)}>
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
              {filtered && (
                <button type="button" onClick={reset} className="text-xs font-semibold text-lime underline underline-offset-2 hover:text-white">
                  Reset
                </button>
              )}
            </div>
          </div>

          {visible.length ? (
            <ul className="space-y-3">
              {visible.map((i) => (
                <li key={i.id}>
                  <p className="text-xs font-bold uppercase text-white/50">
                    {MODE_NAMES[i.mode]} <KindChip kind={i.kind} />
                  </p>
                  <p>{i.text}</p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl bg-white/5 p-4 text-sm text-white/70">
              <p>No insights match these filters.</p>
              <button type="button" onClick={reset} className="mt-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white hover:bg-white/20">
                Reset insight filters
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export function AwardsSection({ awards, boxClass }: { awards: Award[]; boxClass: string }) {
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
    <section className={`${boxClass} lg:col-span-2`}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="display-n text-xl">Awards and their rules</h2>
        <p className="text-xs font-semibold text-white/50">
          {earnedCount} earned · Showing {visible.length} of {items.length}
        </p>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Filter awards by earned status" className="flex flex-wrap gap-1.5">
          <button type="button" aria-pressed={status === 'all'} onClick={() => setStatus('all')} className={filterBtn(status === 'all')}>
            All ({items.length})
          </button>
          <button type="button" aria-pressed={status === 'earned'} onClick={() => setStatus('earned')} className={filterBtn(status === 'earned')}>
            Earned ({earnedCount})
          </button>
          <button type="button" aria-pressed={status === 'locked'} onClick={() => setStatus('locked')} className={filterBtn(status === 'locked')}>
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

        {filtered && (
          <button type="button" onClick={reset} className="text-xs font-semibold text-lime underline underline-offset-2 hover:text-white">
            Reset
          </button>
        )}
      </div>

      {visible.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((a) => (
            <li key={a.id} className={`rounded-2xl p-4 ${a.earned ? 'bg-lime text-ink' : 'bg-white/5 text-white/60'}`}>
              <div className="flex items-start justify-between gap-2">
                <p className="font-bold">
                  <span aria-hidden>{a.glyph}</span> {a.name}
                  {a.earned ? ' · earned' : ''}
                </p>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${a.earned ? 'bg-ink/15 text-ink' : 'bg-white/10 text-white/60'}`}>
                  {AWARD_CATEGORY_LABELS[a.category]}
                </span>
              </div>
              <p className="mt-1 text-sm">{a.rule}</p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl bg-white/5 p-4 text-sm text-white/70">
          <p>No awards match these filters.</p>
          <button type="button" onClick={reset} className="mt-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white hover:bg-white/20">
            Reset award filters
          </button>
        </div>
      )}
    </section>
  );
}
