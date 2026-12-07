/** Salted SHA-256 of a URL, truncated. Used only to honour history deletions; the URL itself is never stored. */
export async function urlHash(salt: string, url: string): Promise<string> {
  const data = new TextEncoder().encode(salt + '\n' + url);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest).slice(0, 12))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
