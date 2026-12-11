import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { CATEGORIES, label } from '../../categories/catalogue';
import type { PeriodChoice } from '../../analytics/compute';
import type { RoastLevel, Settings, Wrapped } from '../../analytics/types';
import { excludeDomain, unexcludeDomain } from '../../collector/policy';
import { db, setMeta } from '../../db/db';
import { CategoryBars, DailyChart, HBars, HourChart, NewVsReturning, TopSitesBars, WeekdayChart } from '../../features/Charts';
import { CategoryEditor } from '../../features/CategoryEditor';
import { FilteredAwardsGrid, FilteredInsightsList } from '../../features/FilterPanels';
import { Experience } from '../../xp/Experience';
import { ImportMeter } from '../../xp/ImportMeter';
import { ShareStudio } from '../../features/ShareCard';
import { HabitsPage } from '../../features/Habits';
import { fmtDate, fmtNum } from '../../ui/format';
import { requestPermissions, requestTabs, send, useStatus } from '../../ui/useStatus';
import { useSettings, useWrapped } from '../../ui/useWrapped';

type Page = 'home' | 'stats' | 'personality' | 'awards' | 'insights' | 'habits' | 'share' | 'settings';
const PAGES: { k: Page; label: string }[] = [
  { k: 'home', label: 'Home' }, { k: 'stats', label: 'Stats' }, { k: 'personality', label: 'Personality' },
  { k: 'awards', label: 'Awards' }, { k: 'insights', label: 'Insights' }, { k: 'habits', label: 'Habits' }, { k: 'share', label: 'Share Studio' }, { k: 'settings', label: 'Settings' },
];
const pageFromHash = (): Page => (PAGES.find((p) => p.k === location.hash.slice(1))?.k ?? 'home');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const chip = (on: boolean) => `rounded-full px-4 py-2 text-sm font-semibold ${on ? 'bg-lime text-ink' : 'bg-white/10'}`;

export function App() {
  const { status, refresh } = useStatus();
  const { settings, update, reload, loaded } = useSettings();
  const [page, setPage] = useState<Page>(pageFromHash());
  const [choice, setChoice] = useState<PeriodChoice>('90');
  const [playing, setPlaying] = useState(false);
  const [days, setDays] = useState(90);
  const [track, setTrack] = useState(true);
  const [denied, setDenied] = useState(false);
  const w = useWrapped(choice, settings, loaded, status?.visits);
  const snaps = useLiveQuery(() => db.snapshots.orderBy('createdAt').reverse().toArray(), []);
  const [playSnap, setPlaySnap] = useState<Wrapped | null>(null);

  useEffect(() => { const f = () => setPage(pageFromHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  // open the show straight away when asked to (popup "Play", or right after the first import)
  useEffect(() => {
    if (!w || w.visits === 0 || status?.progress.state === 'running') return;
    const want = location.hash === '#play' || sessionStorage.getItem('ww-autoplay') === '1';
    if (!want) return;
    sessionStorage.removeItem('ww-autoplay');
    if (location.hash === '#play') history.replaceState(null, '', '#home');
    setPlaying(true);
  }, [w, status?.progress.state]);
  const xpUpdate = (patch: Partial<Settings>) => {
    if (patch.deepNiches !== undefined && patch.deepNiches !== (settings.deepNiches !== false)) send({ type: 'niches:set', enabled: patch.deepNiches }).then(refresh);
    update(patch);
  };
  const go = (p: Page) => { location.hash = p; setPage(p); };

  if (!status || !loaded) return <Shell>Loading…</Shell>;
  const ready = status.consent && status.historyGranted;

  async function accept() {
    const granted = await requestPermissions(track); // must stay inside the click handler
    if (!granted) return setDenied(true);
    setDenied(false);
    await send({ type: 'tracking:set', enabled: track });
    sessionStorage.setItem('ww-autoplay', '1');
    await send({ type: 'import:start', days });
    refresh();
  }
  async function wipe() {
    if (!confirm('Delete everything WebWrapped has stored? This cannot be undone.')) return;
    await send({ type: 'data:wipe' });
    refresh();
  }

  if (!ready) {
    return (
      <Shell>
        <h1 className="font-display text-6xl font-black leading-none tracking-tight">Your internet<br />has a <span className="text-lime">plot.</span></h1>
        <p className="mt-6 max-w-xl text-lg text-white/80">WebWrapped turns your browsing history into a recap of how you use the web. To do that it needs to read your Chrome history.</p>
        <ul className="mt-6 max-w-xl space-y-2 text-white/80">
          <li>• It keeps only the <b>site name</b> (like figma.com), the time, and how you got there.</li>
          <li>• It never stores full addresses, search terms, page titles or page content.</li>
          <li>• To spot your niches (like "Blender tutorials" or "cricket"), it reads page titles on this computer, keeps only the niche, and throws the title away. Anything about health, religion, politics or sexuality is skipped. You can switch this off in Settings.</li>
          <li>• Everything stays on this computer. Nothing is uploaded, sold or shared.</li>
          <li>• Chrome only keeps about 90 days of history, so that is the most we can look back.</li>
          <li>• You can pause, exclude any site, or delete everything at any time. Incognito is never read.</li>
        </ul>
        <div className="mt-8 flex flex-wrap gap-2">
          {[{ l: 'Last 30 days', d: 30 }, { l: 'Last 90 days', d: 90 }].map((p) => <button key={p.d} onClick={() => setDays(p.d)} className={chip(days === p.d)}>{p.l}</button>)}
        </div>
        <label className="mt-6 flex max-w-xl items-start gap-3 text-white/80">
          <input type="checkbox" checked={track} onChange={(e) => setTrack(e.target.checked)} className="mt-1 h-5 w-5" />
          <span>Also estimate time spent. Once a minute, only while you are active in Chrome, it notes which site was open (site name only). Optional — you can turn it off any time.</span>
        </label>
        <button onClick={accept} className="mt-6 rounded-full bg-coral px-8 py-4 text-lg font-bold text-white">Allow history access &amp; build my recap</button>
        {denied && <p className="mt-4 text-pink">Permission was not granted, so nothing was read.</p>}
        <p className="mt-8 text-sm text-white/50"><a className="underline" href="/privacy.html" target="_blank">Privacy policy</a></p>
      </Shell>
    );
  }

  const importing = status.progress.state === 'running';
  const empty = status.visits === 0;
  const needData = (children: React.ReactNode) => w ? children : <p className="text-white/60">{empty ? 'No visits stored yet — try re-importing on the Home page.' : 'Working it out…'}</p>;

  return (
    <Shell nav={<nav aria-label="Pages" className="mb-10 flex flex-wrap gap-2">{PAGES.map((p) => <button key={p.k} onClick={() => go(p.k)} aria-current={page === p.k} className={chip(page === p.k)}>{p.label}</button>)}</nav>}>
      {(playing && w) && <Experience w={w} settings={settings} update={xpUpdate} onClose={() => setPlaying(false)} nichesAvailable
        extras={[{ label: '💾 Save', onClick: async () => { await db.snapshots.add({ createdAt: Date.now(), label: w.periodLabel, data: w }); } }, { label: '🎯 Set limits', onClick: () => { setPlaying(false); go('habits'); } }]} />}
      {playSnap && <Experience w={playSnap} settings={settings} update={(p) => update({ ...p, roast: p.roast ?? settings.roast })} onClose={() => setPlaySnap(null)} nichesAvailable={false} />}

      {page === 'home' && (
        <>
          <h1 className="font-display text-6xl font-black leading-none tracking-tight">{settings.nickname ? `${settings.nickname}, ready` : 'Ready'} when <span className="text-lime">you are.</span></h1>
          <p className="mt-4 max-w-xl text-white/70">Pick a period, then press play. Chrome keeps about 90 days of history, so longer periods grow over time.</p>
          <PeriodPicker choice={choice} setChoice={setChoice} />
          <button onClick={() => setPlaying(true)} disabled={importing || !w || w.visits === 0} className="mt-6 rounded-full bg-lime px-10 py-5 font-display text-2xl font-black text-ink shadow-[0_0_40px_rgba(200,255,31,.35)] transition hover:scale-105 disabled:opacity-40">▶ PLAY MY WRAPPED</button>
          <p className="mt-2 text-sm text-white/60">With sound, mini-games and a roast level you pick. Every number is real.</p>
          {w && w.visits === 0 && <p className="mt-3 text-pink">No visits in {w.periodLabel}. Try a different period.</p>}
          {empty && !importing && <p className="mt-3 text-pink">No visits stored yet — try re-importing below.</p>}
          {importing && <ImportMeter processed={status.progress.processed} total={status.progress.total} />}
          {status.progress.state === 'error' && <p className="mt-4 text-coral">Import failed: {status.progress.error}</p>}
          {!!snaps?.length && (
            <>
              <h2 className="mt-12 font-display text-2xl font-black">Saved Wrappeds</h2>
              <p className="text-sm text-white/50">Frozen copies — they stay the same even as new history arrives.</p>
              <ul className="mt-3 max-w-xl space-y-2">
                {snaps.map((sn) => (
                  <li key={sn.id} className="flex items-center justify-between rounded-2xl bg-white/5 px-4 py-3">
                    <span>{new Date(sn.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · {sn.label}</span>
                    <span className="flex gap-2"><button onClick={() => setPlaySnap(sn.data as Wrapped)} className="rounded-full bg-lime px-3 py-1 text-sm font-bold text-ink">Play</button><button onClick={() => db.snapshots.delete(sn.id!)} className="rounded-full bg-white/10 px-3 py-1 text-sm">Delete</button></span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <h2 className="mt-12 font-display text-2xl font-black">Your data</h2>
          <dl className="mt-4 grid max-w-2xl grid-cols-2 gap-4 sm:grid-cols-4">
            <Stat label="Visits stored" value={fmtNum(status.visits)} /><Stat label="Sites" value={fmtNum(status.sites)} />
            <Stat label="Earliest" value={fmtDate(status.firstVisit)} /><Stat label="Latest" value={fmtDate(status.lastVisit)} />
          </dl>
          <p className="mt-3 max-w-xl text-sm text-white/50">Stored on this computer only: site names, times, how you arrived and niche tags. Never full addresses, page titles or content.</p>
          <button onClick={() => send({ type: 'import:start', days: 90 }).then(refresh)} className="mt-6 rounded-full bg-white/10 px-5 py-2 font-semibold">Re-import 90 days</button>
        </>
      )}

      {page === 'stats' && (
        <>
          <H>Stats</H>
          <PeriodPicker choice={choice} setChoice={setChoice} />
          {needData(w && (
            <div className="mt-8 grid gap-8 lg:grid-cols-2">
              <Card title="Visits per day"><DailyChart w={w} /></Card>
              <Card title="By weekday"><WeekdayChart w={w} /></Card>
              <Card title="By hour of day"><HourChart w={w} /></Card>
              <Card title="New vs returning"><NewVsReturning w={w} /></Card>
              <Card title="Categories"><CategoryBars w={w} /></Card>
              <Card title="Top 10 sites"><TopSitesBars w={w} /></Card>
              <Card title="Habits">
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <Stat label="Visits" value={fmtNum(w.visits)} /><Stat label="Different sites" value={fmtNum(w.uniqueSites)} />
                  <Stat label="Active days" value={`${w.activeDays} / ${w.daysCovered}`} /><Stat label="Consistency" value={w.consistency === null ? 'after 14 days' : `${w.consistency}/100`} />
                  <Stat label="New sites" value={fmtNum(w.newSites)} /><Stat label="Rabbit holes" value={String(w.rabbitHoles)} />
                </dl>
              </Card>
            </div>
          ))}
        </>
      )}

      {page === 'personality' && (
        <>
          <H>Personality</H>
          <PeriodPicker choice={choice} setChoice={setChoice} />
          {needData(w && (w.personality.status === 'forming' ? (
            <div className="mt-8 max-w-xl"><p className="text-xl">Still forming. We need 7 active days and 300 visits to say anything honest.</p><div className="mt-4 h-3 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-lime" style={{ width: `${w.personality.progress * 100}%` }} /></div></div>
          ) : (
            <div className="mt-8 grid gap-8 lg:grid-cols-2">
              <div>
                <h2 className="font-display text-4xl font-black text-lime">{w.personality.mix.map((m) => `${m.pct}% ${m.archetype.name.replace(/^The /, '')}`).join(' · ')}</h2>
                <p className="mt-3 text-lg text-white/80">{w.personality.mix[0].archetype.tagline}</p>
                <h3 className="mt-6 text-sm font-bold uppercase tracking-wide text-white/50">Why you got this</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-white/80">{w.personality.why.map((l) => <li key={l}>{l}</li>)}</ul>
                <p className="mt-4 text-xs text-white/50">A bit of fun from your habits — not psychology.</p>
              </div>
              <Card title="All 15 archetypes, ranked by match">
                <HBars ariaLabel="Archetype scores" rows={w.personality.scores.map((s) => ({ name: s.archetype.name.replace(/^The /, ''), value: s.score, colour: '#D7FF3D', note: `${Math.round(s.score * 100)}` }))} />
              </Card>
            </div>
          )))}
        </>
      )}

      {page === 'awards' && (
        <>
          <H>Awards</H>
          <p className="mt-2 max-w-xl text-white/60">Every award has a fixed rule and a minimum amount of data. Nothing is handed out for free.</p>
          <PeriodPicker choice={choice} setChoice={setChoice} />
          {needData(w && <FilteredAwardsGrid awards={w.awards} />)}
        </>
      )}

      {page === 'insights' && (
        <>
          <H>Insights</H>
          <div className="mt-4 flex flex-wrap items-center gap-2"><span className="text-sm text-white/60">Roast level</span>{(['gentle', 'sarcastic', 'savage'] as RoastLevel[]).map((r) => <button key={r} onClick={() => update({ roast: r })} className={chip(settings.roast === r)}>{r === 'savage' ? 'Savage (still kind)' : r[0].toUpperCase() + r.slice(1)}</button>)}</div>
          <PeriodPicker choice={choice} setChoice={setChoice} />
          {needData(w && (
            <div className="mt-8 grid gap-8 lg:grid-cols-2">
              <div>
                <h2 className="font-display text-2xl font-black">What we noticed</h2>
                <FilteredInsightsList insights={w.insights} />
              </div>
              <div>
                <h2 className="font-display text-2xl font-black">Interests</h2>
                <dl className="mt-4 space-y-3 text-white/80">
                  <Row k="Always" v={w.interests.recurring.map(label)} /><Row k="Rising" v={w.interests.emerging.map(label)} /><Row k="New this time" v={w.interests.fresh.map(label)} /><Row k="Faded" v={w.interests.forgotten.map(label)} />
                </dl>
                {!!w.interests.ambitions.length && <><h3 className="mt-6 text-sm font-bold uppercase tracking-wide text-white/50">Ambitions (our interpretation)</h3><ul className="mt-2 space-y-2">{w.interests.ambitions.map((a) => <li key={a.id} className="text-white/80">{a.text}</li>)}</ul></>}
                {w.age && <div className="mt-6 rounded-2xl bg-white/5 p-4 text-sm text-white/80"><b>{w.age.generation}</b> · Your internet era: {w.age.era} {w.age.line}</div>}
              </div>
            </div>
          ))}
        </>
      )}

      {page === 'habits' && <HabitsPage />}
      {page === 'share' && (
        <>
          <H>Share Studio</H>
          <PeriodPicker choice={choice} setChoice={setChoice} />
          <div className="mt-8">{needData(w && <ShareStudio key={`${w.periodLabel}-${w.nickname}`} w={w} defaultSiteNames={settings.showSiteNames} />)}</div>
        </>
      )}

      {page === 'settings' && <SettingsPage settings={settings} update={update} reload={reload} status={status} refresh={refresh} wipe={wipe} />}
    </Shell>
  );
}

function PeriodPicker({ choice, setChoice }: { choice: PeriodChoice; setChoice: (c: PeriodChoice) => void }) {
  const now = new Date();
  const [custom, setCustom] = useState(false);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const kind = typeof choice === 'string' ? choice : choice.kind;
  const months = [0, 1, 2].map((i) => { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); return { year: d.getFullYear(), month: d.getMonth() }; });
  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-2">
        {([['30', 'Last 30 days'], ['90', 'Last 90 days'], ['year', 'This year so far']] as const).map(([k, l]) => <button key={k} onClick={() => { setCustom(false); setChoice(k); }} className={chip(choice === k)}>{l}</button>)}
        <select aria-label="Pick a month" value={kind === 'month' && typeof choice !== 'string' && choice.kind === 'month' ? `${choice.year}-${choice.month}` : ''} onChange={(e) => { if (!e.target.value) return; const [y, m] = e.target.value.split('-').map(Number); setCustom(false); setChoice({ kind: 'month', year: y, month: m }); }} className={`${chip(kind === 'month')} bg-ink`}>
          <option value="">A month…</option>
          {months.map((m) => <option key={`${m.year}-${m.month}`} value={`${m.year}-${m.month}`}>{MON[m.month]} {m.year}</option>)}
        </select>
        <button onClick={() => setCustom(!custom)} className={chip(kind === 'custom')}>Custom range</button>
      </div>
      {custom && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-lg bg-white/10 px-3 py-2" aria-label="From" />
          <span>to</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-lg bg-white/10 px-3 py-2" aria-label="To" />
          <button disabled={!from || !to || from > to} onClick={() => setChoice({ kind: 'custom', from: new Date(`${from}T00:00:00`).getTime(), to: new Date(`${to}T23:59:59`).getTime() })} className="rounded-full bg-lime px-4 py-2 font-bold text-ink disabled:opacity-40">Apply</button>
        </div>
      )}
    </div>
  );
}

/** Saves site names and times (never addresses) as a file the WebWrapped website can read. Excluded sites are already absent. */
async function exportForWebsite() {
  const visits = (await db.visits.orderBy('ts').toArray()).map((v) => ({ site: v.site, ts: v.ts, transition: v.transition, ...(v.niche ? { niche: v.niche } : {}) }));
  const blob = new Blob([JSON.stringify({ format: 'webwrapped-export', version: 1, exportedAt: Date.now(), visits })], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `webwrapped-export-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function SettingsPage({ settings, update, reload, status, refresh, wipe }: { settings: Settings; update: (p: Partial<Settings>) => Promise<void>; reload: () => Promise<void>; status: NonNullable<ReturnType<typeof useStatus>['status']>; refresh: () => void; wipe: () => void }) {
  const [domain, setDomain] = useState('');
  const [msg, setMsg] = useState('');
  async function add() {
    const d = await excludeDomain(domain);
    setMsg(d ? `Excluded ${d} and deleted what was stored for it.` : 'That does not look like a website.');
    setDomain('');
    await reload();
    refresh();
  }
  return (
    <>
      <H>Settings</H>
      <div className="mt-8 grid max-w-3xl grid-cols-1 gap-6">
        <Card title="About you (optional)">
          <label className="block text-sm text-white/70">Nickname <span className="text-white/40">(shown on slides, never leaves this computer)</span>
            <input value={settings.nickname} maxLength={24} onChange={(e) => update({ nickname: e.target.value })} className="mt-1 block w-full rounded-lg bg-white/10 px-3 py-2 text-white" placeholder="e.g. Asif" />
          </label>
          <label className="mt-4 block text-sm text-white/70">Age range <span className="text-white/40">(only used for a fun “internet era” line — no comparisons with anyone)</span>
            <select value={settings.ageRange} onChange={(e) => update({ ageRange: e.target.value as Settings['ageRange'] })} className="mt-1 block w-full rounded-lg bg-ink px-3 py-2 text-white ring-1 ring-white/20">
              <option value="">Prefer not to say</option><option value="18-24">18–24</option><option value="25-34">25–34</option><option value="35-44">35–44</option><option value="45-54">45–54</option><option value="55+">55+</option>
            </select>
          </label>
          <div className="mt-4"><p className="text-sm text-white/70">Roast level</p><div className="mt-1 flex flex-wrap gap-2">{(['gentle', 'sarcastic', 'savage'] as RoastLevel[]).map((r) => <button key={r} onClick={() => update({ roast: r })} className={chip(settings.roast === r)}>{r === 'savage' ? 'Savage (still kind)' : r[0].toUpperCase() + r.slice(1)}</button>)}</div>
            <p className="mt-2 text-xs text-white/50">Every level only teases patterns in your numbers. Nothing about health, religion, politics or sexuality — ever.</p></div>
        </Card>

        <Card title="Collection">
          <label className="flex items-center gap-3 font-semibold"><input type="checkbox" className="h-5 w-5" checked={status.paused} onChange={async (e) => { await setMeta('paused', e.target.checked); refresh(); }} />Pause tracking</label>
          <label className="mt-3 flex items-start gap-3"><input type="checkbox" className="mt-1 h-5 w-5" checked={settings.deepNiches !== false} onChange={async (e) => { const on = e.target.checked; await update({ deepNiches: on }); await send({ type: 'niches:set', enabled: on }); refresh(); }} /><span><b>Find my niches</b><span className="block text-sm text-white/60">Reads page titles on this computer to spot what you watch and read (like "3D & Blender"). Only the niche is kept; titles are never stored. Turning it off deletes every niche tag.</span></span></label>
          <p className="mt-1 text-sm text-white/50">While paused nothing new is recorded. Existing data stays until you delete it.</p>
          <label className="mt-4 flex items-center gap-3 font-semibold"><input type="checkbox" className="h-5 w-5" checked={status.tracking && status.tabsGranted} onChange={async (e) => { if (e.target.checked && !(await requestTabs())) return; await send({ type: 'tracking:set', enabled: e.target.checked }); refresh(); }} />Estimate time spent while I browse</label>
          <p className="mt-1 text-sm text-white/50">Counts a minute only when you are active in the focused Chrome window.</p>
        </Card>

        <Card title="Excluded sites">
          <p className="text-sm text-white/60">Excluded sites are never stored, never counted and never appear anywhere. Adding one <b>deletes what is already stored</b> for it.</p>
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); add(); }}>
            <input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="e.g. mybank.com" aria-label="Domain to exclude" className="min-w-0 flex-1 rounded-lg bg-white/10 px-3 py-2" />
            <button className="rounded-full bg-lime px-5 py-2 font-bold text-ink">Exclude</button>
          </form>
          {msg && <p className="mt-2 text-sm text-lime">{msg}</p>}
          <ul className="mt-3 flex flex-wrap gap-2">{settings.excluded.map((d) => <li key={d} className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm">{d}<button aria-label={`Stop excluding ${d}`} onClick={async () => { await unexcludeDomain(d); await reload(); }} className="text-white/60">✕</button></li>)}</ul>
        </Card>

        <Card title="Sharing">
          <label className="flex items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={settings.showSiteNames} onChange={(e) => update({ showSiteNames: e.target.checked })} />Show site names on the Favourites share card by default</label>
          <p className="mt-1 text-sm text-white/50">Off by default. Site names are the most personal thing in a recap.</p>
        </Card>

        <Card title="Fix a category"><p className="text-sm text-white/60">Pick “Private” to keep a site out of every slide, score and card.</p><CategoryEditor /></Card>

        <Card title="Your data">
          <p className="text-sm text-white/60">{fmtNum(status.visits)} visits across {fmtNum(status.sites)} sites, stored on this computer only.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button onClick={exportForWebsite} className="rounded-full bg-lime px-5 py-2 font-semibold text-ink">Export for the website</button>
            <button onClick={wipe} className="rounded-full bg-coral/20 px-5 py-2 font-semibold text-coral">Delete all my data</button>
          </div>
          <p className="mt-2 text-xs text-white/50">The export holds only site names, times, how you arrived and niche tags. Drop it into the WebWrapped website to watch the story there.</p>
          <p className="mt-4 text-sm text-white/50"><a className="underline" href="/privacy.html" target="_blank">Privacy policy</a></p>
        </Card>

        <Card title="How scores work">
          <div className="space-y-2 text-sm text-white/70">
            <p><b>Curiosity (0–100)</b> = 30 × category variety + 25 × new-site discovery (capped at 25 a week) + 20 × how widely your attention spread across sites + 15 × (1 − share of your top 5 sites) + 10 × rabbit holes (capped at 3 a week). Shown after 14 days.</p>
            <p><b>Personality</b> scores 15 archetypes from your habits, each from a few weighted measures. You get the top one, or a mix of two or three when they are close. It needs 7 active days and 300 visits. It is for fun, not psychology.</p>
            <p><b>Awards</b> each have a fixed rule and a minimum amount of data — see the Awards page.</p>
            <p><b>Insights</b> are templates that only appear when their condition is true, and every number in them comes from your data. Each is tagged as real numbers, our interpretation, or a joke.</p>
            <p><b>Categories</b> ({CATEGORIES.length}) come from a bundled list of popular sites plus simple rules. Health-related sites are treated as private and hidden everywhere; nothing is ever inferred about health, religion, politics or sexuality.</p>
          </div>
        </Card>
      </div>
    </>
  );
}

const H = ({ children }: { children: React.ReactNode }) => <h1 className="font-display text-5xl font-black leading-none tracking-tight">{children}</h1>;
const Card = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="min-w-0 rounded-3xl bg-white/5 p-5"><h2 className="mb-4 font-display text-lg font-black">{title}</h2>{children}</section>;
const Row = ({ k, v }: { k: string; v: string[] }) => <div><dt className="text-xs uppercase tracking-wide text-white/50">{k}</dt><dd>{v.length ? v.join(', ') : <span className="text-white/40">—</span>}</dd></div>;
function Stat({ label: l, value }: { label: string; value: string }) {
  return <div className="rounded-2xl bg-white/5 p-4"><dt className="text-xs uppercase tracking-wide text-white/50">{l}</dt><dd className="mt-1 font-display text-2xl font-black">{value}</dd></div>;
}
function Shell({ children, nav }: { children: React.ReactNode; nav?: React.ReactNode }) {
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-12">
      <div className="mb-6 inline-block rounded-full bg-cobalt px-3 py-1 text-sm font-bold">WebWrapped</div>
      {nav ?? <div className="mb-10" />}
      {children}
    </main>
  );
}
