# Roast engine — how WebWrapped decides what to say

Everything the app says about you is computed on your computer from stored visits (site name + time). Nothing is sent anywhere, and no AI model is involved.

## Principles
1. **Every number is real.** Each line is a template that only fires when its data condition is true, and every figure in it is read from your own data. Never invent a statistic to make a joke land.
2. **Say nothing rather than guess.** Thin data means fewer insights, awards and cards, not padded ones.
3. **Never sensitive.** No health, religion, politics or sexuality, at any intensity. Health-related sites are auto-classified Private and removed before any analysis. Tests assert banned words never appear.
4. **Tease patterns, never people.** Jokes target habits (tabs, midnight browsing, procrastination), not identity, appearance or ability.
5. **Honest labelling.** Each insight is tagged *Real numbers*, *Our interpretation* or *Just for laughs*.
6. **Site names stay on screen.** Share cards hide them unless you switch that on for the Favourites card.

## Pipeline
visits → drop excluded + Private → `Features` (shares, night, sittings, rabbit holes, discovery…) → `personalityFor` (15 weighted archetypes, hybrids) → `awardsFor` (15 fixed rules) → `generateInsights` (rules × roast level) → `interestsFor` (recurring / rising / new / faded, ambitions as interpretations) → optional age "internet era".

## Roast levels
Each rule has three wordings (gentle, sarcastic, savage). Savage is still affectionate. Variety: at most 3 insights per mode (Roaster, Detective, Hype Friend, Unlicensed Therapist, Plot Twister), 12 total, one line per rule so jokes never repeat.

## Thresholds (examples)
Personality: 7 active days and 300 visits. Curiosity, consistency, most awards: 14 days. Rabbit hole: 15+ minutes, 5+ sites, 60%+ one category. Sitting: 10-minute gap. Main Character Energy: top match ≥ 75/100. Full rules are listed on the in-app Awards page.

## Adding a line
Add a rule in `src/analytics/roast.ts` with a unique id, a `when` guard, and three variants using only values from `Wrapped`. Run `npx vitest run` — the sensitive-word and no-leak tests must stay green.
