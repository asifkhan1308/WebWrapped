import type { Rec } from './parse';

/**
 * A made-up person's 12 weeks of browsing, generated the same way every time.
 * Used only for "See a sample Wrapped" and the example cards, and always labelled as sample.
 */
export function sampleRecords(end = new Date('2026-12-04T23:00:00').getTime()): Rec[] {
  let s = 20261205;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const DAY = 86_400_000;
  const design = ['figma.com', 'behance.net', 'dribbble.com', 'pinterest.com', 'canva.com', 'artstation.com', 'awwwards.com', 'coolors.co', 'fonts.google.com'];
  const tech = ['github.com', 'chatgpt.com', 'claude.ai', 'stackoverflow.com', 'huggingface.co', 'vercel.com', 'theverge.com'];
  const fun = ['youtube.com', 'netflix.com', 'reddit.com', 'instagram.com', 'x.com', 'twitch.tv'];
  const work = ['notion.so', 'gmail.com', 'slack.com', 'linear.app', 'docs.google.com'];
  const learn = ['wikipedia.org', 'coursera.org', 'medium.com', 'khanacademy.org'];
  const shop = ['amazon.in', 'flipkart.com', 'myntra.com', 'ajio.com', 'nykaa.com', 'croma.com', 'meesho.com', 'tatacliq.com'];
  const travel = ['airbnb.com', 'booking.com', 'skyscanner.net', 'makemytrip.com', 'tripadvisor.com'];
  const out: Rec[] = [];
  const add = (site: string, ts: number) => out.push({ site, ts, transition: rnd() < 0.15 ? 'typed' : 'link', device: 'Sample laptop' });
  for (let d = 84; d >= 1; d--) {
    const day = end - d * DAY;
    const late = d < 21; // the plot twist: travel takes over in the last three weeks
    const sittings = 3 + Math.floor(rnd() * 4);
    for (let k = 0; k < sittings; k++) {
      const hour = pick([9, 10, 11, 14, 15, 16, 20, 21, 22, 23, 0, 1, 1, 2]);
      let t = day + hour * 3_600_000 + Math.floor(rnd() * 40) * 60_000;
      const pool = k === 0 ? work : pick([design, design, design, tech, tech, tech, fun, learn, shop, late ? travel : fun, late ? travel : design]);
      const n = pool === design && rnd() < 0.3 ? 14 : 3 + Math.floor(rnd() * 7); // some long creative rabbit holes
      for (let i = 0; i < n; i++) {
        add(i > 0 && rnd() < 0.25 ? pick(fun) : pick(pool), t);
        t += (1 + Math.floor(rnd() * 4)) * 60_000;
      }
      if (rnd() < 0.05) for (let i = 0; i < 16; i++) { add('wikipedia.org', t); t += 70_000; }
    }
    if (rnd() < 0.5) add(`indie-site-${d}.com`, day + 13 * 3_600_000);
  }
  // niche tags, from a fixed hash so the sample's numbers stay exactly the same
  const NICHE_MIX: Record<string, [string, number][]> = {
    'youtube.com': [['blender', 34], ['motion', 22], ['aitools', 14], ['cricket', 10], ['lofi', 10], ['comedy', 10]],
    'twitch.tv': [['shooters', 60], ['gaming', 40]],
    'instagram.com': [['motion', 50], ['comedy', 35], ['travel', 15]],
    'reddit.com': [['blender', 45], ['aitools', 35], ['comedy', 20]],
    'netflix.com': [['shows', 60], ['anime', 40]],
  };
  out.forEach((r, i) => {
    const mix = NICHE_MIX[r.site];
    if (!mix) return;
    let roll = Math.imul(i + 7, 2654435761) >>> 0;
    roll %= 100;
    for (const [id, w] of mix) { if (roll < w) { r.niche = id; break; } roll -= w; }
  });
  return out.sort((a, b) => a.ts - b.ts);
}
