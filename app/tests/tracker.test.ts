import { db } from '../src/db/db';
import { recordTick } from '../src/collector/tracker';

const T0 = new Date('2026-12-05T10:05:00').getTime();
beforeEach(async () => { await db.segments.clear(); });

describe('recordTick', () => {
  it('counts only active, focused, real-website minutes', async () => {
    expect(await recordTick({ now: T0, idle: 'idle', windowFocused: true, url: 'https://figma.com/x' })).toBe(false);
    expect(await recordTick({ now: T0, idle: 'active', windowFocused: false, url: 'https://figma.com/x' })).toBe(false);
    expect(await recordTick({ now: T0, idle: 'active', windowFocused: true, url: 'chrome://settings' })).toBe(false);
    expect(await recordTick({ now: T0, idle: 'locked', windowFocused: true, url: 'https://figma.com/x' })).toBe(false);
    expect(await db.segments.count()).toBe(0);
  });
  it('merges consecutive minutes on one site into one segment and splits on a site change', async () => {
    for (let i = 0; i < 3; i++) await recordTick({ now: T0 + i * 60_000, idle: 'active', windowFocused: true, url: 'https://www.figma.com/a' });
    await recordTick({ now: T0 + 3 * 60_000, idle: 'active', windowFocused: true, url: 'https://github.com/a' });
    const segs = await db.segments.toArray();
    expect(segs).toHaveLength(2);
    expect(segs[0].end - segs[0].start).toBe(3 * 60_000);
    expect(segs[0].site).toBe('figma.com');
  });
  it('never splits stored URL details and splits at hour boundaries', async () => {
    const edge = new Date('2026-12-05T11:00:00').getTime();
    await recordTick({ now: edge - 60_000, idle: 'active', windowFocused: true, url: 'https://figma.com/' });
    await recordTick({ now: edge + 60_000, idle: 'active', windowFocused: true, url: 'https://figma.com/' });
    expect(await db.segments.count()).toBe(2);
    expect(JSON.stringify(await db.segments.toArray())).not.toContain('http');
  });
});
