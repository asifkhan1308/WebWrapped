import { label, type Category } from '../categories/catalogue';
import type { Insight, Kind, Mode, RoastLevel, Wrapped } from './types';

type W = Omit<Wrapped, 'insights' | 'interests' | 'age'>;
interface Rule {
  id: string; mode: Mode; kind: Kind; priority: number;
  when: (w: W) => boolean;
  say: (w: W) => [gentle: string, sarcastic: string, savage: string];
}
const pct = (x: number) => `${Math.round(x * 100)}%`;
const n = (x: number) => x.toLocaleString('en-GB');
const sh = (w: W, c: string) => w.features.share[c] ?? 0;
const top = (w: W) => w.categories[0];
const hrName = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? 'am' : 'pm'}`;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/**
 * The roast engine. Every line is a template that only fires when its data condition is
 * true, and every number in it is read from the user's own data. Nothing here may touch
 * health, religion, politics, sexuality or any other sensitive trait, and Private-group
 * sites never reach this module.
 */
const RULES: Rule[] = [
  { id: 'night', mode: 'roaster', kind: 'joke', priority: 9,
    when: (w) => w.features.night >= 0.08 && w.features.nightDays >= 5,
    say: (w) => [`Some of your best thinking happens after midnight: ${pct(w.features.night)} of your visits. Rest counts too.`,
      `The world was asleep. Your search history was writing a thesis. (${pct(w.features.night)} of visits between midnight and 5am.)`,
      `${pct(w.features.night)} of your visits landed between midnight and 5am. Sleep has filed a missing-person report.`] },
  { id: 'consistent', mode: 'hype', kind: 'joke', priority: 8,
    when: (w) => w.consistency !== null && w.consistency >= 50 && w.daysCovered >= 14,
    say: (w) => [`You showed up on ${w.activeDays} of ${w.daysCovered} days. That is real consistency.`,
      `You showed up for your favourite websites more consistently than most people show up for the gym. (${w.activeDays} of ${w.daysCovered} days.)`,
      `${w.activeDays} of ${w.daysCovered} days online. The gym wishes it had your attendance record.`] },
  { id: 'explorer', mode: 'detective', kind: 'stat', priority: 8,
    when: (w) => w.newSites >= 10,
    say: (w) => [`You discovered ${n(w.newSites)} new sites. Curiosity looks good on you.`,
      `${n(w.newSites)} brand-new sites discovered. You have the browsing habits of a tourist with no return ticket.`,
      `${n(w.newSites)} new sites and not one of them is a fix for your bookmark bar.`] },
  { id: 'hole', mode: 'detective', kind: 'stat', priority: 9,
    when: (w) => !!w.longestRabbitHole,
    say: (w) => [`Your longest deep dive: ${w.longestRabbitHole!.hops} pages of ${label(w.longestRabbitHole!.category)}. Following curiosity is a skill.`,
      `One sitting, ${w.longestRabbitHole!.hops} pages, all ${label(w.longestRabbitHole!.category)}. No question left behind.`,
      `${w.longestRabbitHole!.minutes} minutes and ${w.longestRabbitHole!.hops} pages down one ${label(w.longestRabbitHole!.category)} hole. We have questions.`] },
  { id: 'tabs', mode: 'roaster', kind: 'joke', priority: 6,
    when: (w) => w.features.avgDistinctPerSession >= 5 && w.features.sessions >= 30,
    say: (w) => [`About ${w.features.avgDistinctPerSession.toFixed(1)} different sites per sitting. You like to compare notes.`,
      `${w.features.avgDistinctPerSession.toFixed(1)} different sites per sitting. Your tabs have tabs.`,
      `${w.features.avgDistinctPerSession.toFixed(1)} sites a sitting. Closing a tab is clearly a personal failure.`] },
  { id: 'shop', mode: 'roaster', kind: 'joke', priority: 6,
    when: (w) => (w.features.distinct['Shopping'] ?? 0) >= 8,
    say: (w) => [`You browsed ${w.features.distinct['Shopping']} different shopping sites. Careful research.`,
      `${w.features.distinct['Shopping']} shopping sites visited. We cannot see what you bought, only how thorough you were.`,
      `${w.features.distinct['Shopping']} shopping sites compared. We can't see the receipts, but the research is exhausting.`] },
  { id: 'learn', mode: 'hype', kind: 'interpretation', priority: 7,
    when: (w) => sh(w, 'Education') >= 0.12,
    say: (w) => [`${pct(sh(w, 'Education'))} of your visits were learning sites. Learning never goes out of style.`,
      `${pct(sh(w, 'Education'))} learning sites. You collect knowledge like Pokémon. Application pending.`,
      `${pct(sh(w, 'Education'))} of your visits were to learn things. Now try the part where you use them.`] },
  { id: 'creative', mode: 'hype', kind: 'interpretation', priority: 7,
    when: (w) => sh(w, 'Design & Creativity') >= 0.15,
    say: (w) => [`${pct(sh(w, 'Design & Creativity'))} of your visits were creative sites. There is a lot of making in you.`,
      `${pct(sh(w, 'Design & Creativity'))} creative sites. Your inspiration folder is thriving. Your unfinished projects send their regards.`,
      `${pct(sh(w, 'Design & Creativity'))} of your browsing is inspiration. The shipping part is waiting patiently.`] },
  { id: 'procrastinate', mode: 'roaster', kind: 'joke', priority: 8,
    when: (w) => w.features.prodToDistraction >= 8,
    say: (w) => [`${w.features.prodToDistraction} times a work session wandered off somewhere fun. Breaks are human.`,
      `${w.features.prodToDistraction} sittings started with a work tool and drifted to fun. Productivity itself remains unavailable.`,
      `${w.features.prodToDistraction} times you opened a work tool and ended up somewhere else. Impressive commitment to the bit.`] },
  { id: 'relationship', mode: 'roaster', kind: 'stat', priority: 7,
    when: (w) => w.features.topSiteShare >= 0.2,
    say: (w) => [`${pct(w.features.topSiteShare)} of your visits went to ${w.topSites[0].domain}. A true favourite.`,
      `${pct(w.features.topSiteShare)} of everything went to ${w.topSites[0].domain}. That is not a favourite, that is a relationship.`,
      `${pct(w.features.topSiteShare)} of your internet is ${w.topSites[0].domain}. The other sites feel neglected.`] },
  { id: 'genre', mode: 'roaster', kind: 'stat', priority: 6,
    when: (w) => !!top(w) && top(w).share >= 0.3,
    say: (w) => [`${label(top(w).category)} led your internet at ${pct(top(w).share)} of categorised visits.`,
      `${label(top(w).category)} was ${pct(top(w).share)} of your categorised visits. Variety is a suggestion, apparently.`,
      `${pct(top(w).share)} ${label(top(w).category)}. Have you considered a second hobby?`] },
  { id: 'busyday', mode: 'detective', kind: 'stat', priority: 5,
    when: (w) => w.features.maxSitesInDay >= 30,
    say: (w) => [`Your busiest day touched ${w.features.maxSitesInDay} different sites. A big research day.`,
      `${w.features.maxSitesInDay} different sites in one day. Somebody was on a mission.`,
      `${w.features.maxSitesInDay} sites in a single day. We hope the mission was worth it.`] },
  { id: 'wholesome', mode: 'therapist', kind: 'interpretation', priority: 7,
    when: (w) => w.features.diversity >= 0.5 && w.features.effective >= 30,
    say: () => ['Behind all those different sites is someone who keeps trying to understand the world. Keep that.',
      'Behind all those random sites is someone who keeps trying to understand the world. Keep that.',
      'Your browsing is a mess, but it is the curious kind of mess. Keep that.'] },
  { id: 'backforth', mode: 'therapist', kind: 'interpretation', priority: 6,
    when: (w) => w.features.revisitRatio >= 0.25,
    say: (w) => [`${pct(w.features.revisitRatio)} of visits went back to a site you had just been on. Weighing options is wise.`,
      `${pct(w.features.revisitRatio)} of your visits bounced back to the same site. Deciding is allowed. Playfully speaking.`,
      `${pct(w.features.revisitRatio)} bounced right back to where you just were. Pick one. We believe in you.`] },
  { id: 'weekend', mode: 'therapist', kind: 'interpretation', priority: 4,
    when: (w) => w.peakWeekday !== null && w.peakWeekday >= 5,
    say: (w) => [`Your busiest day was ${DAYS[w.peakWeekday!]}. Weekends are for wandering.`,
      `${DAYS[w.peakWeekday!]} was your busiest day. Rest days, but make them tabs.`,
      `Your busiest day was ${DAYS[w.peakWeekday!]}. Rest day, but the browser clocked in anyway.`] },
  { id: 'peakhour', mode: 'twister', kind: 'stat', priority: 6,
    when: (w) => w.peakHour !== null,
    say: (w) => [`Your busiest hour was ${hrName(w.peakHour!)}.`,
      `Peak hour: ${hrName(w.peakHour!)}. Your brain clocked out. Your browser didn't.`,
      `${hrName(w.peakHour!)} is when you browse hardest. Bold choice.`] },
  { id: 'unexpected', mode: 'twister', kind: 'stat', priority: 10,
    when: (w) => !!w.unexpected,
    say: (w) => [`Lately ${label(w.unexpected!.category)} jumped to ${pct(w.unexpected!.recent)} of your visits, up from ${pct(w.unexpected!.normal)}. Something new is pulling you in.`,
      `Plot twist: ${label(w.unexpected!.category)} went from ${pct(w.unexpected!.normal)} to ${pct(w.unexpected!.recent)} of your visits lately.`,
      `We expected the usual. Then ${label(w.unexpected!.category)} went from ${pct(w.unexpected!.normal)} to ${pct(w.unexpected!.recent)}. Character development detected.`] },
  { id: 'riser', mode: 'twister', kind: 'stat', priority: 8,
    when: (w) => !!w.biggestRiser,
    say: (w) => [`${label(w.biggestRiser!.category)} grew from ${pct(w.biggestRiser!.from)} to ${pct(w.biggestRiser!.to)} of your categorised visits over this period.`,
      `${label(w.biggestRiser!.category)} rose from ${pct(w.biggestRiser!.from)} to ${pct(w.biggestRiser!.to)}. Character development detected.`,
      `${label(w.biggestRiser!.category)} went ${pct(w.biggestRiser!.from)} → ${pct(w.biggestRiser!.to)}. Someone has a new obsession.`] },
  { id: 'curious', mode: 'hype', kind: 'interpretation', priority: 8,
    when: (w) => w.curiosity !== null && w.curiosity >= 55,
    say: (w) => [`A curiosity score of ${w.curiosity}. You keep asking questions. Never stop.`,
      `Curiosity score ${w.curiosity}. No question left behind, no Wikipedia rabbit hole escaped.`,
      `Curiosity score ${w.curiosity}. Your attention span has a lovely sense of direction: none.`] },
  { id: 'comfort', mode: 'roaster', kind: 'joke', priority: 5,
    when: (w) => w.curiosity !== null && w.curiosity < 30,
    say: (w) => [`Curiosity score ${w.curiosity}: you know what you like, and that is a strength.`,
      `Curiosity score ${w.curiosity}. You found your corner of the internet and you are not leaving.`,
      `Curiosity score ${w.curiosity}. Comfort zone: occupied, furnished, and locked from the inside.`] },
  { id: 'creativetech', mode: 'detective', kind: 'interpretation', priority: 7,
    when: (w) => sh(w, 'Design & Creativity') >= 0.1 && sh(w, 'Tech & AI') >= 0.12,
    say: (w) => [`Design (${pct(sh(w, 'Design & Creativity'))}) plus technology (${pct(sh(w, 'Tech & AI'))}): you are building something creative.`,
      `Design ${pct(sh(w, 'Design & Creativity'))}, tech ${pct(sh(w, 'Tech & AI'))}. You are building a creative universe one tutorial at a time.`,
      `Design ${pct(sh(w, 'Design & Creativity'))} plus tech ${pct(sh(w, 'Tech & AI'))}. Impressive tutorial collection. Seen anything finished?`] },
  { id: 'learnrelax', mode: 'detective', kind: 'interpretation', priority: 5,
    when: (w) => sh(w, 'Education') >= 0.1 && sh(w, 'Entertainment') >= 0.1,
    say: (w) => [`Learning ${pct(sh(w, 'Education'))}, entertainment ${pct(sh(w, 'Entertainment'))}: a nice balance.`,
      `Learning ${pct(sh(w, 'Education'))} and entertainment ${pct(sh(w, 'Entertainment'))}. Study break or break from study? Unclear.`,
      `${pct(sh(w, 'Education'))} learning, ${pct(sh(w, 'Entertainment'))} entertainment. Which one is the "break"?`] },
  { id: 'numbers', mode: 'twister', kind: 'stat', priority: 4,
    when: (w) => w.visits >= 100,
    say: (w) => [`${n(w.visits)} pages across ${n(w.uniqueSites)} sites. Somewhere in there, you found what you were looking for.`,
      `${n(w.visits)} pages later... somewhere in there, you probably found what you were looking for.`,
      `${n(w.visits)} pages. We hope at least one of them was the answer.`] },
];

export function generateInsights(w: W, level: RoastLevel): Insight[] {
  const idx = level === 'gentle' ? 0 : level === 'sarcastic' ? 1 : 2;
  const fired = RULES.filter((r) => r.when(w)).sort((a, b) => b.priority - a.priority);
  const perMode = new Map<Mode, number>();
  const out: Insight[] = [];
  for (const r of fired) {
    const used = perMode.get(r.mode) ?? 0;
    if (used >= 3 || out.length >= 12) continue; // variety: no mode dominates, no wall of jokes
    perMode.set(r.mode, used + 1);
    out.push({ id: r.id, mode: r.mode, kind: r.kind, text: r.say(w)[idx] });
  }
  return out;
}

export const MODE_NAMES: Record<Mode, string> = {
  roaster: 'The Roaster', detective: 'The Detective', hype: 'The Hype Friend',
  therapist: 'The Unlicensed Therapist', twister: 'The Plot Twister',
};
export const KIND_LABEL: Record<Kind, string> = {
  stat: 'Real numbers', interpretation: 'Our interpretation', joke: 'Just for laughs',
};
export type { Category };
