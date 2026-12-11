import type { Category } from '../categories/catalogue';
import type { NicheSummary } from './niches';

export type RoastLevel = 'gentle' | 'sarcastic' | 'savage';
export type Mode = 'roaster' | 'detective' | 'hype' | 'therapist' | 'twister';
/** stat = real count from your data · interpretation = our reading of a pattern · joke = for laughs */
export type Kind = 'stat' | 'interpretation' | 'joke';

export interface Settings {
  nickname: string;
  ageRange: '' | '18-24' | '25-34' | '35-44' | '45-54' | '55+';
  roast: RoastLevel;
  excluded: string[];
  showSiteNames: boolean;
  /** How the story names websites: real names, roast nicknames or cool nicknames. */
  names?: NameMode;
  /** Read page titles on this device (never stored) to find content niches. */
  deepNiches?: boolean;
}
export type NameMode = 'real' | 'roast' | 'cool';
export const DEFAULT_SETTINGS: Settings = { nickname: '', ageRange: '', roast: 'sarcastic', excluded: [], showSiteNames: false, names: 'roast', deepNiches: true };

export interface Features {
  total: number;
  activeDays: number;
  daysCovered: number;
  share: Record<string, number>; // category → share of categorised visits
  distinct: Record<string, number>; // category → distinct sites
  night: number; // share of visits 00:00–04:59
  nightDays: number;
  workHours: number; // Mon–Fri 09–18 share
  offHours: number; // evenings + weekends share
  avgSession: number;
  sessions: number;
  avgDistinctPerSession: number;
  revisitRatio: number; // visits that bounce back to a site already seen in the same sitting
  maxSitesInDay: number;
  wikiMaxSession: number;
  prodToDistraction: number; // sittings that started with productivity and drifted to fun
  discoveryRate: number;
  newSites: number;
  techNew: number;
  effective: number;
  diversity: number;
  top5Share: number;
  rabbitPerWeek: number;
  longestHops: number;
  consistency: number; // 0..1
  mediaShare: number;
  curiosity: number; // 0..100 (0 when hidden)
  topSiteShare: number;
  /** true only when active-time segments exist (extension with time tracking on) */
  hasTime: boolean;
}

export interface Archetype { id: string; name: string; tagline: string; }
export interface ScoreTerm { w: number; value: number; text: string; /** needs active-time data, which file imports don't have */ time?: boolean }
export interface PersonalityResult {
  status: 'ready' | 'forming';
  progress: number;
  mix: { archetype: Archetype; pct: number }[]; // 1–3 entries, pct sums to 100
  scores: { archetype: Archetype; score: number }[]; // all 15, ranked
  why: string[];
}
export interface Award {
  id: string; name: string; rule: string; minData: string;
  glyph: string; colour: string; description: string;
}
export interface Insight {
  id: string; mode: Mode; kind: Kind; text: string;
}
export interface Interests {
  recurring: Category[]; emerging: Category[]; forgotten: Category[]; fresh: Category[];
  ambitions: { id: string; text: string }[];
}
export interface AgeInsight { generation: string; era: string; line: string }

export interface SiteStat {
  domain: string;
  visits: number;
  category: Category;
  days: number;
  isNew: boolean;
}

export interface Wrapped {
  periodLabel: string;
  start: number;
  end: number;
  daysCovered: number;
  visits: number;
  activeMinutes: number | null;
  mediaShare: number;
  uniqueSites: number;
  activeDays: number;
  categories: { category: Category; visits: number; share: number }[];
  otherShare: number;
  sites: SiteStat[];
  topSites: { domain: string; visits: number; category: Category }[];
  top10: { domain: string; visits: number; category: Category }[];
  hours: number[][];
  hourTotals: number[];
  weekdayTotals: number[];
  daily: { date: string; visits: number }[];
  returningRatio: number;
  peakHour: number | null;
  peakWeekday: number | null;
  newSites: number;
  discoveryRate: number;
  effectiveSites: number;
  categoryDiversity: number;
  consistency: number | null;
  rabbitHoles: number;
  longestRabbitHole: { hops: number; category: Category; minutes: number } | null;
  curiosity: number | null;
  curiosityLabel: string | null;
  personality: PersonalityResult;
  awards: Award[];
  insights: Insight[];
  interests: Interests;
  age: AgeInsight | null;
  nickname: string;
  roast: RoastLevel;
  evolution: { label: string; shares: Record<string, number> }[];
  biggestRiser: { category: Category; from: number; to: number } | null;
  unexpected: { category: Category; normal: number; recent: number } | null;
  features: Features;
  /** Content niches from page titles (null when off, or too few tagged visits). */
  niches: NicheSummary | null;
}
