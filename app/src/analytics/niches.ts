import type { Category } from '../categories/catalogue';

/**
 * Niches: what kind of content someone watches or reads, found from page titles.
 *
 * Privacy rules, enforced here:
 * - The title is read once, on the user's device, turned into one niche id (or nothing),
 *   and thrown away. Titles are never stored, exported or shown.
 * - Any title that touches health, religion, politics, sexuality, self-harm, dieting or
 *   crime is skipped entirely: it gets no niche at all, not even a different one.
 * - Only content sites are read (video, social, gaming, learning, tech, design, lifestyle).
 */

export interface NicheDef { id: string; label: string; emoji: string; words: string[] }

/** Ordered: specific niches first, broad ones last. The first match wins. */
export const NICHES: NicheDef[] = [
  { id: 'minecraft', label: 'Minecraft & sandbox games', emoji: '⛏️', words: ['minecraft', 'roblox', 'terraria', 'stardew'] },
  { id: 'shooters', label: 'Shooter games', emoji: '🎯', words: ['valorant', 'cs2', 'csgo', 'counter-strike', 'fortnite', 'call of duty', 'warzone', 'apex legends', 'bgmi', 'pubg', 'free fire', 'overwatch'] },
  { id: 'openworld', label: 'Open-world games', emoji: '🗺️', words: ['gta', 'gta 6', 'red dead', 'rdr2', 'elden ring', 'zelda', 'skyrim', 'cyberpunk 2077', 'witcher'] },
  { id: 'chess', label: 'Chess', emoji: '♟️', words: ['chess', 'checkmate', 'gambit', 'magnus carlsen'] },
  { id: 'gaming', label: 'Gaming', emoji: '🎮', words: ['gameplay', 'walkthrough', "let's play", 'speedrun', 'gaming', 'playthrough', 'boss fight', 'patch notes', 'tier list'] },
  { id: 'blender', label: '3D & Blender', emoji: '🧊', words: ['blender', '3d model', '3d modeling', 'cgi', 'unreal engine', 'cinema 4d', 'houdini', 'zbrush', 'substance painter', 'octane', 'redshift render', 'geometry nodes'] },
  { id: 'motion', label: 'Design & motion', emoji: '🎨', words: ['after effects', 'figma', 'photoshop', 'illustrator', 'logo design', 'motion graphics', 'ui design', 'ux design', 'typography', 'premiere pro', 'davinci resolve', 'graphic design', 'kinetic typography'] },
  { id: 'aitools', label: 'AI tools', emoji: '🤖', words: ['chatgpt', 'gpt-4', 'gpt-5', 'ai tools', 'midjourney', 'stable diffusion', 'comfyui', 'llm', 'openai', 'sora', 'runway', 'ai video', 'ai art', 'prompt engineering', 'kling', 'flux'] },
  { id: 'coding', label: 'Coding', emoji: '💻', words: ['javascript', 'typescript', 'python', 'react', 'next.js', 'nextjs', 'programming', 'coding', 'leetcode', 'docker', 'rust', 'golang', 'css', 'tailwind', 'vs code', 'github', 'tutorial for beginners'] },
  { id: 'techreview', label: 'Tech reviews', emoji: '📱', words: ['unboxing', 'iphone', 'galaxy s', 'pixel 9', 'pixel 10', 'macbook', 'smartphone', 'laptop review', 'camera test', 'specs', 'hands-on', 'review:'] },
  { id: 'photo', label: 'Photography & film-making', emoji: '📷', words: ['photography', 'lightroom', 'cinematic', 'filmmaking', 'color grading', 'colour grading', 'drone shots', 'camera settings', 'b-roll'] },
  { id: 'lofi', label: 'Lo-fi & study beats', emoji: '🎧', words: ['lofi', 'lo-fi', 'study music', 'beats to', 'chill beats', 'study with me', 'focus music'] },
  { id: 'kpop', label: 'K-pop', emoji: '💜', words: ['kpop', 'k-pop', 'bts', 'blackpink', 'stray kids', 'newjeans', 'twice'] },
  { id: 'bollywood', label: 'Bollywood & Indian music', emoji: '🎬', words: ['bollywood', 'hindi song', 'arijit', 'punjabi song', 'tollywood', 'kollywood', 'full video song'] },
  { id: 'music', label: 'Music videos', emoji: '🎵', words: ['official video', 'official music video', 'lyrics', 'lyric video', 'official audio', 'remix', 'cover song', 'acoustic', 'live performance', 'mv'] },
  { id: 'cricket', label: 'Cricket', emoji: '🏏', words: ['cricket', 'ipl', 't20', 'test match', 'odi', 'kohli', 'rohit sharma', 'bumrah', 'world cup final'] },
  { id: 'football', label: 'Football', emoji: '⚽', words: ['football', 'premier league', 'champions league', 'messi', 'ronaldo', 'la liga', 'transfer news', 'fc 25', 'fc 26'] },
  { id: 'sports', label: 'Sports highlights', emoji: '🏆', words: ['highlights', 'nba', 'f1', 'formula 1', 'grand prix', 'ufc', 'wwe', 'tennis', 'olympics'] },
  { id: 'anime', label: 'Anime', emoji: '🍥', words: ['anime', 'manga', 'one piece', 'naruto', 'jujutsu kaisen', 'demon slayer', 'dragon ball', 'attack on titan', 'chainsaw man', 'solo leveling', 'amv'] },
  { id: 'trailers', label: 'Movie trailers & breakdowns', emoji: '🍿', words: ['trailer', 'teaser', 'movie review', 'film review', 'ending explained', 'easter eggs', 'box office', 'every scene'] },
  { id: 'shows', label: 'Shows & series', emoji: '📺', words: ['season 1', 'season 2', 'season 3', 'web series', 'full episode', 'series review', 'netflix series'] },
  { id: 'comedy', label: 'Comedy & memes', emoji: '😂', words: ['stand up', 'standup', 'stand-up', 'comedy', 'funny', 'memes', 'meme', 'sketch', 'prank', 'try not to laugh'] },
  { id: 'podcasts', label: 'Podcasts', emoji: '🎙️', words: ['podcast', 'full episode podcast', 'interview with', 'in conversation'] },
  { id: 'cooking', label: 'Cooking & food', emoji: '🍳', words: ['recipe', 'cooking', 'baking', 'how to make', 'street food', 'food vlog', 'kitchen', 'chef'] },
  { id: 'fitness', label: 'Workouts', emoji: '🏋️', words: ['workout', 'gym', 'calisthenics', 'bodybuilding', 'strength training', 'running form', 'pull ups', 'push ups'] },
  { id: 'money', label: 'Money & investing', emoji: '📈', words: ['stock market', 'stocks', 'investing', 'trading', 'crypto', 'bitcoin', 'mutual fund', 'personal finance', 'nifty', 'sensex', 'options trading', 'portfolio'] },
  { id: 'startups', label: 'Startups & side hustles', emoji: '🚀', words: ['startup', 'founder', 'side hustle', 'business ideas', 'entrepreneur', 'saas', 'marketing strategy', 'make money online', 'freelancing', 'y combinator'] },
  { id: 'selfimprove', label: 'Self-improvement', emoji: '🧠', words: ['productivity tips', 'motivation', 'discipline', 'self improvement', 'self-improvement', 'habits', 'morning routine', 'how to focus', 'time management'] },
  { id: 'cars', label: 'Cars & bikes', emoji: '🏎️', words: ['car review', 'supercar', 'bmw', 'porsche', 'ferrari', 'lamborghini', 'motorcycle', 'bike review', 'tesla', 'drift', 'top gear'] },
  { id: 'travel', label: 'Travel vlogs', emoji: '✈️', words: ['travel vlog', 'vlog', 'travel guide', 'things to do in', 'road trip', 'backpacking', 'hotel tour'] },
  { id: 'diy', label: 'DIY & restoration', emoji: '🛠️', words: ['diy', 'woodworking', 'restoration', 'how to fix', 'build a', 'handmade', 'crafts'] },
  { id: 'science', label: 'Science & space', emoji: '🔭', words: ['science', 'physics', 'space', 'nasa', 'universe', 'black hole', 'quantum', 'astronomy', 'rocket launch'] },
  { id: 'history', label: 'History', emoji: '🏛️', words: ['history of', 'ancient', 'empire', 'medieval', 'historical', 'archaeology'] },
  { id: 'asmr', label: 'ASMR', emoji: '🫧', words: ['asmr'] },
  { id: 'fashion', label: 'Fashion & style', emoji: '🧥', words: ['outfit', 'fashion', 'haul', 'styling', 'sneakers', 'streetwear', 'makeup look', 'get ready with me', 'grwm'] },
  { id: 'study', label: 'Lectures & exam prep', emoji: '📚', words: ['lecture', 'full course', 'crash course', 'chapter', 'one shot', 'jee', 'upsc', 'gate exam', 'cat exam', 'class 12', 'class 10', 'board exam'] },
  { id: 'languages', label: 'Language learning', emoji: '🗣️', words: ['learn english', 'learn spanish', 'learn japanese', 'learn french', 'learn german', 'ielts', 'toefl', 'pronunciation'] },
  { id: 'pets', label: 'Pets & animals', emoji: '🐾', words: ['puppy', 'kitten', 'cute cats', 'cute dogs', 'funny cats', 'funny dogs', 'wildlife', 'animals'] },
  { id: 'shorts', label: 'Shorts', emoji: '⚡', words: ['#shorts', '#short', 'shorts'] },
];

/** A title containing any of these is skipped completely. */
const BLOCK = [
  // health & body
  'health*', 'medical', 'medicine', 'disease*', 'symptom*', 'doctor*', 'hospital*', 'therap*', 'depress*', 'anxiety', 'adhd', 'autis*', 'cancer', 'diabet*', 'covid', 'pregnan*', 'pill', 'pills', 'drug', 'drugs', 'rehab', 'addict*', 'mental health', 'mental illness', 'disorder*', 'diagnos*', 'surgery', 'std', 'hiv',
  // dieting (never interpreted)
  'weight loss', 'lose weight', 'diet*', 'calorie*', 'fasting', 'fat loss', 'skinny', 'bmi', 'what i eat',
  // religion
  'god', 'gods', 'allah', 'jesus', 'christ', 'bible', 'quran', 'koran', 'temple', 'church', 'mosque', 'gurdwara', 'bhajan*', 'prayer*', 'pray', 'praying', 'hindu*', 'muslim*', 'islam*', 'christian*', 'sikh*', 'buddh*', 'jain', 'religio*', 'spiritual*', 'devotional', 'aarti', 'kirtan', 'gospel', 'worship', 'mantra*', 'krishna', 'shiva', 'ramayan*', 'mahabharat*',
  // politics
  'election*', 'bjp', 'congress', 'modi', 'trump', 'biden', 'harris', 'politic*', 'parliament', 'minister', 'protest*', 'vote', 'votes', 'voting', 'rally', 'government', 'democrat*', 'republican*', 'leftist', 'liberal*', 'conservative*', 'aap', 'rahul gandhi', 'kejriwal', 'senate', 'president', 'war',
  // sexuality & dating
  'sex', 'sexy', 'sexual*', 'gay', 'lesbian*', 'lgbt*', 'queer', 'transgender', 'porn*', 'nsfw', 'nude*', 'onlyfans', 'dating', 'hookup', 'erotic*', '18+', 'xxx',
  // self-harm & crime
  'suicid*', 'self harm', 'self-harm', 'murder*', 'killed', 'arrest*', 'crime', 'crimes', 'abuse*', 'assault*',
];

const CONTENT: ReadonlySet<Category> = new Set<Category>(['Entertainment', 'Social', 'Gaming', 'Education', 'Tech & AI', 'Design & Creativity', 'Lifestyle', 'Other']);

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordRe = (w: string) => new RegExp(`(^|[^a-z0-9])${esc(w.trim())}($|[^a-z0-9])`, 'i');
/** Whole words by default; a trailing * matches any word that starts with the stem. */
const BLOCK_RE = BLOCK.map((b) => (b.endsWith('*') ? new RegExp(`(^|[^a-z0-9])${esc(b.slice(0, -1))}`, 'i') : wordRe(b)));
const NICHE_RE = NICHES.map((n) => ({ id: n.id, res: n.words.map(wordRe) }));
const BY_ID = new Map(NICHES.map((n) => [n.id, n]));

export const nicheDef = (id: string) => BY_ID.get(id);
export const isNicheId = (id: unknown): id is string => typeof id === 'string' && BY_ID.has(id);

/** One niche id for a page title on a content site, or undefined. The title is not kept. */
export function nicheOf(title: string | undefined | null, category: Category): string | undefined {
  if (!title || !CONTENT.has(category)) return undefined;
  const t = title.toLowerCase().slice(0, 300);
  if (BLOCK_RE.some((r) => r.test(t))) return undefined;
  for (const n of NICHE_RE) if (n.res.some((r) => r.test(t))) return n.id;
  return undefined;
}

export interface NicheSummary {
  /** Ranked niches with how many visits carried each one. */
  top: { id: string; label: string; emoji: string; visits: number; share: number }[];
  /** For the sites with the most tagged visits: what people watched or read there. */
  bySite: { site: string; tagged: number; top: { id: string; label: string; emoji: string; share: number }[] }[];
  tagged: number;
}

/** Summarise niche tags on visits already filtered to the period and to visible sites. */
export function summariseNiches(visits: { site: string; niche?: string }[], minTagged = 12): NicheSummary | null {
  const all = new Map<string, number>();
  const sites = new Map<string, Map<string, number>>();
  let tagged = 0;
  for (const v of visits) {
    if (!v.niche || !BY_ID.has(v.niche)) continue;
    tagged++;
    all.set(v.niche, (all.get(v.niche) ?? 0) + 1);
    let s = sites.get(v.site);
    if (!s) sites.set(v.site, (s = new Map()));
    s.set(v.niche, (s.get(v.niche) ?? 0) + 1);
  }
  if (tagged < minTagged) return null;
  const pack = (id: string) => BY_ID.get(id)!;
  const top = [...all.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
    .map(([id, n]) => ({ id, label: pack(id).label, emoji: pack(id).emoji, visits: n, share: n / tagged }));
  const bySite = [...sites.entries()]
    .map(([site, m]) => ({ site, tagged: [...m.values()].reduce((a, b) => a + b, 0), m }))
    .filter((s) => s.tagged >= 6)
    .sort((a, b) => b.tagged - a.tagged).slice(0, 3)
    .map(({ site, tagged: t, m }) => ({ site, tagged: t, top: [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => ({ id, label: pack(id).label, emoji: pack(id).emoji, share: n / t })) }));
  return { top, bySite, tagged };
}
