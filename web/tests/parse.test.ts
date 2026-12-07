import { strToU8, zipSync } from 'fflate';
import { parseFile, toMs, ImportError } from '../src/import/parse';
import { sampleRecords } from '../src/import/sample';

const NOW = Date.UTC(2026, 11, 5);
const T = Date.UTC(2026, 10, 20, 14, 30);
const enc = (s: string) => new TextEncoder().encode(s);

describe('time formats', () => {
  it('reads every format browsers use', () => {
    expect(toMs(T * 1000, NOW)).toBe(T); // µs since 1970 (Takeout)
    expect(toMs(T * 1000 + 11_644_473_600_000_000, NOW)).toBe(T); // µs since 1601
    expect(toMs(T, NOW)).toBe(T);
    expect(toMs(T / 1000, NOW)).toBe(T);
    expect(toMs(T / 1000 - 978_307_200, NOW)).toBe(T); // Apple 2001 seconds
    expect(toMs('2026-11-20T14:30:00Z', NOW)).toBe(T);
    expect(toMs('1999-01-01', NOW)).toBeNull();
    expect(toMs(NOW + 10 * 86_400_000, NOW)).toBeNull();
  });
});

describe('Chrome Takeout', () => {
  const takeout = { 'Browser History': [
    { url: 'https://www.figma.com/file/secret-project?x=1', title: 'Secret project', time_usec: T * 1000, page_transition: 'LINK', client_id: 'A' },
    { url: 'chrome://settings', title: 'Settings', time_usec: T * 1000, client_id: 'A' },
    { url: 'https://mail.google.com/u/0', title: 'Inbox', time_usec: (T + 60_000) * 1000, page_transition: 'TYPED', client_id: 'B' },
  ] };
  it('keeps only site and time, drops titles and addresses', () => {
    const r = parseFile('BrowserHistory.json', enc(JSON.stringify(takeout)), NOW);
    expect(r.kind).toBe('Chrome (Google Takeout)');
    expect(r.records).toHaveLength(2);
    expect(r.skipped).toBe(1);
    expect(r.devices).toEqual({ A: 1, B: 1 });
    expect(JSON.stringify(r)).not.toMatch(/secret|Inbox|https?:/i);
    expect(r.records.map((x) => x.site)).toEqual(['figma.com', 'google.com']);
  });
  it('opens the Takeout zip and finds the history inside', () => {
    const zip = zipSync({ 'Takeout/Chrome/History.json': strToU8(JSON.stringify(takeout)), 'Takeout/archive_browser.html': strToU8('<html>') });
    expect(parseFile('takeout-2026.zip', zip, NOW).records).toHaveLength(2);
  });
});

describe('other sources', () => {
  it('reads a Safari-style History.json with seconds since 1970', () => {
    const safari = { metadata: { browser_name: 'Safari' }, history: [{ url: 'https://news.bbc.co.uk/x', title: 't', time_usec: T * 1000 }, { url: 'https://example.com', visit_time: T / 1000 }] };
    const r = parseFile('History.json', enc(JSON.stringify(safari)), NOW);
    expect(r.kind).toBe('Safari export');
    expect(r.records[0].site).toBe('bbc.co.uk');
  });
  it('reads the extension export', () => {
    const r = parseFile('webwrapped-export.json', enc(JSON.stringify({ format: 'webwrapped-export', version: 1, visits: [{ site: 'github.com', ts: T, transition: 'link' }] })), NOW);
    expect(r.kind).toBe('WebWrapped extension');
    expect(r.records[0]).toMatchObject({ site: 'github.com', ts: T });
  });
  it('reads CSV with quotes and ISO dates', () => {
    const csv = 'url,timestamp\n"https://www.youtube.com/watch?v=a,b",2026-11-20T14:30:00Z\nnot a url,2026-11-20\n';
    const r = parseFile('history.csv', enc(csv), NOW);
    expect(r.records).toEqual([{ site: 'youtube.com', ts: T, transition: 'link', device: 'This file' }]);
    expect(r.skipped).toBe(1);
  });
  it('explains what it expected when a file is wrong', () => {
    expect(() => parseFile('notes.txt', enc('hello'), NOW)).toThrow(ImportError);
    expect(() => parseFile('x.json', enc('{"a":1}'), NOW)).toThrow(/list of visits/);
    expect(() => parseFile('x.csv', enc('name,age\nA,3'), NOW)).toThrow(/url/);
  });
  it('de-duplicates repeated visits', () => {
    const one = { site: 'github.com', ts: T, transition: 'link' };
    const r = parseFile('e.json', enc(JSON.stringify({ format: 'webwrapped-export', visits: [one, one] })), NOW);
    expect(r.records).toHaveLength(1);
  });
});

it('sample data is deterministic and big enough for every slide', () => {
  const a = sampleRecords(), b = sampleRecords();
  expect(a).toEqual(b);
  expect(a.length).toBeGreaterThan(1000);
});
