import { importHistory } from '../collector/importer';
import { applyVisitRemoved, recordLiveVisit, wipeAll } from '../collector/live';
import { readStatus } from '../collector/status';
import { db, getMeta, setMeta } from '../db/db';
import { recordTick, TICK_MS } from '../collector/tracker';
import type { Message } from '../shared/messages';
import { givePass, onTabUrl, startFocus, stopFocus, sweepTabs, syncHabits, wasStopped } from '../habits/enforce';

const hasHistory = () => chrome.permissions.contains({ permissions: ['history'] });
const hasTabs = () => chrome.permissions.contains({ permissions: ['tabs'] });

export default defineBackground(() => {
  // All listeners are registered synchronously at the top level: the MV3 service
  // worker can be stopped at any time and must wake up with them in place.

  let historyWired = false;
  const attachHistoryListeners = () => {
    if (historyWired || !chrome.history) return;
    historyWired = true;
    chrome.history.onVisited.addListener(async (item) => {
      if (!item.url) return;
      if (!(await hasHistory()) || !(await getMeta('consent', false))) return;
      // a page that focus mode stopped never really happened, so it is not counted
      if (await wasStopped(item.url)) return;
      await recordLiveVisit(chrome.history, item.url, item.title);
      await syncHabits(); // badge + caps; the next page on a capped site is stopped in tabs.onUpdated
    });
    chrome.history.onVisitRemoved.addListener(async (removed) => {
      await applyVisitRemoved(removed);
    });
  };
  attachHistoryListeners();
  chrome.permissions.onAdded.addListener((added) => {
    if (added.permissions?.includes('history')) attachHistoryListeners();
    void syncHabits();
  });
  chrome.permissions.onRemoved.addListener(() => { void syncHabits(); });

  // focus mode: a tab that lands on a blocked site goes to the block page (needs the optional tabs permission)
  chrome.tabs.onUpdated.addListener((tabId, info) => {
    if (info.url) void onTabUrl(tabId, info.url);
  });

  const ensureAlarm = () => chrome.alarms.create('tick', { periodInMinutes: TICK_MS / 60_000 });
  chrome.runtime.onStartup.addListener(() => { ensureAlarm(); void syncHabits(); });

  chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name !== 'tick') return;
    await syncHabits(); // ends focus sessions and passes on time, rolls caps over at midnight
    if (!(await getMeta('consent', false)) || !(await getMeta('tracking', false)) || !(await hasTabs())) return;
    const [idle, win, tabs] = await Promise.all([
      chrome.idle.queryState(60),
      chrome.windows.getLastFocused().catch(() => null),
      chrome.tabs.query({ active: true, lastFocusedWindow: true }),
    ]);
    const tab = tabs[0];
    if (!tab || tab.incognito) return;
    await recordTick({ now: Date.now(), idle, windowFocused: !!win?.focused, url: tab.url, audible: tab.audible });
  });

  chrome.runtime.onInstalled.addListener(async ({ reason }) => {
    ensureAlarm();
    if (reason === 'install') await chrome.tabs.create({ url: chrome.runtime.getURL('/app.html') });
    // 2.1: re-read history once so existing visits get their niche tags (idempotent, titles not kept)
    if (reason === 'update' && (await hasHistory()) && (await getMeta('consent', false)) && !(await getMeta('nichesBackfilled', false))) {
      await setMeta('nichesBackfilled', true);
      await importHistory(chrome.history, { days: 90 });
    }
  });

  chrome.runtime.onMessage.addListener((msg: Message, _sender, sendResponse) => {
    (async () => {
      switch (msg.type) {
        case 'status:get':
          sendResponse(await readStatus(await hasHistory(), await hasTabs()));
          break;
        case 'import:start': {
          if (!(await hasHistory())) {
            sendResponse({ ok: false, error: 'History permission not granted' });
            break;
          }
          await setMeta('consent', true);
          sendResponse({ ok: true });
          await importHistory(chrome.history, { days: msg.days });
          break;
        }
        case 'niches:set': {
          // turning niches off strips every stored tag; turning them on re-reads history to add them
          if (!msg.enabled) { await db.visits.toCollection().modify((v) => { delete v.niche; }); sendResponse({ ok: true }); break; }
          sendResponse({ ok: true });
          if (await hasHistory()) await importHistory(chrome.history, { days: 90 });
          break;
        }
        case 'habits:sync':
          await sweepTabs(await syncHabits());
          sendResponse({ ok: true });
          break;
        case 'habits:pass':
          await givePass(msg.site);
          sendResponse({ ok: true });
          break;
        case 'focus:start':
          await startFocus(msg.minutes, msg.sites);
          sendResponse({ ok: true });
          break;
        case 'focus:stop':
          await stopFocus();
          sendResponse({ ok: true });
          break;
        case 'tracking:set':
          await setMeta('tracking', msg.enabled);
          sendResponse({ ok: true });
          break;
        case 'data:wipe':
          await wipeAll();
          await chrome.permissions.remove?.({ permissions: ['history', 'tabs'] }).catch(() => {});
          sendResponse({ ok: true });
          break;
      }
    })();
    return true; // keep the channel open for the async response
  });
});
