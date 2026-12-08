# WebWrapped — Chrome Web Store listing (single source of truth)

**Version:** 2.0.1 · **Last updated:** 2026-12-08

## Listing
- **Name:** WebWrapped
- **Summary (≤132 chars):** A private, on-device recap of how you use the web — your top sites, curiosity score and browsing personality.
- **Category:** Productivity (alt: Fun)
- **Single purpose:** Turn the user's own browsing history into a private, on-device recap (statistics, a curiosity score, a personality type and shareable cards).

## Description
WebWrapped turns your Chrome history into a Wrapped-style story about your curiosity — all on your own computer.

- See your top categories and favourite sites
- Find your busiest hours and how your interests changed
- Get a curiosity score and a fun browsing personality
- Save share cards that never include site names
- Optional: estimate time spent while you browse

Private by design: no account, no server, nothing leaves your computer. Only site names (like figma.com) and times are stored — never full addresses, page titles or content. Delete everything with one click. Chrome keeps about 90 days of history, so that is how far back WebWrapped can look.

## Permission justifications
| Permission | Type | Why (paste into the dashboard) |
|---|---|---|
| `history` | optional | Reads the user's browsing history, after they click “Allow”, to build the recap. This is the extension's single purpose. Only the site name, time and navigation type are kept. |
| `tabs` | optional | Only if the user enables time estimates: reads the active tab's address once a minute to note which site was open. Reduced to a site name immediately; never stored in full. |
| `alarms` | required | Wakes the background worker once a minute for the optional time estimate. |
| `idle` | required | Detects when the user is away so idle minutes are not counted. |
No `storage` permission (all data is stored locally in IndexedDB). No host permissions. No content scripts. No remote code.

## Privacy practices tab
- **Data types collected:** Web history (declare this). Nothing else.
- **Use:** only for the single purpose above. **Not sold, not used for ads, credit or lending, not transferred.**
- **Certify:** all three Limited Use statements.
- **Privacy policy URL:** host `public/privacy.html` (e.g. GitHub Pages or Vercel) and paste the link. **Add your contact email to it first.**
- **Prominent disclosure & consent:** shown in the extension before history is read (the first-run screen); history permission is requested only on click.

## Assets still needed from you
- 1280×800 screenshots (take 3–5 from the Wrapped slides) and a 440×280 promo tile
- Hosted privacy-policy URL and contact email
- A trademark check on the name before launch (avoid Spotify branding)

## Version history
- 0.3.0 — Time tracker (opt-in), category editor, saved Wrapped snapshots, icons, bundled fonts, privacy policy.
- 0.2.0 — Analytics engine, 10-slide Wrapped, share cards.
- 0.1.0 — Collector, consent flow, history import.

- **2.0.0** — Roast engine (gentle / sarcastic / savage, every line tied to real numbers), 15 personality archetypes with hybrids, 15 awards with fixed rules, interests and ambitions, 12-slide Wrapped, 7-page dashboard, Share Studio (7 card types, 9:16 / 1:1 / 4:5), pause tracking, excluded sites, month and custom periods. New optional local data: nickname, age range, excluded sites (privacy policy updated). No new permissions.
- **2.0.1** — Removed unused `storage` permission from the manifest (all local data uses IndexedDB); audited all remaining permissions (`alarms`, `idle`, optional `history`, optional `tabs`).
