# WebWrapped — Chrome Web Store listing (single source of truth)

**Version:** 2.2.0 · **Last updated:** 2026-12-11

## Listing
- **Name:** WebWrapped
- **Summary (≤132 chars):** A private, on-device recap of how you use the web — your top sites, curiosity score and browsing personality.
- **Category:** Productivity (alt: Fun)
- **Single purpose:** Help people understand and manage their own browsing habits from their own history, privately on their device: a recap (statistics, personality, shareable cards) and optional daily caps built from that same history.

## Description
WebWrapped turns your Chrome history into a Wrapped-style story about your curiosity — all on your own computer.

- See your top categories and favourite sites
- Find your busiest hours and how your interests changed
- Get a curiosity score and a fun browsing personality
- Save share cards that never include site names
- Optional: estimate time spent while you browse
- Habits: daily caps suggested from your own last 30 days, a streak, and opt-in focus mode that blocks sites (you can always let yourself in for 5 minutes)

Private by design: no account, no server, nothing leaves your computer. Only site names (like figma.com) and times are stored — never full addresses, page titles or content. Delete everything with one click. Chrome keeps about 90 days of history, so that is how far back WebWrapped can look.

## Permission justifications
| Permission | Type | Why (paste into the dashboard) |
|---|---|---|
| `history` | optional | Reads the user's browsing history, after they click “Allow”, to build the recap. This is the extension's single purpose. Only the site name, time and navigation type are kept. |
| `tabs` | optional | Only if the user turns on time estimates or blocking in Habits. Time estimates: reads the active tab's site once a minute. Blocking: checks a tab's new address against the user's own block list and caps, and shows the extension's block page instead when the site is blocked. Addresses are reduced to a site name on the device and never stored in full. |
| `alarms` | required | Wakes the background worker once a minute for the optional time estimate. |
| `idle` | required | Detects when the user is away so idle minutes are not counted. |
No `storage` permission (all data is stored locally in IndexedDB). No host permissions. No content scripts. No remote code.

## Privacy practices tab
- **Data types collected:** Web history (declare this; it covers visit times, site names and page titles). Nothing else. Do not tick Personal communications or Personally identifiable information: nothing of either is read, and nickname/age range stay on the device.
- **Page titles:** read on the device only to choose a niche tag from a fixed list, then discarded; never stored or transmitted.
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
- **2.1.0** — The show: pick your roast level before it starts, interactive loader, 13-slide playable story (guess your #1 site, guess your peak hour, hold to reveal), synthesised music and sound effects, roast/cool nicknames instead of site names, Internet Level with XP and 20 badges, Productivity vs Chaos meter, content niches from page titles (read on device, never stored; opt-out in Settings), share any slide as a 1080×1920 image. No new permissions.
- **2.2.0** — Habits: daily caps suggested from the user's own last 30 days (distracting categories only, ~30% under a usual day), streak, toolbar badge, popup summary. Opt-in focus mode using the existing optional `tabs` permission: block on cap, 25/50/90-minute focus sessions, block list, roast block page with a 3-second hold to get 5 minutes. Stopped pages are not counted as visits. No new permissions; single-purpose wording and `tabs` justification updated.
