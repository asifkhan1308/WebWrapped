import { label } from '../categories/catalogue';
import type { RoastLevel, Wrapped } from '../analytics/types';
import type { Rewards } from './rewards';

/**
 * All of the story's writing, by roast level. Lines that quote a number read it from the
 * user's data; lines that don't are jokes. Nothing here may touch health, religion,
 * politics, sexuality or appearance.
 */
export type L3 = [gentle: string, sarcastic: string, savage: string];
export const at = (l: L3, level: RoastLevel) => l[level === 'gentle' ? 0 : level === 'sarcastic' ? 1 : 2];
export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const fmt = (x: number) => Math.round(x).toLocaleString('en-GB');
export const hourName = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? 'AM' : 'PM'}`;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const LEVELS: { id: RoastLevel; name: string; emoji: string; blurb: string }[] = [
  { id: 'gentle', name: 'Gentle', emoji: '🧸', blurb: 'Kind, with a wink' },
  { id: 'sarcastic', name: 'Sarcastic', emoji: '😏', blurb: 'Your funny friend' },
  { id: 'savage', name: 'Savage', emoji: '🔥', blurb: 'Blunt. Never cruel.' },
];

export const intro = (w: Wrapped): L3[] => [
  [`Hi${w.nickname ? ` ${w.nickname}` : ''}.`, `Hi${w.nickname ? ` ${w.nickname}` : ''}.`, `Well, well, well${w.nickname ? `, ${w.nickname}` : ''}.`],
  ['We looked at your internet.', 'We read your history.', 'We read your history.'],
  [`All ${fmt(w.visits)} pages of it.`, `All ${fmt(w.visits)} pages. Every. Single. One.`, `All ${fmt(w.visits)} pages. We need a minute.`],
  ["LET'S CELEBRATE.", "LET'S TALK.", 'SIT DOWN.'],
];

export const numbersQuip = (w: Wrapped): L3 => {
  const perDay = w.visits / Math.max(1, w.activeDays);
  return [`About ${fmt(perDay)} pages a day. Curious mind.`,
    `About ${fmt(perDay)} pages a day. Are we okay?`,
    `${fmt(perDay)} pages a day. Your browser needs a holiday more than you do.`];
};
export const sitesQuip = (w: Wrapped): L3 => [`${fmt(w.uniqueSites)} different websites. You get around.`,
  `${fmt(w.uniqueSites)} different websites. Your curiosity has commitment issues.`,
  `${fmt(w.uniqueSites)} websites and you still say "there's nothing to do online".`];

export const guessRight: L3 = ['You know yourself. Lovely.', 'Correct. Self-awareness: unlocked.', 'Correct. At least you admit it.'];
export const guessWrong: L3 = ['Not quite! Here is the real one.', "Wrong. You don't even know your own habits.", 'Wrong. Denial is strong with this one.'];

export const topQuip = (share: number): L3 => share >= 0.25
  ? [`${pct(share)} of your visits. A true favourite.`, `${pct(share)} of your visits. That's not a habit, that's a relationship.`, `${pct(share)} of your visits. That site should be paying you rent.`]
  : [`${pct(share)} of your visits. Your number one.`, `${pct(share)} of your visits. Loyal, but not obsessed. Allegedly.`, `${pct(share)} of your visits. We see you. Every day.`];

export const GENRE: Record<string, L3> = {
  Social: ['You love staying connected.', 'Your friends know you are online. They can see the green dot.', 'The feed is your landlord now.'],
  Entertainment: ['You know how to unwind.', 'Apparently, this is your personality now.', 'Autoplay has more control over your life than you do.'],
  Gaming: ['Play is important.', 'One more match. Famous last words.', 'Touch grass? You touch triggers.'],
  'Tech & AI': ['Always on the cutting edge.', "You're not curious about the future. You're trying to get early access.", 'You have tried every AI tool. Your to-do list remains undone.'],
  Education: ['A curious mind.', 'You came for one fact. You stayed for the footnotes.', 'All this learning and still Googling the same thing twice.'],
  News: ['You like to stay informed.', "You don't follow the news. You refresh it.", 'You know what happened everywhere except in your own inbox.'],
  Shopping: ['A careful shopper.', 'Window shopping, but make it a full-time job.', 'Your cart has seen more commitment than your plans.'],
  Productivity: ['Getting things done.', 'Your to-do list has its own to-do list.', 'Organising your work so hard you never do it.'],
  'Business & Finance': ['Building something.', "Someone's building an empire. Or at least reading about one.", 'Refreshing the charts will not make them green.'],
  'Design & Creativity': ['A creative soul.', 'Your imagination clearly has an unlimited subscription.', '400 references saved. 0 projects finished.'],
  Travel: ['Wanderlust looks good on you.', 'Your body is at home. Your tabs are on holiday.', 'You have planned 12 trips and taken none.'],
  Lifestyle: ['You enjoy the good things.', 'Recipes, routines and reasons to order in anyway.', 'You save recipes like you will ever cook.'],
  Other: ['A taste all your own.', 'Your internet is too weird to categorise. We respect it.', 'Even our robot gave up sorting you.'],
};

export const peakQuip = (h: number): L3 => h < 5
  ? ['The quiet hours are your hours.', 'The world was sleeping. You were researching.', 'Nothing good happens online after 2am. You are the exception? No.']
  : h < 9 ? ['An early riser.', 'Early bird. Earlier tabs.', 'Online before your coffee. That is a cry for help.']
    : h < 13 ? ['Mornings are your thing.', 'Morning person? Your browser is.', 'Peak focus hours, spent on tabs. Iconic.']
      : h < 18 ? ['Peak hours, peak you.', 'Office hours. Interesting what "work" means to you.', 'Your boss would love to see this chart.']
        : ['Evenings are for you.', `The night shift starts at ${hourName(h)}.`, `${hourName(h)}: when your self-control clocks out.`];

export const guessHourLine = (diff: number): L3 => diff === 0
  ? ['Spot on!', 'Nailed it. Suspiciously accurate.', 'Exactly right. So you KNOW. And you keep doing it.']
  : diff <= 2 ? [`Close! Off by ${diff} hour${diff > 1 ? 's' : ''}.`, `Off by ${diff}. Close, but your browser knows you better.`, `Off by ${diff}. Lying to yourself, but only a little.`]
    : [`Off by ${diff} hours. Surprise!`, `Off by ${diff} hours. Who are you, really?`, `Off by ${diff} hours. You have no idea what you do online. Wow.`];

export const holeQuip = (hops: number, cat: string): L3 => [`${hops} pages of ${label(cat)} in one go. Curiosity in action.`,
  `${hops} pages deep into ${label(cat)}. No question left behind.`,
  `${hops} pages of ${label(cat)}. You went in for one thing and came out with a personality.`];

export const NICHE_QUIP: Record<string, L3> = {
  minecraft: ['A builder at heart.', 'More time building virtual houses than looking at real ones.', 'Your dream home is made of blocks. So is your schedule.'],
  shooters: ['Sharp reflexes.', 'Aim: perfect. Sleep schedule: missing.', 'Headshots on screen, no shots at a bedtime.'],
  openworld: ['You love a big world.', 'You have explored every map except your own neighbourhood.', 'Side quests over real quests. Every time.'],
  chess: ['A strategic mind.', 'Thinking twelve moves ahead, except about bedtime.', 'You blundered your queen and your evening.'],
  gaming: ['Gaming keeps you sharp.', 'Watching other people play games is still gaming. Sure.', 'Your controller has seen more of you than your friends.'],
  blender: ['A 3D artist in the making.', 'The donut tutorial is never really over, is it.', 'Render time: 4 hours. Life time: also going into renders.'],
  motion: ['Design is your playground.', 'Keyframes, curves and "just one more tweak".', 'You have watched more tutorials than you have finished projects.'],
  aitools: ['Living in the future.', 'You have tried every AI tool so you never have to do the thing.', 'You are not using AI. AI is using you.'],
  coding: ['A builder of things.', 'Tutorials watched: many. Side projects shipped: we will not ask.', 'You watched "learn X in 10 minutes" for 10 hours.'],
  techreview: ['You like to research before you buy.', 'Watching phone reviews for a phone you will not buy.', 'You know every spec of a laptop you cannot afford.'],
  photo: ['You have a good eye.', 'Cinematic B-roll of your coffee, probably.', 'Gear reviews: 40. Photos taken: 3.'],
  lofi: ['Focus music lover.', 'Lo-fi beats to study to. Studying optional.', 'The study music played. The studying did not.'],
  kpop: ['Great taste in music.', 'Your bias list is longer than your to-do list.', 'Stan culture, but make it a full-time job.'],
  bollywood: ['Music is your mood.', 'A soundtrack for every feeling. Mostly dramatic ones.', 'Your playlist has more drama than the films.'],
  music: ['Music is your mood.', 'Your life has a soundtrack and it is on repeat.', 'Same 12 songs. Again. And again.'],
  cricket: ['A true fan.', 'You refresh the score like it changes the result.', 'Cricket is a five-day sport and you watched all five.'],
  football: ['A true fan.', 'Transfer news is your daily newspaper.', 'You know the formation better than your own plans.'],
  sports: ['You love the game.', 'Highlights are your cardio.', 'Watching athletes train from the sofa. Inspiring.'],
  anime: ['A story lover.', 'One more episode, then sleep. Said every night.', 'You have watched 900 episodes and it is still "getting good".'],
  trailers: ['A film buff.', 'You watch trailers like they are the movie.', 'Ending explained? Your attention span needed it explained too.'],
  shows: ['You love a good series.', 'Seasons finished: many. Plans finished: few.', 'The "Are you still watching?" screen knows your name.'],
  comedy: ['Laughter keeps you going.', 'Your humour is 40% memes, 60% more memes.', 'You laughed at 300 videos and remember none of them.'],
  podcasts: ['A great listener.', 'Three-hour podcasts at 2x speed. Efficient procrastination.', 'You listened to experts talk for 40 hours and gave zero advice back.'],
  cooking: ['A foodie at heart.', 'Watched 50 recipes. Ordered in 49 times.', 'Your kitchen has seen fewer recipes than your history.'],
  fitness: ['Staying active.', 'Watching workouts counts as a warm-up, right?', 'Your workout history is mostly in your browser history.'],
  money: ['Financially curious.', 'Refreshing the chart will not make it go up.', 'You read about investing more than you invest.'],
  startups: ['A builder mindset.', 'Ten business ideas a day, zero LLCs.', 'Hustle content consumed: maximum. Hustle done: pending.'],
  selfimprove: ['Always improving.', 'Watching productivity videos instead of being productive. Classic.', '5am routine videos, watched at 2am.'],
  cars: ['A car enthusiast.', 'Dream garage: full. Real garage: one scooter.', 'You know the 0-60 of cars you will never sit in.'],
  travel: ['Wanderlust.', 'Travel vlogs: the cheapest holiday there is.', "You've been to 30 countries. On YouTube."],
  diy: ['Handy!', 'Restoration videos: very satisfying. Your own repairs: pending.', 'You watched someone fix it so you do not have to.'],
  science: ['A curious mind.', 'Black holes at 1am. Very normal.', 'You know how the universe ends but not where your keys are.'],
  history: ['A history buff.', 'You know more about ancient empires than your own week.', 'Historians in shambles. Your bedtime in ruins.'],
  asmr: ['Finding your calm.', 'Tapping sounds at full volume. Relaxing, apparently.', 'Paying attention to whispers, ignoring your alarms.'],
  fashion: ['You have style.', 'Outfit inspiration saved. Same hoodie worn.', 'Haul videos: many. Closet space: none.'],
  study: ['Studious!', 'The one-shot lecture became a ten-shot procrastination session.', 'You watched the crash course. The crash was real.'],
  languages: ['Learning something new.', 'The owl is watching. And judging.', 'Fluent in "lesson 1" of six languages.'],
  pets: ['Animals make everything better.', 'Cat videos: a valid lifestyle.', 'You have watched more pets than people.'],
  shorts: ['Quick and fun.', 'Shorts: short videos, long nights.', 'Your attention span just filed a complaint.'],
};

export const meterQuip = (ratio: number): L3 => ratio >= 0.6
  ? ['Mostly building. Impressive.', 'Productive? On the internet? Suspicious.', 'Too productive. We are checking for a second account.']
  : ratio >= 0.4 ? ['A healthy balance of work and play.', 'Perfectly balanced, as all tabs should be.', 'Half genius, half goblin. Respect.']
    : ['Rest and fun matter too.', 'Chaos is winning. Comfortably.', 'Productivity called. You let it go to voicemail.'];

/** Extra roasts for the rapid-fire round, all from real numbers. */
export function roastDeck(w: Wrapped, r: Rewards): L3[] {
  const f = w.features;
  const out: [number, L3][] = [];
  const push = (p: number, cond: boolean, l: () => L3) => { if (cond) out.push([p, l()]); };
  push(9, f.night >= 0.08, () => [`${pct(f.night)} of your visits came after midnight. Night thinker.`, `${pct(f.night)} of your visits after midnight. Your browser has a second shift.`, `${pct(f.night)} after midnight. Your sleep schedule left the chat.`]);
  push(8, f.avgDistinctPerSession >= 4, () => [`${f.avgDistinctPerSession.toFixed(1)} sites per sitting. A multitasker.`, `${f.avgDistinctPerSession.toFixed(1)} sites per sitting. Your tabs have tabs.`, `${f.avgDistinctPerSession.toFixed(1)} sites per sitting. Focus is a myth you heard about once.`]);
  push(8, f.prodToDistraction >= 3, () => [`${f.prodToDistraction} work sessions took a fun detour.`, `${f.prodToDistraction} times you opened work and ended up somewhere fun.`, `${f.prodToDistraction} work sessions hijacked. By you.`]);
  push(7, f.revisitRatio >= 0.2, () => [`${pct(f.revisitRatio)} of visits went back to check. Thorough.`, `${pct(f.revisitRatio)} of visits: back to the same site. Nothing changed. You checked anyway.`, `${pct(f.revisitRatio)} return trips. It is a website, not a fridge.`]);
  push(7, !!r.doom && r.doom.perDay >= 25, () => [`About ${fmt(r.doom!.perDay)} social and video pages a day.`, `${fmt(r.doom!.perDay)} feed and video pages a day. The algorithm says thanks.`, `${fmt(r.doom!.perDay)} feed pages a day. Your thumb deserves a pension.`]);
  push(6, w.newSites >= 15, () => [`${fmt(w.newSites)} new sites. Always exploring.`, `${fmt(w.newSites)} new sites. A tourist with no return ticket.`, `${fmt(w.newSites)} new sites and you still could not find the off button.`]);
  push(6, f.topSiteShare >= 0.18 && !!w.topSites[0], () => [`${pct(f.topSiteShare)} of visits to one place. Loyal.`, `${pct(f.topSiteShare)} of everything to one site. Get a room.`, `${pct(f.topSiteShare)} to one site. That is not loyalty, that is a hostage situation.`]);
  push(6, w.peakWeekday !== null, () => [`${DAYS[w.peakWeekday!]} is your busiest day online.`, `${DAYS[w.peakWeekday!]}: your official day of not doing what you should.`, `${DAYS[w.peakWeekday!]}s: the internet's favourite day to see you.`]);
  push(5, (f.distinct['Shopping'] ?? 0) >= 5, () => [`${f.distinct['Shopping']} shopping sites. Careful research.`, `${f.distinct['Shopping']} shopping sites. We can't see the receipts. Luckily for you.`, `${f.distinct['Shopping']} shopping sites. Your wallet is in witness protection.`]);
  push(5, !!w.niches?.top[0], () => { const t = w.niches!.top[0]; return [`Your top niche: ${t.label}.`, `${pct(t.share)} of what you watched: ${t.label}. The algorithm has you on speed dial.`, `${pct(t.share)} ${t.label}. The algorithm does not even try with you anymore.`]; });
  push(4, w.activeDays >= w.daysCovered * 0.85 && w.daysCovered >= 14, () => [`Online ${w.activeDays} of ${w.daysCovered} days.`, `${w.activeDays} of ${w.daysCovered} days online. Better attendance than school.`, `${w.activeDays} of ${w.daysCovered} days. Have you considered: outside?`]);
  push(4, r.level >= 20, () => [`Internet level ${r.level}.`, `Level ${r.level}. That is not a flex. Okay, it is a little bit.`, `Level ${r.level}. Your parents would be so confused.`]);
  return out.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}

export const personalityHype: L3 = ['Drumroll, please.', 'Your internet has a personality. Brace yourself.', 'We ran the numbers. It is not good. (It is very good.)'];
export const levelQuip = (r: Rewards): L3 => [`Level ${r.level}: ${r.title}. Well earned.`, `Level ${r.level}: ${r.title}. The internet is proud. Your screen time is not.`, `Level ${r.level}: ${r.title}. No refunds.`];
export const signOff: L3 = ['Thanks for letting us peek. Your internet has a plot.', 'That was your year in tabs. Share it before you reconsider.', 'That is your plot. Share it. Or burn it. We will not judge. (We already did.)'];
