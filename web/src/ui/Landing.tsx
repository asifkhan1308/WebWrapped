import { useState } from 'react';
import { DEFS } from '@core/analytics/personality';
import type { Wrapped } from '@core/analytics/types';
import { Card, PALETTES, Preview, type CardType } from '../share/Cards';
import { C } from '../theme';
import { In, Shape } from './bits';
import { Support } from './Support';

const TABS = [
  { k: 'chrome', t: 'Chrome', steps: [
    'Go to takeout.google.com and sign in.',
    'Click “Deselect all”, then tick only Chrome. Under “All Chrome data included”, keep just History.',
    'Click Next, then Create export. Google emails you when it is ready, often within minutes.',
    'Download the .zip and drop it here as it is. No need to unzip.',
  ], note: 'Takeout includes history synced to your Google account. If Chrome sync was off, it may be short or empty.' },
  { k: 'mac', t: 'Safari on Mac', steps: [
    'Open Safari and choose File, then Export Browsing Data to File.',
    'Tick History only, and pick your profile.',
    'Save the .zip and drop it here.',
  ], note: 'Needs macOS 15.2 or later.' },
  { k: 'iphone', t: 'Safari on iPhone', steps: [
    'Open Settings, then Apps, then Safari, then Export.',
    'Choose History and save the file to Files.',
    'Send it to your computer and drop it here, or open this page on your phone and pick it from Files.',
  ], note: 'Needs iOS 18.2 or later.' },
  { k: 'ext', t: 'WebWrapped extension', steps: [
    'Open WebWrapped from your Chrome toolbar and go to Settings.',
    'Click “Export for the website”.',
    'Drop the downloaded file here.',
  ], note: 'The export already holds only site names and times.' },
  { k: 'csv', t: 'Any CSV', steps: [
    'Make a CSV file with a header row containing url and timestamp columns.',
    'Times can be ISO dates (2026-11-20T14:30:00Z) or numbers in seconds, milliseconds or microseconds.',
    'Drop it here.',
  ], note: 'Firefox has no built-in export yet. A history-export add-on that writes CSV works.' },
];

/** The extension build hosted on this site (public/downloads). Update both when shipping a new version. */
const EXT_ZIP = { href: './downloads/webwrapped-chrome-2.2.0.zip', version: '2.2.0', size: '1.3 MB' };

const REVEALS = ['curiouschaos', 'midnight', 'futurechaser', 'hoarder', 'rabbithole', 'tabcollector'].map((id) => DEFS.find((d) => d.id === id)!).filter(Boolean);
const REVEAL_BG = [C.pink, C.blue, C.lime, C.tang, C.yellow, C.purple];
const REVEAL_FG = [C.ink, '#fff', C.ink, C.ink, C.ink, '#fff'];
const TICKER = ['Your browser has a second shift', 'Your curiosity has commitment issues', 'Your interests have no niche. They have a guest list', 'Your tabs have tabs', 'Your search history deserves its own documentary', 'Some websites were just a phase'];

export function Landing({ sample, hasSaved, onStart, onSample, onResume, onForget }: { sample: Wrapped; hasSaved: boolean; onStart: () => void; onSample: () => void; onResume: () => void; onForget: () => void }) {
  const [tab, setTab] = useState('chrome');
  const t = TABS.find((x) => x.k === tab)!;
  const cta = 'inline-flex items-center justify-center rounded-full px-7 py-4 font-display text-lg font-black tracking-tight';
  const examples: { type: CardType; pal: number; rot: string }[] = [{ type: 'personality', pal: 0, rot: '-6deg' }, { type: 'award', pal: 1, rot: '4deg' }, { type: 'interest', pal: 2, rot: '-2deg' }];
  const opts = { nickname: false, numbers: true, siteNames: false, award: 0, roast: 0 };

  return (
    <div>
      <nav className="sticky top-0 z-30 border-b border-white/10 bg-ink/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-8">
          <a href="#top" className="rounded-full bg-purple px-4 py-1.5 font-display text-sm font-black" style={{ fontStretch: '125%' }}>WebWrapped</a>
          <div className="hidden gap-6 text-sm text-white/70 md:flex"><a href="#how">How it works</a><a href="#get-file">Get your file</a><a href="#privacy">Privacy</a><a href="#faq">Questions</a><a href="#support" className="font-bold text-pink">Support ♥</a></div>
          <button onClick={onStart} className="rounded-full bg-lime px-4 py-2 text-sm font-bold text-ink">Unwrap mine</button>
        </div>
      </nav>

      {hasSaved && (
        <div className="bg-yellow text-ink"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <p className="font-semibold">Your saved Wrapped is still in this browser.</p>
          <div className="flex gap-2"><button onClick={onResume} className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-lime">Open it</button><button onClick={onForget} className="rounded-full bg-black/10 px-4 py-2 text-sm font-bold">Delete it</button></div>
        </div></div>
      )}

      <header id="top" className="relative overflow-hidden bg-purple">
        <Shape kind="rings" color={C.pink} className="spin absolute -left-24 -top-24 w-72 opacity-80" />
        <Shape kind="dots" color={C.yellow} className="drift absolute bottom-10 left-[38%] hidden w-28 lg:block" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:py-20">
          <div>
            <h1 className="display text-[clamp(56px,10.5vw,148px)]">
              <In from="slam" className="block">YOUR</In>
              <In d={1} from="slam" className="block">INTERNET</In>
              <In d={2} from="slam" className="block">HAS A</In>
              <In d={3} from="slam" className="block"><span className="blk bg-lime text-ink">PLOT.</span></In>
            </h1>
            <In d={5}><p className="mt-7 max-w-lg text-xl font-semibold sm:text-2xl">Your browser knows what you&apos;ve been up to. Let&apos;s talk.</p></In>
            <In d={6}><p className="mt-3 max-w-lg text-white/80">Drop in your browsing history and watch a playable roast show about your internet life: pick how hard we go, play along, turn the sound up. It all happens inside your browser. Nothing is uploaded.</p></In>
            <In d={7} className="mt-8 flex flex-wrap gap-3">
              <button onClick={onStart} className={`${cta} bg-lime text-ink`}>UNWRAP MY INTERNET</button>
              <button onClick={onSample} className={`${cta} bg-ink text-white`}>▶ PLAY THE SAMPLE SHOW</button>
            </In>
          </div>
          <div className="relative mx-auto grid w-full max-w-[600px] grid-cols-3 items-center" aria-label="Example share cards made from sample data">
            {examples.map((e, i) => (
              <In key={e.type} d={4 + i} from="scale" className={i === 1 ? 'z-10 -mx-6 scale-110' : 'relative'}>
                <div style={{ transform: `rotate(${e.rot})` }} className="shadow-2xl shadow-black/40"><Preview w={1080} h={1920} max={260}><Card w={sample} type={e.type} format="story" pal={PALETTES[e.pal]} opts={opts} /></Preview></div>
              </In>
            ))}
            <p className="col-span-3 mt-4 text-center text-xs text-white/70">Example cards made from sample data</p>
          </div>
        </div>
      </header>

      <div className="overflow-hidden bg-lime py-4 text-ink" aria-hidden>
        <div className="marquee flex w-max gap-10 whitespace-nowrap font-display text-2xl font-black" style={{ fontStretch: '125%' }}>
          {[...TICKER, ...TICKER].map((x, i) => <span key={i}>{x.toUpperCase()} ✦</span>)}
        </div>
      </div>

      <section id="show" className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-24">
        <h2 className="display max-w-5xl text-[clamp(36px,6vw,80px)]">IT&apos;S NOT A RECAP. <span className="blk bg-pink text-ink">IT&apos;S A ROAST SHOW.</span></h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['🔥', 'Pick your roast', 'Gentle, Sarcastic or Savage, chosen before the show starts. You get a taste from your own data first.', C.tang],
            ['🎮', 'Play along', 'Guess your #1 website. Guess your peak hour. Hold the button to reveal your internet alter ego.', C.yellow],
            ['🎧', 'Music and sound', 'A beat that builds through the show, plus rimshots, drumrolls and a very judgemental buzzer.', C.lime],
            ['🕵️', 'Hide your sites', 'Swap real names for roast names. Your favourite video site becomes “The Autoplay Abyss”.', C.pink],
            ['🏆', 'Level up', 'Earn XP and badges, good and guilty: Deep Work Mode, Night Owl, Doomscroller. Productivity vs chaos, settled.', '#1fd5ff'],
            ['🎯', 'Find your niche', '“On The Autoplay Abyss: 41% Blender tutorials.” Your algorithm, exposed. Titles are read in this tab and never kept.', C.purple],
          ].map(([e, h, b, c], i) => (
            <article key={h} className="rounded-[28px] p-6 text-ink" style={{ background: c, color: c === C.purple ? '#fff' : C.ink, transform: `rotate(${[-1, 1, -0.5, 0.8, -1.2, 0.6][i]}deg)` }}>
              <p className="text-5xl">{e}</p>
              <h3 className="display mt-3 text-[clamp(26px,3vw,36px)]">{h.toUpperCase()}</h3>
              <p className="mt-3 font-semibold">{b}</p>
            </article>
          ))}
        </div>
        <button onClick={onSample} className={`${cta} mt-10 bg-lime text-ink`}>▶ TRY IT WITH SAMPLE DATA (SOUND ON)</button>
      </section>

      <section id="habits" className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-8 sm:py-24 lg:grid-cols-2">
        <div>
          <h2 className="display text-[clamp(36px,6vw,80px)]">THEN IT HELPS YOU <span className="blk bg-lime text-ink">BREAK THE HABIT.</span></h2>
          <p className="mt-4 max-w-xl text-white/70">In the Chrome extension: Habits looks at your own last 30 days and suggests a daily cap for the sites that eat your day. Counted in page visits, not guessed minutes.</p>
          <ul className="mt-8 space-y-4">
            {[
              ['📉', 'Caps from your real usage', '“About 40 visits on a usual day. Cap it at 28?” One tap.'],
              ['🔥', 'Streaks', 'Days under every cap, right on the toolbar icon.'],
              ['🛑', 'Focus mode, if you want it', 'Block on cap, 25/50/90-minute sessions or a block list. Off until you turn it on.'],
              ['🫠', 'You can always cave', 'Hold for 3 seconds to get 5 minutes in. It counts your caves.'],
            ].map(([e, h, b]) => (
              <li key={h} className="flex gap-4"><span className="text-3xl">{e}</span><div><b className="text-lg">{h}</b><p className="text-white/70">{b}</p></div></li>
            ))}
          </ul>
          <a href="#extension" className={`${cta} mt-8 bg-white text-ink`}>GET THE EXTENSION</a>
        </div>
        <div aria-hidden className="relative mx-auto w-full max-w-md overflow-hidden rounded-[32px] p-8 text-center" style={{ background: 'radial-gradient(500px 300px at 20% 10%,#3a1060,transparent),radial-gradient(400px 260px at 90% 90%,#0b3a4a,transparent),#0e0e12', transform: 'rotate(1.5deg)' }}>
          <span className="inline-block rounded-full bg-[#2b3bff] px-3 py-1 text-xs font-bold">WebWrapped · daily cap</span>
          <p className="display mt-5 text-[clamp(44px,5vw,72px)] leading-none" style={{ background: 'linear-gradient(110deg,#c8ff1f,#ff3d9a,#7a2bff,#1fd5ff)', WebkitBackgroundClip: 'text', color: 'transparent' }}>CAUGHT<br />YOU.</p>
          <p className="mt-5 text-white/85">29 visits to The Autoplay Abyss today. Your cap was 28. Past you set it. Present you is negotiating.</p>
          <p className="mt-3 text-sm text-white/50">You caved 2 times this week.</p>
          <div className="mx-auto mt-6 max-w-xs rounded-full bg-lime py-3 font-display font-black text-ink">CLOSE THIS TAB</div>
          <div className="mx-auto mt-3 max-w-xs rounded-full bg-white/10 py-3 text-sm font-bold text-white/80">Hold to let me in for 5 minutes</div>
          <p className="mt-4 text-[11px] text-white/40">Example screen</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-24">
        <h2 className="display max-w-4xl text-[clamp(36px,6vw,80px)]">FIFTEEN WAYS TO BE ONLINE. WHICH ONE ARE YOU?</h2>
        <p className="mt-4 max-w-2xl text-white/70">Your personality comes from published rules about your habits, and sometimes it&apos;s a mix: 45% Creative Chaos, 35% Future Chaser, 20% Midnight Philosopher. Six of the fifteen:</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {REVEALS.map((d, i) => (
            <article key={d.id} className="flex min-h-56 flex-col justify-between rounded-[28px] p-6" style={{ background: REVEAL_BG[i], color: REVEAL_FG[i], transform: `rotate(${[-1.5, 1, -0.5, 1.5, -1, 0.5][i]}deg)` }}>
              <p className="display text-[clamp(28px,3.2vw,40px)]">{d.name.toUpperCase()}</p>
              <p className="mt-6 text-lg font-semibold">{d.tagline}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="how" className="bg-paper text-ink">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-24">
          <h2 className="display text-[clamp(36px,6vw,80px)]">THREE STEPS. NO ACCOUNT.</h2>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {[['Export your history', 'Your browser can save its history as a file. It takes a few clicks; instructions are below.', C.pink], ['Drop it here', 'The file is read in this tab. We keep site names, times and a niche tag, and throw away everything else.', C.lime], ['Pick a roast level and play', 'Thirteen slides, three mini-games, music, and any slide becomes a story image. Real site names only if you choose.', C.yellow]].map(([h, b, c], i) => (
              <li key={h} className="relative overflow-hidden rounded-[28px] bg-ink p-7 text-white">
                <span className="display-n text-7xl" style={{ color: c }}>{i + 1}</span>
                <h3 className="display-n mt-3 text-3xl">{h}</h3>
                <p className="mt-3 text-white/75">{b}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="get-file" className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-24">
        <h2 className="display text-[clamp(36px,6vw,80px)]">GET YOUR HISTORY FILE.</h2>
        <p className="mt-4 max-w-2xl text-white/70">A website can&apos;t read your browser history by itself, and we won&apos;t pretend it can. Export it once, then drop the file in.</p>
        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Browser">
          {TABS.map((x) => <button key={x.k} role="tab" aria-selected={tab === x.k} onClick={() => setTab(x.k)} className={`rounded-full px-5 py-2.5 font-bold ${tab === x.k ? 'bg-lime text-ink' : 'bg-white/10'}`}>{x.t}</button>)}
        </div>
        <div role="tabpanel" className="mt-6 grid gap-6 rounded-[32px] bg-white/5 p-6 sm:p-10 lg:grid-cols-[1.4fr_1fr]">
          <ol className="space-y-4">
            {t.steps.map((s, i) => <li key={s} className="flex gap-4"><span className="display-n grid h-10 w-10 shrink-0 place-items-center rounded-full bg-purple text-lg">{i + 1}</span><p className="pt-1.5 text-lg">{s}</p></li>)}
          </ol>
          <div className="flex flex-col justify-between gap-6 rounded-3xl bg-ink p-6">
            {t.k === 'ext' && (
              <div id="extension" className="rounded-2xl bg-white/5 p-5">
                <p className="font-bold">Don&apos;t have the extension yet?</p>
                <a href={EXT_ZIP.href} download className="mt-3 inline-flex items-center gap-2 rounded-full bg-purple px-5 py-3 font-bold text-white">↓ Download WebWrapped {EXT_ZIP.version}</a>
                <p className="mt-2 text-xs text-white/50">For Chrome · .zip · {EXT_ZIP.size}</p>
                <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-white/75">
                  <li>Unzip the file into a folder.</li>
                  <li>Open <span className="font-mono text-white">chrome://extensions</span> and switch on Developer mode.</li>
                  <li>Click “Load unpacked” and pick that folder.</li>
                </ol>
                <p className="mt-3 text-xs text-white/50">It will be on the Chrome Web Store soon, for a one-click install.</p>
              </div>
            )}
            <p className="text-white/75">{t.note}</p>
            <button onClick={onStart} className={`${cta} bg-lime text-ink`}>I HAVE MY FILE</button>
          </div>
        </div>
      </section>

      <section id="privacy" className="bg-blue">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-24">
          <h2 className="display text-[clamp(36px,6vw,80px)]">YOUR HISTORY NEVER LEAVES THIS TAB.</h2>
          <p className="mt-4 max-w-2xl text-lg">There is no server that sees your data, no account, no tracking and no AI reading your history. The page is set up so it can&apos;t send your data anywhere, and you can check: open your browser&apos;s developer tools and watch the Network tab while you import.</p>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <div className="rounded-[28px] bg-ink p-7"><h3 className="display-n text-3xl text-lime">We use</h3><ul className="mt-4 space-y-2 text-white/85"><li>The site name, like figma.com</li><li>When you visited, and how you got there</li><li>Optional: a nickname, an age range and sites to leave out</li></ul></div>
            <div className="rounded-[28px] bg-yellow p-7 text-ink"><h3 className="display-n text-3xl">We never keep</h3><ul className="mt-4 space-y-2"><li>Full web addresses or search terms</li><li>Page titles or page content. Titles are read once in this tab to spot your niche, then dropped.</li><li>The file you dropped in</li><li>Anything about health, religion, politics or sexuality. Health sites are left out entirely.</li></ul></div>
          </div>
          <p className="mt-6 max-w-2xl">By default everything is forgotten when you close the tab. You can choose to keep your Wrapped in this browser, and delete it any time.</p>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-4xl px-4 py-16 sm:px-8 sm:py-24">
        <h2 className="display text-[clamp(36px,6vw,80px)]">QUESTIONS.</h2>
        <div className="mt-8 divide-y divide-white/15">
          {[
            ['Is this made by Spotify?', 'No. WebWrapped is an independent project inspired by the idea of a yearly recap. It is not affiliated with Spotify or Google.'],
            ['Does it know how long I spent on each site?', 'No. History files record visits, not time, so we count visits and never pretend they are hours.'],
            ['Are the personality types real psychology?', 'No. They are playful readings of your habits from fixed, published rules. Every line is labelled as real numbers, our interpretation, or just for laughs.'],
            ['What if my file is small?', 'You get a shorter story. Some slides need at least a week or two of browsing, and we skip them rather than guess.'],
            ['Can I keep a site out of it?', 'Yes. After you drop your file, add any site to leave out and it is never counted or shown.'],
            ['Is it free?', 'Yes, completely. There are no ads and no paid features. If you enjoyed it, you can leave a tip by UPI at the bottom of this page.'],
            ['Does it work on my phone?', 'Watching your Wrapped and making cards works on phones. Exporting history is easiest on a computer.'],
          ].map(([q, a]) => (
            <details key={q} className="group py-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-xl font-black sm:text-2xl" style={{ fontStretch: '110%' }}>{q}<span className="text-lime transition-transform group-open:rotate-45">+</span></summary><p className="mt-3 max-w-2xl text-white/75">{a}</p></details>
          ))}
        </div>
      </section>

      <Support />

      <footer className="bg-lime text-ink">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-8">
          <p className="display text-[clamp(44px,8vw,112px)]">THAT&apos;S YOUR INTERNET.<br /><span className="blk bg-ink text-lime">THAT&apos;S YOUR PLOT.</span></p>
          <div className="mt-8 flex flex-wrap gap-3"><button onClick={onStart} className={`${cta} bg-ink text-lime`}>UNWRAP MY INTERNET</button><button onClick={onSample} className={`${cta} bg-white/50`}>SEE A SAMPLE</button></div>
          <div className="mt-14 flex flex-wrap justify-between gap-4 border-t border-ink/20 pt-6 text-sm">
            <p>WebWrapped · Your internet has a plot.</p>
            <p>Not affiliated with Spotify or Google. <a href="#privacy" className="underline">How your data is handled</a> · <a href="#support" className="underline">Support the project</a> · <a href="./privacy.html" className="underline">Extension privacy policy</a></p>
          </div>
        </div>
      </footer>
    </div>
  );
}
