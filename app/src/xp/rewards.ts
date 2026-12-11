import type { RoastLevel, Wrapped } from '../analytics/types';

/**
 * Rewards: a level, XP and badges. Every badge fires from a real number in the user's
 * data, and its stat line says which number. "Scroll" is never claimed: we only see
 * page visits, so the doomscroll badge counts pages, and says so.
 */
export interface Badge {
  id: string; name: string; emoji: string; kind: 'good' | 'guilty'; xp: number;
  stat: string; line: [gentle: string, sarcastic: string, savage: string];
}
export interface Rewards {
  xp: number; level: number; title: string; nextAt: number; prevAt: number;
  badges: Badge[];
  /** 0..1 share of "building" visits against "chaos" visits. Our reading of the categories. */
  meter: { productive: number; chaos: number; ratio: number } | null;
  /** Social + video pages per active day. Pages, not scrolling. */
  doom: { perDay: number; pages: number } | null;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const n = (x: number) => Math.round(x).toLocaleString('en-GB');
const sh = (w: Wrapped, c: string) => w.features.share[c] ?? 0;
const catVisits = (w: Wrapped, c: string) => w.categories.find((x) => x.category === c)?.visits ?? 0;

const TITLES: [number, string][] = [
  [1, 'Tourist'], [5, 'Casual Clicker'], [10, 'Regular'], [16, 'Power Browser'], [23, 'Tab Commander'],
  [30, 'Terminally Online'], [38, 'Final Boss of Tabs'], [48, 'Legend of the Back Button'],
];
const xpFor = (level: number) => Math.round(18 * (level - 1) ** 2.05);
export const lineAt = (b: Badge, level: RoastLevel) => b.line[level === 'gentle' ? 0 : level === 'sarcastic' ? 1 : 2];

export function rewardsFor(w: Wrapped): Rewards {
  const f = w.features;
  const B: Badge[] = [];
  const add = (b: Badge, when: boolean) => { if (when) B.push(b); };
  const early = w.visits ? w.hourTotals.slice(5, 9).reduce((a, b) => a + b, 0) / w.visits : 0;
  const social = catVisits(w, 'Social'), video = catVisits(w, 'Entertainment');

  // ---- good
  add({ id: 'deepwork', name: 'Deep Work Mode', emoji: '🧠', kind: 'good', xp: 120, stat: `${pct(sh(w, 'Productivity'))} of visits were work tools`,
    line: ['You actually got things done. Respect.', 'Look at you, using the internet for work. Weird flex, but okay.', 'Productive? On the internet? Suspicious, but fine.'] }, sh(w, 'Productivity') >= 0.16);
  add({ id: 'learner', name: 'Lifelong Learner', emoji: '📚', kind: 'good', xp: 100, stat: `${pct(sh(w, 'Education'))} of visits were learning sites`,
    line: ['Your brain is clearly on a growth plan.', 'So many lessons. So few applied.', 'A library card with commitment issues.'] }, sh(w, 'Education') >= 0.1);
  add({ id: 'explorer', name: 'Explorer', emoji: '🧭', kind: 'good', xp: 90, stat: `${n(w.newSites)} new sites discovered`,
    line: ['Curiosity looks good on you.', 'You treat the internet like an all-you-can-eat buffet.', 'You click everything. Like, everything.'] }, w.newSites >= 20);
  add({ id: 'earlybird', name: 'Early Bird', emoji: '🌅', kind: 'good', xp: 80, stat: `${pct(early)} of visits between 5am and 9am`,
    line: ['Up early and already curious.', 'Who opens tabs before breakfast? You, apparently.', 'Even your alarm is tired of you.'] }, early >= 0.12);
  add({ id: 'streak', name: 'Streak Master', emoji: '🔥', kind: 'good', xp: 110, stat: `Online ${w.activeDays} of ${w.daysCovered} days`,
    line: ['Consistency is your superpower.', 'Your attendance record beats your gym record.', 'You have never missed a day. Of the internet, that is.'] }, (w.consistency ?? 0) >= 70 && w.daysCovered >= 14);
  add({ id: 'builder', name: 'Builder Brain', emoji: '🛠️', kind: 'good', xp: 100, stat: `${pct(sh(w, 'Tech & AI') + sh(w, 'Design & Creativity'))} of visits on tech and design`,
    line: ['You make things. That is rare.', 'Half your history is tutorials for things you will totally finish.', 'So many tools, so many unfinished side projects.'] }, sh(w, 'Tech & AI') + sh(w, 'Design & Creativity') >= 0.25);
  add({ id: 'loyal', name: 'Ride or Die', emoji: '🤝', kind: 'good', xp: 60, stat: `${pct(f.topSiteShare)} of visits went to one site`,
    line: ['You know what you like.', 'You and one website: a love story.', 'That site should be paying you rent.'] }, f.topSiteShare >= 0.2);

  // ---- guilty
  add({ id: 'doom', name: 'Doomscroller', emoji: '🌀', kind: 'guilty', xp: 70, stat: `${n(social)} pages on social sites`,
    line: ['You like staying in the loop.', `${n(social)} social pages. The feed misses you already.`, `${n(social)} social pages. Your thumb has a gym membership.`] }, sh(w, 'Social') >= 0.18);
  add({ id: 'binge', name: 'Binge Mode', emoji: '🍿', kind: 'guilty', xp: 70, stat: `${n(video)} pages of video and streaming`,
    line: ['You enjoy a good watch.', '"Just one more episode" is your love language.', 'Autoplay is doing more cardio than you.'] }, sh(w, 'Entertainment') >= 0.18);
  add({ id: 'nightowl', name: 'Night Owl', emoji: '🦉', kind: 'guilty', xp: 80, stat: `${pct(f.night)} of visits between midnight and 5am`,
    line: ['Your best ideas come at night.', 'Your bedtime is a rumour.', 'Sleep has filed a missing-person report.'] }, f.night >= 0.08 && f.nightDays >= 3);
  add({ id: 'tabs', name: 'Tab Hoarder', emoji: '🗂️', kind: 'guilty', xp: 60, stat: `${f.avgDistinctPerSession.toFixed(1)} different sites per sitting`,
    line: ['You like having options.', 'Your tabs have tabs.', 'Closing a tab is apparently a personal failure.'] }, f.avgDistinctPerSession >= 5);
  add({ id: 'procrastinator', name: 'Professional Procrastinator', emoji: '⏳', kind: 'guilty', xp: 90, stat: `${f.prodToDistraction} work sittings drifted into fun`,
    line: ['Breaks are part of the process.', 'Opened a work tab. Ended up somewhere else. Classic.', `${f.prodToDistraction} times you "just quickly checked" something.`] }, f.prodToDistraction >= 5);
  add({ id: 'boomerang', name: 'Boomerang', emoji: '🪃', kind: 'guilty', xp: 50, stat: `${pct(f.revisitRatio)} of visits went straight back to a site`,
    line: ['You like to double-check.', 'Did anything change in the last 90 seconds? Better check.', 'Refresh is not a personality. Yet here we are.'] }, f.revisitRatio >= 0.25);
  add({ id: 'cart', name: 'Cart Commitment Issues', emoji: '🛒', kind: 'guilty', xp: 60, stat: `${f.distinct['Shopping'] ?? 0} shopping sites browsed`,
    line: ['Careful shopper.', 'You compare prices like it is an Olympic sport.', 'Your wishlist has a wishlist.'] }, (f.distinct['Shopping'] ?? 0) >= 6);
  add({ id: 'diver', name: 'Rabbit Hole Diver', emoji: '🕳️', kind: 'guilty', xp: 80, stat: w.longestRabbitHole ? `${w.longestRabbitHole.hops} pages in one deep dive` : '',
    line: ['You follow your curiosity all the way.', 'You went in for one thing. You came out a different person.', 'Someone call a search party.'] }, (w.longestRabbitHole?.hops ?? 0) >= 15);
  add({ id: 'gamer', name: 'Gamer Mode', emoji: '🎮', kind: 'guilty', xp: 60, stat: `${pct(sh(w, 'Gaming'))} of visits on gaming sites`,
    line: ['Play hard, rest well.', '"One more match." Sure.', 'Your K/D ratio is better than your sleep ratio.'] }, sh(w, 'Gaming') >= 0.08);
  add({ id: 'news', name: 'Refresh Champion', emoji: '📰', kind: 'guilty', xp: 50, stat: `${pct(sh(w, 'News'))} of visits on news and scores`,
    line: ['You like to stay informed.', 'You refresh the news like it owes you money.', 'The headlines are tired of you.'] }, sh(w, 'News') >= 0.12);
  add({ id: 'algo', name: "The Algorithm's Favourite", emoji: '🎯', kind: 'guilty', xp: 70, stat: w.niches?.top[0] ? `${pct(w.niches.top[0].share)} of what you watched was ${w.niches.top[0].label}` : '',
    line: ['You know your niche.', 'The algorithm has you completely figured out.', 'The algorithm does not even try anymore. It knows.'] }, (w.niches?.top[0]?.share ?? 0) >= 0.3);
  add({ id: 'weekend', name: 'Weekend Main Character', emoji: '🕶️', kind: 'guilty', xp: 40, stat: 'Your busiest day is on the weekend',
    line: ['Weekends are for you.', 'Weekdays are for work. Weekends are for the tabs.', 'Five days of pretending, two days of the real you.'] }, w.peakWeekday !== null && w.peakWeekday >= 5);

  const base = w.visits / 12 + w.uniqueSites * 3 + w.activeDays * 6 + w.newSites * 2;
  const xp = Math.round(base + B.reduce((a, b) => a + b.xp, 0));
  let level = 1;
  while (xpFor(level + 1) <= xp && level < 99) level++;
  const title = [...TITLES].reverse().find(([l]) => level >= l)![1];

  const prod = ['Productivity', 'Education', 'Tech & AI', 'Business & Finance', 'Design & Creativity'].reduce((a, c) => a + catVisits(w, c), 0);
  const chaos = ['Social', 'Entertainment', 'Gaming', 'Shopping'].reduce((a, c) => a + catVisits(w, c), 0);
  const meter = prod + chaos >= 40 ? { productive: prod, chaos, ratio: prod / (prod + chaos) } : null;
  const doomPages = social + video;
  const doom = w.activeDays >= 3 && doomPages >= 30 ? { pages: doomPages, perDay: doomPages / w.activeDays } : null;

  // good first, then guilty, each by XP
  B.sort((a, b) => (a.kind === b.kind ? b.xp - a.xp : a.kind === 'good' ? -1 : 1));
  return { xp, level, title, nextAt: xpFor(level + 1), prevAt: xpFor(level), badges: B, meter, doom };
}
