# WebWrapped

Your internet has a plot. A privacy-first, Wrapped-style recap of your browsing history.

- `app/` – the Chrome extension (WXT + React). It also holds the shared engine.
- `web/` – the website. Drop in a history export and get the story, all inside the browser. It imports the engine from `app/src`.

## Website
```
npm ci --prefix app --ignore-scripts && npm ci --prefix web
npm run build --prefix web   # output: web/dist
```
Deployed on Vercel from this repo (see `vercel.json`).

Not affiliated with Spotify or Google.
