import type { Archetype, Features, PersonalityResult, ScoreTerm } from './types';

const cap = (x: number) => Math.max(0, Math.min(1, x));
const pct = (x: number) => `${Math.round(x * 100)}%`;
const n1 = (x: number) => (Math.round(x * 10) / 10).toString();

interface Def extends Archetype {
  terms: (f: Features) => ScoreTerm[];
}
const sh = (f: Features, ...cs: string[]) => cs.reduce((a, c) => a + (f.share[c] ?? 0), 0);

/** Every archetype is a weighted sum of 0–1 terms (weights sum to 1). The same terms power the "Why you got this" panel. */
export const DEFS: Def[] = [
  { id: 'explorer', name: 'The Digital Explorer', tagline: 'You have the browsing habits of a tourist with no return ticket.',
    terms: (f) => [
      { w: 0.5, value: cap(f.discoveryRate / 25), text: `You found about ${n1(f.discoveryRate)} new sites a week` },
      { w: 0.3, value: cap(Math.log(Math.max(1, f.effective)) / Math.log(200)), text: `Your attention spread like ${Math.round(f.effective)} sites visited equally` },
      { w: 0.2, value: f.diversity, text: 'You wander across many kinds of site' }] },
  { id: 'researcher', name: 'The Deep Researcher', tagline: 'You do not skim. You dig.',
    terms: (f) => [
      { w: 0.4, value: cap(sh(f, 'Education', 'Tech & AI', 'News') / 0.5), text: `${pct(sh(f, 'Education', 'Tech & AI', 'News'))} of your visits were learning, tech or news` },
      { w: 0.35, value: cap(f.rabbitPerWeek / 3), text: `${n1(f.rabbitPerWeek)} rabbit holes a week` },
      { w: 0.25, value: cap(f.avgSession / 12), text: `About ${n1(f.avgSession)} pages per sitting` }] },
  { id: 'creativechaos', name: 'The Creative Chaos', tagline: 'Your browser looks like an unfinished Pinterest board with a business plan.',
    terms: (f) => [
      { w: 0.45, value: cap(sh(f, 'Design & Creativity') / 0.2), text: `${pct(sh(f, 'Design & Creativity'))} of your visits were design and creative sites` },
      { w: 0.3, value: cap((f.distinct['Design & Creativity'] ?? 0) / 12), text: `${f.distinct['Design & Creativity'] ?? 0} different creative sites` },
      { w: 0.25, value: f.diversity, text: 'Your creative side wanders across categories' }] },
  { id: 'entertainer', name: 'The Entertainment Junkie', tagline: 'Just one more episode. Probably.',
    terms: (f) => [
      { w: 0.7, value: cap((sh(f, 'Entertainment', 'Gaming') + 0.5 * sh(f, 'Social')) / 0.5), text: `${pct(sh(f, 'Entertainment'))} entertainment, ${pct(sh(f, 'Gaming'))} gaming, ${pct(sh(f, 'Social'))} social` },
      { w: 0.3, value: f.mediaShare, text: `${pct(f.mediaShare)} of your active time had sound playing`, time: true }] },
  { id: 'productivity', name: 'The Productivity Machine', tagline: 'Inbox zero is a lifestyle.',
    terms: (f) => [
      { w: 0.5, value: cap(sh(f, 'Productivity', 'Business & Finance') / 0.35), text: `${pct(sh(f, 'Productivity'))} productivity and ${pct(sh(f, 'Business & Finance'))} business` },
      { w: 0.3, value: f.workHours, text: `${pct(f.workHours)} of visits fell in weekday working hours` },
      { w: 0.2, value: f.consistency, text: 'You show up consistently' }] },
  { id: 'midnight', name: 'The Midnight Philosopher', tagline: 'Your body wanted sleep. Your search history wanted answers.',
    terms: (f) => [
      { w: 0.7, value: cap(f.night / 0.15), text: `${pct(f.night)} of your visits happened between midnight and 5am` },
      { w: 0.3, value: cap(f.nightDays / 15), text: `${f.nightDays} different nights with late browsing` }] },
  { id: 'curiouschaos', name: 'The Curious Chaos Machine', tagline: 'You came looking for one answer. You left with seventeen new questions.',
    terms: (f) => [
      { w: 0.4, value: cap(f.curiosity / 100), text: `Curiosity score ${f.curiosity}` },
      { w: 0.3, value: cap(f.rabbitPerWeek / 3), text: `${n1(f.rabbitPerWeek)} rabbit holes a week` },
      { w: 0.3, value: 1 - f.top5Share, text: `Your top 5 sites were only ${pct(f.top5Share)} of everything` }] },
  { id: 'futurechaser', name: 'The Future Chaser', tagline: "You're not just browsing the future. You're trying to get there before everyone else.",
    terms: (f) => [
      { w: 0.6, value: cap(sh(f, 'Tech & AI') / 0.3), text: `${pct(sh(f, 'Tech & AI'))} of your visits were technology and AI` },
      { w: 0.4, value: cap(f.techNew / 10), text: `${f.techNew} new tech sites discovered` }] },
  { id: 'collector', name: 'The Knowledge Collector', tagline: 'You collected knowledge like Pokémon. Actual application still pending.',
    terms: (f) => [
      { w: 0.5, value: cap(sh(f, 'Education') / 0.2), text: `${pct(sh(f, 'Education'))} of your visits were learning sites` },
      { w: 0.3, value: cap((f.distinct['Education'] ?? 0) / 15), text: `${f.distinct['Education'] ?? 0} different learning sites` },
      { w: 0.2, value: cap((f.distinct['News'] ?? 0) / 10), text: `${f.distinct['News'] ?? 0} different news sources` }] },
  { id: 'rabbithole', name: 'The Rabbit Hole Resident', tagline: 'No question left behind. No rabbit hole escaped.',
    terms: (f) => [
      { w: 0.6, value: cap(f.rabbitPerWeek / 3), text: `${n1(f.rabbitPerWeek)} rabbit holes a week` },
      { w: 0.4, value: cap(f.longestHops / 25), text: `Your longest dive was ${f.longestHops} pages` }] },
  { id: 'overthinker', name: 'The Professional Overthinker', tagline: 'You compared everything. Twice.',
    terms: (f) => [
      { w: 0.5, value: cap(f.revisitRatio / 0.4), text: `${pct(f.revisitRatio)} of visits bounced back to a site you had just been on` },
      { w: 0.3, value: cap(f.avgSession / 12), text: `Long sittings: about ${n1(f.avgSession)} pages each` },
      { w: 0.2, value: cap(sh(f, 'Shopping') / 0.2), text: `${pct(sh(f, 'Shopping'))} of visits were shopping sites` }] },
  { id: 'tabcollector', name: 'The Tab Collector', tagline: 'You want to understand the future. First, understand your open tabs.',
    terms: (f) => [
      { w: 0.7, value: cap(f.avgDistinctPerSession / 6), text: `${n1(f.avgDistinctPerSession)} different sites per sitting` },
      { w: 0.3, value: cap(f.maxSitesInDay / 40), text: `Your busiest day touched ${f.maxSitesInDay} different sites` }] },
  { id: 'academic', name: 'The Accidental Academic', tagline: 'You came for a quick fact. You stayed for the footnotes.',
    terms: (f) => [
      { w: 0.6, value: cap(sh(f, 'Education') / 0.15), text: `${pct(sh(f, 'Education'))} of your visits were learning sites` },
      { w: 0.4, value: 1 - cap(sh(f, 'Productivity', 'Business & Finance') / 0.3), text: 'You learn for the love of it, not for a work tool' }] },
  { id: 'entrepreneur', name: 'The Digital Entrepreneur', tagline: 'Something tells us the side project is getting serious.',
    terms: (f) => [
      { w: 0.5, value: cap(sh(f, 'Business & Finance') / 0.25), text: `${pct(sh(f, 'Business & Finance'))} of your visits were business and finance` },
      { w: 0.3, value: cap(sh(f, 'Productivity') / 0.2), text: `${pct(sh(f, 'Productivity'))} productivity tools` },
      { w: 0.2, value: f.offHours, text: `${pct(f.offHours)} of visits happened evenings and weekends` }] },
  { id: 'hoarder', name: 'The Inspiration Hoarder', tagline: 'Your inspiration folder is thriving. Your unfinished projects send their regards.',
    terms: (f) => [
      { w: 0.5, value: cap((f.distinct['Design & Creativity'] ?? 0) / 15), text: `${f.distinct['Design & Creativity'] ?? 0} different creative sites` },
      { w: 0.3, value: cap((sh(f, 'Design & Creativity') + sh(f, 'Social')) / 0.3), text: 'Lots of design and social browsing' },
      { w: 0.2, value: cap(sh(f, 'Design & Creativity') / 0.1), text: `${pct(sh(f, 'Design & Creativity'))} of visits were creative sites` }] },
];

export function personalityFor(f: Features, activeDays: number, total: number): PersonalityResult {
  const progress = Math.min(1, Math.min(activeDays / 7, total / 300));
  const scored = DEFS.map((d) => {
    // Without active-time data, time-based terms are dropped and the rest rescaled so weights still sum to 1.
    const all = d.terms(f);
    const kept = f.hasTime ? all : all.filter((t) => !t.time);
    const wsum = kept.reduce((a, t) => a + t.w, 0) || 1;
    const terms = kept.map((t) => ({ ...t, w: t.w / wsum }));
    return { d, terms, score: terms.reduce((a, t) => a + t.w * t.value, 0) };
  }).sort((a, b) => b.score - a.score);
  const scores = scored.map((s) => ({ archetype: { id: s.d.id, name: s.d.name, tagline: s.d.tagline }, score: s.score }));
  if (progress < 1) return { status: 'forming', progress, mix: [], scores, why: [] };

  const [a, b, c] = scored;
  let picks = [a];
  if (a.score - b.score <= 0.2 && b.score / (a.score || 1) >= 0.65) {
    picks = [a, b];
    if (c && c.score / (a.score || 1) >= 0.65 && a.score - c.score <= 0.3) picks = [a, b, c];
  }
  const sum = picks.reduce((x, p) => x + p.score, 0) || 1;
  let pcts = picks.map((p) => Math.round(((p.score / sum) * 100) / 5) * 5);
  pcts[0] += 100 - pcts.reduce((x, y) => x + y, 0); // keep the total at exactly 100
  const mix = picks.map((p, i) => ({ archetype: { id: p.d.id, name: p.d.name, tagline: p.d.tagline }, pct: pcts[i] }));
  const why = [...a.terms].sort((x, y) => y.w * y.value - x.w * x.value).slice(0, 3).map((t) => t.text);
  return { status: 'ready', progress, mix, scores, why };
}
