import { parse } from 'tldts';

/**
 * Reduce a URL to the registrable site (e.g. "figma.com").
 * Returns null for anything we must never store: non-web schemes,
 * localhost / intranet hosts and raw IP addresses.
 */
export function siteFromUrl(rawUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  const r = parse(url.hostname);
  if (r.isIp || !r.domain || !r.isIcann) return null;
  return r.domain.toLowerCase();
}
