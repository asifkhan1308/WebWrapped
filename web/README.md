# WebWrapped website

Drop in a browsing-history file and watch a 12-slide story about your internet life. Everything runs in the browser: there is no server, no account and no analytics, and the built site carries a content security policy that blocks requests to other hosts.

## Run it
```
cd web
npm install
npm run dev        # local preview at http://localhost:5173
npm test           # 14 tests: file formats, story, cards, privacy
npm run build      # static site in web/dist
```
The analytics engine is shared with the Chrome extension and lives in `../app/src` (imported as `@core`). Keep both folders together.

## Deploy (Vercel)
New project → import the repository → Root Directory `web` → Framework “Vite” → Build `npm run build`, Output `dist`. Leave “Include files outside the root directory” on, because the engine is in `../app`. The extension folder needs `npm install` too for its dependencies.

## Files people can drop in
| Source | File |
|---|---|
| Chrome | Google Takeout zip (Chrome → History) or the `History.json` inside it |
| Safari (macOS 15.2+, iOS 18.2+) | Export Browsing Data zip, or `History.json` |
| WebWrapped extension | Settings → Export for the website |
| Anything else | CSV with `url` and `timestamp` columns |

Only site names, times, visit type and device survive parsing (`src/import/parse.ts`). Addresses and titles are dropped inside the worker.

## Not yet verified
- A real Safari export: the parser looks for any list of entries with an address and a time, but it was tested only on a made-up file.
- Very large Takeout files (hundreds of MB) on phones.
- Firefox has no built-in export.
