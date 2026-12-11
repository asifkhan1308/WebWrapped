import { categorise, type Category } from '../categories/catalogue';
import type { NameMode } from '../analytics/types';

/**
 * Disguised site names for people who would rather not show where they actually go.
 * Roast names make fun of the habit, cool names make it sound like a hobby.
 * No brand names appear in either.
 */
const KNOWN: Record<string, [roast: string, cool: string]> = {
  'youtube.com': ['The Autoplay Abyss', 'The Video Vault'],
  'instagram.com': ['The Comparison Engine', 'The Grid'],
  'facebook.com': ['The Family Group Chat Museum', 'The Town Square'],
  'x.com': ['The Shouting Timeline', 'The Fast Feed'],
  'twitter.com': ['The Shouting Timeline', 'The Fast Feed'],
  'reddit.com': ['The Comment Section Courthouse', 'The Front Page of Everything'],
  'linkedin.com': ['The Humblebrag Hall', 'The Career Lounge'],
  'whatsapp.com': ['The Seen-But-Ignored Club', 'The Group Chat HQ'],
  'discord.com': ['The Server Basement', 'The Guild Hall'],
  'pinterest.com': ['The Mood Board Mine', 'The Idea Wall'],
  'tiktok.com': ['The Ten-Second Spiral', 'The Short Reel'],
  'threads.net': ['The Other Shouting Timeline', 'The Side Feed'],
  'netflix.com': ['The "Are You Still Watching?" Machine', 'The Screening Room'],
  'primevideo.com': ['The Free-Delivery Cinema', 'The Screening Room No. 2'],
  'hotstar.com': ['The Cricket-and-Chill Couch', 'The Stadium Seat'],
  'spotify.com': ['The Sad-Song Pharmacy', 'The Sound Booth'],
  'twitch.tv': ['The Watch-Someone-Else-Play Couch', 'The Live Arena'],
  'amazon.com': ['The Cart Graveyard', 'The Everything Store'],
  'amazon.in': ['The Cart Graveyard', 'The Everything Store'],
  'flipkart.com': ['The Sale-Alert Slot Machine', 'The Deal Hunter Den'],
  'myntra.com': ['The Wishlist That Never Checks Out', 'The Style Rack'],
  'zomato.com': ['The 2AM Snack Hotline', 'The Food Radar'],
  'swiggy.com': ['The 2AM Snack Hotline', 'The Food Radar'],
  'google.com': ['The Question Box', 'The Oracle'],
  'mail.google.com': ['The Inbox of Doom', 'The Mail Room'],
  'docs.google.com': ['The Blank Page Stare', 'The Writing Room'],
  'drive.google.com': ['The Folder Named "Final_v7"', 'The Archive'],
  'chatgpt.com': ['The Homework Ghostwriter', 'The Thinking Partner'],
  'openai.com': ['The Homework Ghostwriter', 'The Thinking Partner'],
  'claude.ai': ['The Other Ghostwriter', 'The Thinking Partner No. 2'],
  'gemini.google.com': ['The Third Ghostwriter', 'The Thinking Partner No. 3'],
  'github.com': ['The Green Squares Gym', 'The Code Forge'],
  'stackoverflow.com': ['Copy-Paste Central', 'The Answer Desk'],
  'wikipedia.org': ['The Rabbit Hole Factory', 'The Infinite Library'],
  'figma.com': ['The Pixel-Pushing Palace', 'The Design Studio'],
  'canva.com': ['The Template Buffet', 'The Quick Studio'],
  'behance.net': ['The Comparison Gallery', 'The Portfolio Wall'],
  'dribbble.com': ['The Comparison Gallery No. 2', 'The Shot Gallery'],
  'artstation.com': ['The Talent Envy Exhibit', 'The Art Hall'],
  'notion.so': ['The Productivity Theatre', 'The Second Brain'],
  'notion.com': ['The Productivity Theatre', 'The Second Brain'],
  'chess.com': ['The 64-Square Spiral', 'The Strategy Room'],
  'duolingo.com': ["The Owl's Hostage Situation", 'The Language Lab'],
  'coursera.org': ['The Unfinished Course Club', 'The Lecture Hall'],
  'udemy.com': ['The Unfinished Course Club No. 2', 'The Skill Shop'],
  'zerodha.com': ['The Red Candle Room', 'The Trading Desk'],
  'groww.in': ['The Red Candle Room No. 2', 'The Money Desk'],
  'tradingview.com': ['The Chart Astrology Club', 'The Signal Room'],
  'booking.com': ['The Fantasy Holiday Planner', 'The Departure Lounge'],
  'airbnb.com': ['The Fantasy Holiday Planner No. 2', 'The Getaway Board'],
  'makemytrip.com': ['The Someday Trip Desk', 'The Travel Desk'],
  'cricbuzz.com': ['The Score Refresh Button', 'The Scoreboard'],
  'espncricinfo.com': ['The Score Refresh Button No. 2', 'The Stats Room'],
  'steampowered.com': ['The Backlog You Will Never Finish', 'The Game Library'],
  'roblox.com': ['The Blocky Time Sink', 'The Builder World'],
  'medium.com': ['The "5 Things I Learned" Library', 'The Reading Nook'],
  'imdb.com': ['The "Where Have I Seen Them?" Lookup', 'The Film Index'],
};

const BY_CAT: Record<string, [roast: string, cool: string]> = {
  Social: ['A Scroll Hole', 'A Social Hub'],
  Entertainment: ['An Autoplay Trap', 'A Streaming Spot'],
  Gaming: ['A "One More Game" Machine', 'A Game Room'],
  'Tech & AI': ['A Tech Rabbit Hole', 'A Tech Lab'],
  Education: ['A Smart-Looking Tab', 'A Study Spot'],
  News: ['A Doom Ticker', 'A Newsroom'],
  Shopping: ['A Wallet Threat', 'A Boutique'],
  Productivity: ['A Pretend-to-Work Tool', 'A Workshop'],
  'Business & Finance': ['A Money Mood Ring', 'A Money Desk'],
  'Design & Creativity': ['A Pixel Playground', 'A Creative Studio'],
  Travel: ['A Fantasy Getaway', 'A Travel Desk'],
  Lifestyle: ['A Snack Hotline', 'A Lifestyle Spot'],
  Other: ['A Mystery Tab', 'A Hidden Gem'],
  Private: ['A Private Tab', 'A Private Tab'],
};

const NUM = ['', ' No. 2', ' No. 3', ' No. 4', ' No. 5', ' No. 6', ' No. 7', ' No. 8', ' No. 9'];

/** Builds a namer for one story, so the same site keeps the same nickname and no two collide. */
export function makeNamer(mode: NameMode = 'roast', overrides: Record<string, Category> = {}) {
  const cache = new Map<string, string>();
  const used = new Map<string, number>();
  const i = mode === 'cool' ? 1 : 0;
  return (domain: string, category?: Category): string => {
    if (mode === 'real') return domain;
    const hit = cache.get(domain);
    if (hit) return hit;
    const root = domain.replace(/^www\./, '');
    const base = KNOWN[root]?.[i] ?? BY_CAT[category ?? categorise(root, overrides)]?.[i] ?? BY_CAT.Other[i];
    const n = used.get(base) ?? 0;
    used.set(base, n + 1);
    const name = base + (NUM[n] ?? ` No. ${n + 1}`);
    cache.set(domain, name);
    return name;
  };
}

export const NAME_MODE_LABEL: Record<NameMode, string> = { real: 'Real names', roast: 'Roast names', cool: 'Cool names' };
