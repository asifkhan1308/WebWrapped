# WebWrapped (v2.0)

Private, on-device recap of your browsing. Stores only site names (e.g. `figma.com`), timestamps and transition type. Never URLs, titles or content.

## Run it
```
npm install
npm run dev        # opens Chrome with the extension loaded
npm run build      # production build in .output/chrome-mv3
npm test
```
Load manually: `chrome://extensions` → Developer mode → Load unpacked → `.output/chrome-mv3`.

## What works
- Consent screen; `history` is an optional permission requested on click
- Chunked, idempotent import of up to 90 days (keyed by Chrome visitId)
- Live visits via `history.onVisited`; deletions mirrored via `onVisitRemoved`
- This-device-only filter (`isLocal`), internal/localhost/IP pages never stored
- Data-check page and popup; "Delete all my data"

Also: opt-in active-time estimate, category editor, saved Wrapped snapshots, bundled fonts, privacy policy (`public/privacy.html`). Store listing copy and permission justifications: `CHROMEWEBSTORE.md`.

- Analytics engine (`src/analytics`): categories, diversity, curiosity, consistency, rabbit holes, 6-archetype personality, evolution, unexpected side — all with minimum-data thresholds
- 10-slide Wrapped player (keyboard, click, swipe, progress bar, reduced motion)
- Share cards (story 9:16, square 1:1) with no site names
