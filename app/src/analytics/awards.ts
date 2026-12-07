import type { Award, Features } from './types';

interface Def {
  id: string; name: string; glyph: string; colour: string;
  rule: string; minData: string;
  test: (f: Features) => boolean;
  desc: (f: Features) => string;
}
const sh = (f: Features, ...cs: string[]) => cs.reduce((a, c) => a + (f.share[c] ?? 0), 0);
const pct = (x: number) => `${Math.round(x * 100)}%`;
const enough = (f: Features, days = 14, visits = 200) => f.activeDays >= days && f.total >= visits;

export const AWARD_DEFS: Def[] = [
  { id: 'tabcollector', name: 'The Tab Collector Award', glyph: '🗂', colour: '#7FD6FF',
    rule: 'Average of 6+ different sites per sitting.', minData: '14 active days, 200 visits',
    test: (f) => enough(f) && f.sessions >= 30 && f.avgDistinctPerSession >= 6,
    desc: (f) => `${f.avgDistinctPerSession.toFixed(1)} different sites per sitting. Closing a tab is apparently a personal failure.` },
  { id: 'procrastinator', name: 'The Professional Procrastinator Award', glyph: '⏳', colour: '#FF8AD8',
    rule: '15+ sittings that began with a productivity site and drifted to entertainment, gaming or social.', minData: '14 active days, 200 visits',
    test: (f) => enough(f) && f.prodToDistraction >= 15,
    desc: (f) => `${f.prodToDistraction} times you opened a work tool and ended up somewhere more fun. Productivity remains unavailable.` },
  { id: 'fbi', name: 'The FBI Intern Award', glyph: '🕵️', colour: '#0E0E12',
    rule: 'One day with 40+ different sites visited.', minData: '14 active days',
    test: (f) => f.activeDays >= 14 && f.maxSitesInDay >= 40,
    desc: (f) => `${f.maxSitesInDay} different sites in a single day. Whatever you were investigating, you were thorough.` },
  { id: 'wikipedia', name: 'The Wikipedia Survivor Award', glyph: '📚', colour: '#F5F5F5',
    rule: 'A single sitting with 15+ Wikipedia visits.', minData: '7 active days',
    test: (f) => f.activeDays >= 7 && f.wikiMaxSession >= 15,
    desc: (f) => `${f.wikiMaxSession} Wikipedia pages in one sitting. You went in for one fact and came back changed.` },
  { id: 'ceo', name: 'The Future CEO Award', glyph: '📈', colour: '#22C55E',
    rule: 'Business & finance plus productivity at 25%+ of visits, with 20%+ of browsing in evenings and weekends.', minData: '14 active days, 200 visits',
    test: (f) => enough(f) && sh(f, 'Business & Finance', 'Productivity') >= 0.25 && f.offHours >= 0.2,
    desc: (f) => `${pct(sh(f, 'Business & Finance', 'Productivity'))} of your browsing was business and productivity. Something is being built.` },
  { id: 'sleep', name: 'The Sleep Is Optional Award', glyph: '🌙', colour: '#2B3BFF',
    rule: '10%+ of visits between midnight and 5am, across 8+ different nights.', minData: '14 active days, 200 visits',
    test: (f) => enough(f) && f.night >= 0.1 && f.nightDays >= 8,
    desc: (f) => `${pct(f.night)} of your visits happened after midnight, on ${f.nightDays} different nights. Sleep filed a complaint.` },
  { id: 'chaos', name: 'The Creative Chaos Award', glyph: '🎨', colour: '#FF4F3A',
    rule: '12+ different creative sites and 15%+ of visits in design & creativity.', minData: '14 active days, 200 visits',
    test: (f) => enough(f) && (f.distinct['Design & Creativity'] ?? 0) >= 12 && sh(f, 'Design & Creativity') >= 0.15,
    desc: (f) => `${f.distinct['Design & Creativity']} creative sites, ${pct(sh(f, 'Design & Creativity'))} of your visits. It is chaos, but make it art.` },
  { id: 'window', name: 'The Digital Window Shopper Award', glyph: '🛍', colour: '#FFB020',
    rule: '60+ shopping visits across 12+ different shopping sites. (We cannot see purchases.)', minData: '14 active days',
    test: (f) => f.activeDays >= 14 && sh(f, 'Shopping') * f.total >= 60 && (f.distinct['Shopping'] ?? 0) >= 12,
    desc: (f) => `${f.distinct['Shopping']} different shopping sites. Thorough research. Whether anything was bought is between you and your bank.` },
  { id: 'intern', name: 'The Unpaid Research Intern Award', glyph: '🔬', colour: '#7FD6FF',
    rule: 'Learning, tech and news at 40%+ of visits.', minData: '14 active days, 200 visits',
    test: (f) => enough(f) && sh(f, 'Education', 'Tech & AI', 'News') >= 0.4,
    desc: (f) => `${pct(sh(f, 'Education', 'Tech & AI', 'News'))} of your visits were learning, tech or news. Unpaid, but the dedication is real.` },
  { id: 'rabbithole', name: 'The Rabbit Hole Resident Award', glyph: '🕳', colour: '#D7FF3D',
    rule: '3+ rabbit holes (15+ minutes, 5+ sites, one topic).', minData: '14 active days',
    test: (f) => f.activeDays >= 14 && f.rabbitPerWeek * (f.daysCovered / 7) >= 3,
    desc: (f) => `${Math.round(f.rabbitPerWeek * (f.daysCovered / 7))} full rabbit holes, the longest ${f.longestHops} pages deep. You live here now.` },
  { id: 'overthinker', name: 'The Certified Overthinker Award', glyph: '🌀', colour: '#FF8AD8',
    rule: '35%+ of visits bounce back to a site you had just visited.', minData: '14 active days, 300 visits',
    test: (f) => enough(f, 14, 300) && f.revisitRatio >= 0.35,
    desc: (f) => `${pct(f.revisitRatio)} of your visits went straight back to somewhere you had just been. Deep breaths.` },
  { id: 'academic', name: 'The Accidental Academic Award', glyph: '🎓', colour: '#7FD6FF',
    rule: '15%+ of visits to learning sites, spread over 8+ different sites.', minData: '14 active days, 200 visits',
    test: (f) => enough(f) && sh(f, 'Education') >= 0.15 && (f.distinct['Education'] ?? 0) >= 8,
    desc: (f) => `${f.distinct['Education']} different learning sites. Nobody assigned this. You just kept going.` },
  { id: 'hoarder', name: 'The Inspiration Hoarder Award', glyph: '📌', colour: '#F472B6',
    rule: '15+ different creative sites and 10%+ of visits in design & creativity.', minData: '14 active days, 200 visits',
    test: (f) => enough(f) && (f.distinct['Design & Creativity'] ?? 0) >= 15 && sh(f, 'Design & Creativity') >= 0.1,
    desc: (f) => `${f.distinct['Design & Creativity']} places of inspiration. The unfinished projects would like a word.` },
  { id: 'online', name: 'The Chronically Online Award', glyph: '📡', colour: '#FF4F3A',
    rule: 'Active on 90%+ of days, averaging 30+ visits a day.', minData: '28 days covered',
    test: (f) => f.daysCovered >= 28 && f.activeDays / f.daysCovered >= 0.9 && f.total / f.activeDays >= 30,
    desc: (f) => `Active ${f.activeDays} of ${f.daysCovered} days, about ${Math.round(f.total / f.activeDays)} visits a day. Touch grass? Optional.` },
  { id: 'main', name: 'The Main Character Energy Award', glyph: '⭐', colour: '#D7FF3D',
    rule: 'One browsing personality scores 75%+, a clear, unmistakable profile.', minData: 'Personality unlocked',
    test: () => false, // decided in compute with the personality score
    desc: () => 'Your browsing has a clear identity. Main character energy, confirmed by maths.' },
];

export function awardsFor(f: Features, topScore: number): Award[] {
  return AWARD_DEFS.filter((d) => (d.id === 'main' ? topScore >= 0.75 : d.test(f))).map((d) => ({
    id: d.id, name: d.name, rule: d.rule, minData: d.minData, glyph: d.glyph, colour: d.colour, description: d.desc(f),
  }));
}
