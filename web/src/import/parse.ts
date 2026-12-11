import { unzipSync, strFromU8 } from 'fflate';
import { siteFromUrl } from '@core/shared/domain';

import { categorise } from '@core/categories/catalogue';
import { isNicheId, nicheOf } from '@core/analytics/niches';

/** What survives parsing: the site name, the time, and a niche id from the title. Addresses and titles are dropped here. */
export interface Rec { site: string; ts: number; transition: string; device: string; niche?: string }
export type SourceKind = 'Chrome (Google Takeout)' | 'Safari export' | 'WebWrapped extension' | 'CSV file' | 'JSON file';
export interface ParseResult {
  kind: SourceKind;
  records: Rec[];
  skipped: number; // rows without a usable web address or time (local pages, settings pages, bad dates)
  devices: Record<string, number>;
}
export class ImportError extends Error {}

const MIN_TS = Date.UTC(2005, 0, 1);
const FIELD_TIME = /^(time_usec|visit_?time|visited_?at|time|timestamp|date|last_?visit_?time|visit_?date|datetime)$/i;
const FIELD_URL = /^(url|address|link|uri|href)$/i;

/**
 * Turn whatever time value a browser wrote into milliseconds since 1970.
 * Chrome Takeout: microseconds since 1970 (some tools write microseconds since 1601).
 * Safari: seconds since 2001 or since 1970. Others: ms, seconds or ISO strings.
 */
export function toMs(v: unknown, now = Date.now()): number | null {
  let ms: number;
  if (typeof v === 'string' && !/^\s*-?\d+(\.\d+)?\s*$/.test(v)) {
    ms = Date.parse(v);
  } else {
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0) return null;
    if (n > 5e15) ms = n / 1000 - 11_644_473_600_000; // µs since 1601 (Windows/Chrome epoch)
    else if (n > 1e14) ms = n / 1000; // µs since 1970
    else if (n > 1e11) ms = n; // ms
    else if (n > 1e9) ms = n * 1000; // s since 1970
    else if (n > 1e8) ms = (n + 978_307_200) * 1000; // s since 2001 (Apple)
    else return null;
  }
  if (!Number.isFinite(ms) || ms < MIN_TS || ms > now + 86_400_000) return null;
  return Math.round(ms);
}

const norm = (t: unknown) => (typeof t === 'string' && t ? t.toLowerCase() : 'link');

function fromRows(rows: unknown[], pick: (r: Record<string, unknown>) => { url?: unknown; site?: unknown; time: unknown; transition?: unknown; device?: unknown; title?: unknown; niche?: unknown }, now: number) {
  const records: Rec[] = [];
  let skipped = 0;
  for (const row of rows) {
    if (!row || typeof row !== 'object') { skipped++; continue; }
    const p = pick(row as Record<string, unknown>);
    const ts = toMs(p.time, now);
    const site = typeof p.site === 'string' ? p.site.toLowerCase() : typeof p.url === 'string' ? siteFromUrl(p.url) : null;
    if (!site || ts === null) { skipped++; continue; }
    // the title becomes one niche id (or nothing) and is dropped right here
    const niche = isNicheId(p.niche) ? p.niche : typeof p.title === 'string' ? nicheOf(p.title, categorise(site)) : undefined;
    records.push({ site, ts, transition: norm(p.transition), device: p.device ? String(p.device) : 'This file', ...(niche ? { niche } : {}) });
  }
  return { records, skipped };
}

/** Find the list of visits in an unknown JSON shape: the first array of objects that have an address and a time. */
function findVisitArray(obj: unknown, depth = 0): { rows: unknown[]; url: string; time: string } | null {
  if (Array.isArray(obj)) {
    const sample = obj.find((x) => x && typeof x === 'object') as Record<string, unknown> | undefined;
    if (sample) {
      const keys = Object.keys(sample);
      const url = keys.find((k) => FIELD_URL.test(k));
      const time = keys.find((k) => FIELD_TIME.test(k));
      if (url && time) return { rows: obj, url, time };
    }
    return null;
  }
  if (obj && typeof obj === 'object' && depth < 3) {
    for (const v of Object.values(obj)) {
      const hit = findVisitArray(v, depth + 1);
      if (hit) return hit;
    }
  }
  return null;
}

export function parseJson(text: string, fileName: string, now = Date.now()): Omit<ParseResult, 'devices'> {
  let data: unknown;
  try { data = JSON.parse(text); } catch { throw new ImportError(`${fileName} is not valid JSON.`); }
  const o = data as Record<string, unknown>;
  if (o && o.format === 'webwrapped-export' && Array.isArray(o.visits)) {
    return { kind: 'WebWrapped extension', ...fromRows(o.visits, (r) => ({ site: r.site, time: r.ts, transition: r.transition, device: 'Extension', niche: r.niche }), now) };
  }
  if (o && Array.isArray(o['Browser History'])) {
    return { kind: 'Chrome (Google Takeout)', ...fromRows(o['Browser History'] as unknown[], (r) => ({ url: r.url, time: r.time_usec, transition: r.page_transition, device: r.client_id, title: r.title }), now) };
  }
  const hit = findVisitArray(data);
  if (!hit) throw new ImportError(`We couldn't find a list of visits in ${fileName}. We expected web addresses with a time for each.`);
  const safari = /history\.json$/i.test(fileName) && !('Browser History' in (o ?? {}));
  return { kind: safari ? 'Safari export' : 'JSON file', ...fromRows(hit.rows, (r) => ({ url: r[hit.url], time: r[hit.time], transition: r.transition ?? r.page_transition, title: r.title ?? r.page_title }), now) };
}

/** Small CSV reader: quoted fields, commas or semicolons, header row required. */
export function parseCsv(text: string, fileName: string, now = Date.now()): Omit<ParseResult, 'devices'> {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) throw new ImportError(`${fileName} has no rows.`);
  const sep = (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? ';' : ',';
  const split = (line: string) => {
    const out: string[] = [];
    let cur = '', q = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
      else if (c === '"') q = true; else if (c === sep) { out.push(cur); cur = ''; } else cur += c;
    }
    out.push(cur);
    return out.map((s) => s.trim());
  };
  const head = split(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z_ ]/g, '').replace(/ /g, '_'));
  const ui = head.findIndex((h) => FIELD_URL.test(h));
  const ti = head.findIndex((h) => FIELD_TIME.test(h));
  const tt = head.findIndex((h) => h === 'title' || h === 'page_title');
  if (ui < 0 || ti < 0) throw new ImportError(`${fileName} needs a "url" column and a "timestamp" column.`);
  const rows = lines.slice(1).map(split);
  return { kind: 'CSV file', ...fromRows(rows as unknown[], (r) => { const a = r as unknown as string[]; return { url: a[ui], time: a[ti], title: tt >= 0 ? a[tt] : undefined }; }, now) };
}

/** Entry point used by the worker. Opens zips, picks the history files inside, and merges them. */
export function parseFile(name: string, bytes: Uint8Array, now = Date.now()): ParseResult {
  const parts: Omit<ParseResult, 'devices'>[] = [];
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  if (isZip) {
    let files: Record<string, Uint8Array>;
    try {
      files = unzipSync(bytes, { filter: (f) => /\.(json|csv)$/i.test(f.name) && !/__MACOSX/.test(f.name) });
    } catch { throw new ImportError(`${name} looks like a zip file but could not be opened.`); }
    const names = Object.keys(files);
    const history = names.filter((n) => /(browser)?history[^/]*\.(json|csv)$/i.test(n));
    const pick = history.length ? history : names;
    if (!pick.length) throw new ImportError(`There is no history file inside ${name}. For Chrome, choose only "Chrome" then "History" in Google Takeout.`);
    for (const n of pick) {
      try { parts.push(/\.csv$/i.test(n) ? parseCsv(strFromU8(files[n]), n, now) : parseJson(strFromU8(files[n]), n.split('/').pop()!, now)); }
      catch (e) { if (pick.length === 1) throw e; }
    }
  } else if (/\.csv$/i.test(name)) {
    parts.push(parseCsv(new TextDecoder().decode(bytes), name, now));
  } else if (/\.json$/i.test(name) || bytes[0] === 0x7b || bytes[0] === 0x5b) {
    parts.push(parseJson(new TextDecoder().decode(bytes), name, now));
  } else {
    throw new ImportError(`${name} isn't a file we can read. Use the .zip or .json from Google Takeout or Safari, a WebWrapped export, or a CSV.`);
  }
  // merge and de-duplicate (the same visit can appear in more than one file)
  const seen = new Set<string>();
  const records: Rec[] = [];
  let skipped = 0;
  for (const p of parts) {
    skipped += p.skipped;
    for (const r of p.records) {
      const k = `${r.site}|${r.ts}|${r.device}`;
      if (seen.has(k)) continue;
      seen.add(k);
      records.push(r);
    }
  }
  if (!records.length) throw new ImportError(`We read ${name} but found no website visits with valid dates in it.`);
  records.sort((a, b) => a.ts - b.ts);
  const devices: Record<string, number> = {};
  for (const r of records) devices[r.device] = (devices[r.device] ?? 0) + 1;
  return { kind: parts[0].kind, records, skipped, devices };
}
