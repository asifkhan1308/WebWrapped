import { useState } from 'react';
import { C } from '../theme';
import { Shape } from './bits';
import { QR_PATH, QR_SIZE, UPI_ID, UPI_LINK, UPI_NAME } from './upi';

/** Amount buttons open the UPI app with the amount filled in (standard NPCI am/cu fields). */
const AMOUNTS: [string, number][] = [['A chai', 49], ['A coffee', 99], ['A late-night pizza slice', 199]];
const withAmount = (n: number) => `${UPI_LINK}&am=${n}.00&cu=INR&tn=${encodeURIComponent('WebWrapped support')}`;

export function QR({ size = 260 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox={`-3 -3 ${QR_SIZE + 6} ${QR_SIZE + 6}`} role="img" aria-label={`UPI QR code for ${UPI_ID}`} shapeRendering="crispEdges">
      <rect x="-3" y="-3" width={QR_SIZE + 6} height={QR_SIZE + 6} fill="#fff" />
      <path d={QR_PATH} fill={C.ink} />
    </svg>
  );
}

export function Support() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(UPI_ID); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked: the ID is on screen to copy by hand */ }
  };
  return (
    <section id="support" className="relative scroll-mt-16 overflow-hidden bg-pink text-ink">
      <Shape kind="burst" color={C.yellow} className="spin absolute -right-20 -top-20 hidden w-72 sm:block" />
      <Shape kind="dots" color={C.ink} className="drift absolute bottom-8 right-8 hidden w-24 opacity-80 lg:block" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="inline-block rounded-full bg-ink px-4 py-1.5 text-sm font-bold tracking-wide text-pink">SUPPORT WEBWRAPPED</p>
          <h2 className="display mt-5 text-[clamp(40px,6.5vw,88px)]">KEEP THE PLOT GOING.</h2>
          <p className="mt-5 max-w-xl text-lg font-semibold">WebWrapped is free, with no ads, no accounts and no tracking. It&apos;s made by one person, so tips keep it running and help pay for what comes next.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {AMOUNTS.map(([what, n]) => (
              <a key={n} href={withAmount(n)} className="rounded-full bg-ink px-5 py-3 font-bold text-white transition-transform hover:-translate-y-0.5">
                {what} <span className="text-lime">₹{n}</span>
              </a>
            ))}
            <a href={UPI_LINK} className="rounded-full bg-white/60 px-5 py-3 font-bold">Any amount</a>
          </div>
          <p className="mt-4 max-w-xl text-sm">These buttons open your UPI app on a phone. On a computer, scan the code with your phone instead. Tips are optional and unlock nothing: everyone gets the same Wrapped.</p>
        </div>
        <div className="mx-auto w-full max-w-sm rotate-2 rounded-[32px] bg-white p-6 text-center shadow-2xl shadow-ink/30">
          <div className="mx-auto w-fit rounded-2xl ring-4 ring-ink"><QR size={256} /></div>
          <p className="mt-4 font-display text-xl font-black sm:text-2xl" style={{ fontStretch: '115%' }}>Scan with any UPI app</p>
          <p className="mt-1 text-sm text-ink/70">Paying {UPI_NAME}</p>
          <button onClick={copy} className="mt-4 inline-flex max-w-full items-center gap-2 rounded-full bg-paper px-4 py-2 text-sm font-bold">
            <span className="truncate">{UPI_ID}</span><span className="shrink-0 rounded-full bg-ink px-2.5 py-0.5 text-xs text-lime">{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <p className="mt-3 text-xs text-ink/60">UPI works for payments from India.</p>
        </div>
      </div>
    </section>
  );
}
