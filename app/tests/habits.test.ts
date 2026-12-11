import { describe, expect, it } from 'vitest';
import { blockedNow, blockLines, DEFAULT_HABITS, matchBlocked, streak, suggestLimits, tidy, todayCounts, type Habits } from '../src/habits/habits';

const DAY = 86_400_000;
const NOW = new Date(2026, 11, 11, 15, 0).getTime();
const start = new Date(2026, 11, 11).getTime();
/** n visits to site on the day `daysAgo` before today, spread over the afternoon. */
const on = (site: string, daysAgo: number, n: number) => Array.from({ length: n }, (_, i) => ({ site, ts: start - daysAgo * DAY + 13 * 3600_000 + i * 1000 }));

describe('habits', () => {
  it('counts today only', () => {
    const c = todayCounts([...on('youtube.com', 0, 7), ...on('youtube.com', 1, 40)], NOW);
    expect(c.get('youtube.com')).toBe(7);
  });

  it('suggests caps only for distracting sites used often, from real averages', () => {
    const v = [] as { site: string; ts: number }[];
    for (let d = 1; d <= 20; d++) v.push(...on('youtube.com', d, 40), ...on('github.com', d, 50));
    for (let d = 1; d <= 3; d++) v.push(...on('instagram.com', d, 30)); // only 3 days: too few
    const s = suggestLimits(v, NOW);
    expect(s.map((x) => x.site)).toEqual(['youtube.com']);
    expect(s[0].avg).toBe(40);
    expect(s[0].suggested).toBe(28);
    expect(s[0].days).toBe(20);
    expect(suggestLimits(v, NOW, {}, ['youtube.com'])).toEqual([]);
  });

  it('ignores today when suggesting, so a busy morning does not move the number', () => {
    const v = [...Array.from({ length: 6 }, (_, i) => on('reddit.com', i + 1, 10)).flat(), ...on('reddit.com', 0, 500)];
    expect(suggestLimits(v, NOW)[0].avg).toBe(10);
  });

  it('streak counts days under every cap and resets on a bad day', () => {
    const limits = [{ site: 'youtube.com', max: 20, since: start - 10 * DAY }];
    const v = [...on('youtube.com', 0, 5), ...on('youtube.com', 1, 19), ...on('youtube.com', 2, 20), ...on('youtube.com', 3, 21), ...on('youtube.com', 4, 3)];
    expect(streak(v, limits, NOW)).toEqual({ days: 3, today: true });
    expect(streak([...v, ...on('youtube.com', 0, 30)], limits, NOW)).toEqual({ days: 2, today: false });
    expect(streak(v, [], NOW).days).toBe(0);
  });

  it('days before a cap existed do not break the streak', () => {
    const limits = [{ site: 'youtube.com', max: 5, since: start - 1 * DAY }];
    expect(streak([...on('youtube.com', 5, 100), ...on('youtube.com', 1, 2)], limits, NOW).days).toBe(2);
  });

  it('blocks on cap only when asked, and passes win', () => {
    const h: Habits = { ...DEFAULT_HABITS, limits: [{ site: 'youtube.com', max: 3, since: 0 }] };
    const c = new Map([['youtube.com', 3]]);
    expect(blockedNow(h, c, NOW).size).toBe(0);
    expect(blockedNow({ ...h, blockOnLimit: true }, c, NOW).get('youtube.com')).toBe('limit');
    expect(blockedNow({ ...h, blockOnLimit: true }, new Map([['youtube.com', 2]]), NOW).size).toBe(0);
    expect(blockedNow({ ...h, blockOnLimit: true, passes: { 'youtube.com': NOW + 1000 } }, c, NOW).size).toBe(0);
    expect(blockedNow({ ...h, blockOnLimit: true, passes: { 'youtube.com': NOW - 1 } }, c, NOW).size).toBe(1);
  });

  it('focus sessions end on time; block list always applies', () => {
    const h: Habits = { ...DEFAULT_HABITS, always: ['reddit.com'], focus: { until: NOW + 60_000, sites: ['x.com'], minutes: 25 } };
    expect([...blockedNow(h, new Map(), NOW).entries()]).toEqual([['reddit.com', 'always'], ['x.com', 'focus']]);
    expect([...blockedNow(h, new Map(), NOW + 120_000).keys()]).toEqual(['reddit.com']);
    expect(tidy(h, NOW + 120_000).focus).toBeNull();
  });

  it('matches subdomains but not look-alikes', () => {
    const b = new Map([['youtube.com', 'focus' as const]]);
    expect(matchBlocked('m.youtube.com', b)).toBe('youtube.com');
    expect(matchBlocked('youtube.com', b)).toBe('youtube.com');
    expect(matchBlocked('notyoutube.com', b)).toBeNull();
  });

  it('block copy uses real counts and never talks about time', () => {
    const l = blockLines('youtube.com', 'limit', 26, 2, 25);
    expect(l.body).toContain('26 visits');
    expect(l.body).toContain('25');
    expect(l.caved).toBe('You caved 2 times this week.');
    for (const s of Object.values(l)) expect(s).not.toMatch(/hour|minute|time spent/i);
  });
});
