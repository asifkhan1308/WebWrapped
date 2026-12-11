import { useRef, useState } from 'react';
import type { RoastLevel, Settings } from '@core/analytics/types';
import type { ParseResult, Rec } from '../import/parse';
import { normaliseSite } from '../engine';

type Stage = { s: 'pick' } | { s: 'busy'; note: string } | { s: 'error'; message: string } | { s: 'review'; result: ParseResult; file: string } | { s: 'setup'; result: ParseResult };
export interface ImportDone { records: Rec[]; kind: string; settings: Settings; remember: boolean }

const fmt = (n: number) => n.toLocaleString('en-GB');
const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export function Import({ settings, onDone, onSample, onBack }: { settings: Settings; onDone: (d: ImportDone) => void; onSample: () => void; onBack: () => void }) {
  const [stage, setStage] = useState<Stage>({ s: 'pick' });
  const [drag, setDrag] = useState(false);
  const [devices, setDevices] = useState<string[]>([]);
  const [remember, setRemember] = useState(false);
  const [consent, setConsent] = useState(false);
  const [excluded, setExcluded] = useState<string[]>(settings.excluded);
  const [exInput, setExInput] = useState('');
  const [s, setS] = useState<Settings>(settings);
  const worker = useRef<Worker | null>(null);

  function read(file: File) {
    if (file.size > 900 * 1024 * 1024) return setStage({ s: 'error', message: 'That file is over 900 MB. In Google Takeout, choose only Chrome and then History so the export stays small.' });
    setStage({ s: 'busy', note: `Reading ${file.name} on this device…` });
    worker.current?.terminate();
    const wk = new Worker(new URL('../import/worker.ts', import.meta.url), { type: 'module' });
    worker.current = wk;
    wk.onmessage = (e) => {
      const m = e.data;
      if (m.type === 'progress') setStage({ s: 'busy', note: m.stage === 'parsing' ? 'Keeping only site names and times…' : `Reading ${file.name} on this device…` });
      else if (m.type === 'error') { setStage({ s: 'error', message: m.message }); wk.terminate(); }
      else if (m.type === 'done') {
        const r = m.result as ParseResult;
        setDevices(Object.keys(r.devices));
        setConsent(false);
        setStage({ s: 'review', result: r, file: file.name });
        wk.terminate();
      }
    };
    wk.onerror = () => setStage({ s: 'error', message: 'This browser could not start the file reader. Try the latest Chrome, Edge, Safari or Firefox.' });
    wk.postMessage({ file });
  }

  function addExclusion() {
    const d = normaliseSite(exInput);
    if (d && !excluded.includes(d)) setExcluded([...excluded, d]);
    setExInput('');
  }

  const card = 'mx-auto max-w-3xl rounded-[32px] bg-white/5 p-6 sm:p-10';
  const primary = 'rounded-full bg-lime px-8 py-4 text-lg font-bold text-ink disabled:opacity-40';

  return (
    <main className="min-h-screen px-4 py-10 sm:px-8">
      <div className="mx-auto mb-8 flex max-w-3xl items-center justify-between">
        <button onClick={onBack} className="rounded-full bg-purple px-4 py-1.5 font-display text-sm font-black" style={{ fontStretch: '125%' }}>WebWrapped</button>
        <ol className="flex gap-2 text-xs font-bold uppercase text-white/50" aria-label="Steps">
          {['Your file', 'Check', 'Make it yours'].map((t, i) => {
            const on = (stage.s === 'pick' || stage.s === 'busy' || stage.s === 'error') ? i === 0 : stage.s === 'review' ? i === 1 : i === 2;
            return <li key={t} className={on ? 'text-lime' : ''}>{i + 1}. {t}</li>;
          })}
        </ol>
      </div>

      {(stage.s === 'pick' || stage.s === 'error' || stage.s === 'busy') && (
        <section className={card}>
          <h1 className="display text-[clamp(36px,6vw,64px)]">DROP YOUR HISTORY HERE.</h1>
          <p className="mt-4 max-w-xl text-white/75">The file is read inside this browser tab. It is never uploaded. Only site names, times and a niche tag (like “Cricket”) are kept. Page titles are read once to spot that niche, then thrown away with the full addresses. Titles about health, religion, politics or sexuality are skipped.</p>
          <label htmlFor="file" onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) read(f); }}
            className={`mt-8 grid min-h-56 cursor-pointer place-items-center rounded-3xl border-4 border-dashed p-6 text-center transition-colors ${drag ? 'border-lime bg-lime/10' : 'border-white/25 hover:border-white/50'}`}>
            {stage.s === 'busy' ? (
              <span role="status" className="text-lg font-semibold"><span className="spin mr-2 inline-block">◐</span>{stage.note}</span>
            ) : (
              <span><span className="display-n block text-2xl">Choose a file or drop it here</span><span className="mt-2 block text-sm text-white/60">Google Takeout .zip or History.json · Safari export .zip · WebWrapped extension export · .csv</span></span>
            )}
            <input id="file" type="file" accept=".zip,.json,.csv,application/zip,application/json,text/csv" className="sr-only" disabled={stage.s === 'busy'} onChange={(e) => { const f = e.target.files?.[0]; if (f) read(f); e.target.value = ''; }} />
          </label>
          {stage.s === 'error' && <p role="alert" className="mt-5 rounded-2xl bg-pink/20 px-4 py-3 text-pink">{stage.message}</p>}
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            <a href="#get-file" onClick={onBack} className="underline">Where do I get this file?</a>
            <button onClick={onSample} className="underline">No file? Watch a sample Wrapped</button>
          </div>
        </section>
      )}

      {stage.s === 'review' && (() => {
        const r = stage.result;
        const devs = Object.entries(r.devices).sort((a, b) => b[1] - a[1]);
        const chosen = r.records.filter((x) => devices.includes(x.device));
        const sites = new Set(chosen.map((x) => x.site)).size;
        return (
          <section className={card}>
            <p className="text-sm font-bold uppercase tracking-wide text-lime">{r.kind}</p>
            <h1 className="display mt-2 text-[clamp(34px,5.5vw,60px)]">WE FOUND {fmt(chosen.length)} VISITS.</h1>
            <p className="mt-4 text-lg text-white/80">{fmt(sites)} different sites, from {day(chosen[0]?.ts ?? r.records[0].ts)} to {day(chosen[chosen.length - 1]?.ts ?? r.records[r.records.length - 1].ts)}.</p>
            {r.skipped > 0 && <p className="mt-2 text-sm text-white/55">{fmt(r.skipped)} rows were skipped because they were browser pages, local addresses or had no valid date.</p>}
            {devs.length > 1 && (
              <fieldset className="mt-6">
                <legend className="text-sm font-bold">This export has {devs.length} devices. Which ones should count?</legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {devs.map(([d, n], i) => (
                    <label key={d} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2 text-sm">
                      <input type="checkbox" className="h-5 w-5" checked={devices.includes(d)} onChange={(e) => setDevices(e.target.checked ? [...devices, d] : devices.filter((x) => x !== d))} />
                      Device {String.fromCharCode(65 + i)} <span className="text-white/50">· {fmt(n)} visits</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <div className="mt-6">
              <p className="text-sm font-bold">Leave out any sites? <span className="font-normal text-white/55">They won't be counted or shown anywhere.</span></p>
              <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); addExclusion(); }}>
                <label htmlFor="ex" className="sr-only">Site to leave out</label>
                <input id="ex" value={exInput} onChange={(e) => setExInput(e.target.value)} placeholder="e.g. mybank.com" className="min-w-0 flex-1 rounded-xl bg-white/10 px-4 py-3 text-base" />
                <button className="rounded-full bg-white/15 px-5 font-bold">Leave out</button>
              </form>
              {!!excluded.length && <ul className="mt-2 flex flex-wrap gap-2">{excluded.map((d) => <li key={d} className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm">{d}<button aria-label={`Count ${d} again`} onClick={() => setExcluded(excluded.filter((x) => x !== d))}>✕</button></li>)}</ul>}
              <p className="mt-2 text-xs text-white/50">Health sites are already left out automatically.</p>
            </div>
            <label className="mt-6 flex items-start gap-3 rounded-2xl bg-white/5 p-4">
              <input type="checkbox" className="mt-1 h-5 w-5" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              <span><b>Keep my Wrapped in this browser</b> so I can come back to it. Off means everything is forgotten when you close this tab.</span>
            </label>
            <label className="mt-3 flex items-start gap-3 rounded-2xl bg-lime/10 p-4">
              <input type="checkbox" className="mt-1 h-5 w-5" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>I agree to WebWrapped analysing the site names and times in this file, on this device only.</span>
            </label>
            <div className="mt-6 flex flex-wrap gap-3">
              <button className={primary} disabled={!consent || !chosen.length} onClick={() => setStage({ s: 'setup', result: { ...r, records: chosen } })}>Next</button>
              <button onClick={() => setStage({ s: 'pick' })} className="rounded-full bg-white/10 px-6 py-4 font-bold">Use a different file</button>
            </div>
          </section>
        );
      })()}

      {stage.s === 'setup' && (
        <section className={card}>
          <h1 className="display text-[clamp(34px,5.5vw,60px)]">MAKE IT YOURS.</h1>
          <p className="mt-3 text-white/70">All optional. None of this leaves your browser.</p>
          <label className="mt-6 block text-sm font-bold" htmlFor="nick">Nickname <span className="font-normal text-white/55">(shown on your slides)</span></label>
          <input id="nick" maxLength={24} value={s.nickname} onChange={(e) => setS({ ...s, nickname: e.target.value })} placeholder="e.g. Asif" className="mt-2 w-full rounded-xl bg-white/10 px-4 py-3 text-base" />
          <label className="mt-5 block text-sm font-bold" htmlFor="age">Age range <span className="font-normal text-white/55">(only for a fun “internet era” line, never compared with anyone)</span></label>
          <select id="age" value={s.ageRange} onChange={(e) => setS({ ...s, ageRange: e.target.value as Settings['ageRange'] })} className="mt-2 w-full rounded-xl bg-white/10 px-4 py-3 text-base">
            <option value="" className="text-ink">Prefer not to say</option>{['18-24', '25-34', '35-44', '45-54', '55+'].map((a) => <option key={a} value={a} className="text-ink">{a.replace('-', '–')}</option>)}
          </select>
          <p className="mt-5 text-sm font-bold">How hard should we roast you?</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Roast level">
            {([['gentle', 'Gentle', 'Kind, with a wink'], ['sarcastic', 'Sarcastic', 'Your funny friend'], ['savage', 'Savage', 'Blunt. Never cruel.']] as [RoastLevel, string, string][]).map(([k, t, d]) => (
              <button key={k} role="radio" aria-checked={s.roast === k} onClick={() => setS({ ...s, roast: k })} className={`rounded-2xl p-4 text-left ${s.roast === k ? 'bg-lime text-ink' : 'bg-white/10'}`}>
                <b className="display-n block text-xl">{t}</b><span className="text-sm">{d}</span>
              </button>
            ))}
          </div>
          <button className={`${primary} mt-8`} onClick={() => onDone({ records: stage.result.records, kind: stage.result.kind, settings: { ...s, excluded }, remember })}>▶ Unwrap my internet</button>
        </section>
      )}
    </main>
  );
}
