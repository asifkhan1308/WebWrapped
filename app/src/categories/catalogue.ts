export const CATEGORIES = [
  'Social', 'Entertainment', 'Gaming', 'Tech & AI', 'Education', 'News', 'Shopping',
  'Productivity', 'Business & Finance', 'Design & Creativity', 'Travel', 'Lifestyle',
] as const;
export type Category = (typeof CATEGORIES)[number] | 'Other' | 'Private';

export const CATEGORY_COLOURS: Record<string, string> = {
  Social: '#FF8AD8', Entertainment: '#FF4F3A', Gaming: '#7C3AED', 'Tech & AI': '#2B3BFF',
  Education: '#7FD6FF', News: '#F5F5F5', Shopping: '#FFB020', Productivity: '#D7FF3D',
  'Business & Finance': '#22C55E', 'Design & Creativity': '#F472B6', Travel: '#FB923C', Lifestyle: '#2DD4BF', Other: '#52525B',
};

const groups: Record<string, string> = {
  Social: 'facebook.com instagram.com twitter.com x.com reddit.com linkedin.com pinterest.com tumblr.com snapchat.com threads.net discord.com whatsapp.com telegram.org t.me quora.com mastodon.social bsky.app messenger.com tiktok.com wechat.com weibo.com',
  Entertainment: 'youtube.com netflix.com primevideo.com hotstar.com disneyplus.com hulu.com spotify.com soundcloud.com twitch.tv imdb.com crunchyroll.com jiocinema.com sonyliv.com zee5.com gaana.com music.apple.com deezer.com vimeo.com letterboxd.com rottentomatoes.com',
  Gaming: 'steampowered.com store.steampowered.com epicgames.com roblox.com ign.com gamespot.com itch.io playgama.com poki.com crazygames.com chess.com lichess.org minecraft.net xbox.com playstation.com nintendo.com igdb.com',
  'Tech & AI': 'github.com stackoverflow.com openai.com chatgpt.com claude.ai anthropic.com huggingface.co gitlab.com npmjs.com vercel.com netlify.com cloudflare.com aws.amazon.com developer.mozilla.org dev.to hashnode.com medium.com techcrunch.com theverge.com wired.com arstechnica.com producthunt.com news.ycombinator.com replicate.com midjourney.com runwayml.com perplexity.ai gemini.google.com supabase.com firebase.google.com digitalocean.com',
  Education: 'wikipedia.org coursera.org udemy.com khanacademy.org edx.org duolingo.com brilliant.org skillshare.com domestika.org youtube-nocookie.com mit.edu stanford.edu harvard.edu scholar.google.com arxiv.org jstor.org researchgate.net nature.com sciencedirect.com byjus.com unacademy.com w3schools.com geeksforgeeks.org',
  News: 'bbc.com bbc.co.uk cnn.com nytimes.com theguardian.com reuters.com bloomberg.com washingtonpost.com ndtv.com timesofindia.indiatimes.com indiatimes.com thehindu.com hindustantimes.com indianexpress.com news.google.com apnews.com aljazeera.com forbes.com economictimes.com livemint.com moneycontrol.com espn.com cricbuzz.com espncricinfo.com',
  Shopping: 'amazon.com amazon.in amazon.co.uk flipkart.com myntra.com ebay.com etsy.com aliexpress.com walmart.com target.com shopify.com meesho.com nykaa.com ajio.com zara.com hm.com ikea.com bestbuy.com cgtrader.com turbosquid.com gumroad.com',
  Productivity: 'docs.google.com drive.google.com mail.google.com calendar.google.com sheets.google.com slides.google.com notion.so notion.com trello.com asana.com slack.com zoom.us teams.microsoft.com office.com outlook.com live.com airtable.com todoist.com evernote.com dropbox.com onedrive.com linear.app clickup.com monday.com miro.com atlassian.net basecamp.com calendly.com',
  'Business & Finance': 'paypal.com stripe.com zerodha.com groww.in 5paisa.com kite.zerodha.com tradingview.com investing.com coinmarketcap.com coinbase.com binance.com yahoo.com finance.yahoo.com screener.in nseindia.com bseindia.com upwork.com fiverr.com freelancer.com indeed.com glassdoor.com naukri.com wellfound.com razorpay.com quickbooks.com xero.com',
  'Design & Creativity': 'figma.com canva.com behance.net dribbble.com adobe.com artstation.com pexels.com unsplash.com pixabay.com freepik.com blender.org blenderartists.org sketchfab.com cgtrader.com cgsociety.org fontshare.com fonts.google.com coolors.co envato.com elements.envato.com lottiefiles.com framer.com webflow.com kaizen.studio mixkit.co runwayml.com higgsfield.ai magnific.ai krea.ai civitai.com',
  Travel: 'booking.com airbnb.com tripadvisor.com makemytrip.com goibibo.com expedia.com skyscanner.com irctc.co.in uber.com ola.com cleartrip.com',
  Lifestyle: 'zomato.com swiggy.com ubereats.com doordash.com opentable.com yelp.com strava.com myfitnesspal.com cultfit.com',
  Private: 'healthline.com webmd.com mayoclinic.org practo.com 1mg.com headspace.com calm.com',
};

const map = new Map<string, Category>();
for (const [cat, list] of Object.entries(groups)) {
  for (const d of list.split(' ')) {
    const root = d.split('.').slice(-2).join('.') === d ? d : d; // keep as-is
    if (!map.has(root)) map.set(root, cat as Category);
  }
}

// Health, dating and adult sites are never shown, ranked, interpreted or shared.
const PRIVATE_TOKENS = ['porn', 'xvideos', 'xnxx', 'xhamster', 'onlyfans', 'tinder', 'bumble', 'hinge', 'grindr'];

/** Layers: user override → bundled catalogue → hostname rules → Other. Private never appears in shared views. */
export function categorise(domain: string, overrides: Record<string, Category> = {}): Category {
  if (overrides[domain]) return overrides[domain];
  if (PRIVATE_TOKENS.some((t) => domain.includes(t))) return 'Private';
  const hit = map.get(domain);
  if (hit) return hit;
  if (/(^|[.-])(blog|news|times|daily|herald|gazette)([.-]|$)/.test(domain)) return 'News';
  if (/(shop|store|mart|buy|deals)/.test(domain)) return 'Shopping';
  if (/(edu|academy|learn|course|school|university)/.test(domain)) return 'Education';
  if (/(bank|capital|invest|trade|finance|insurance)/.test(domain)) return 'Business & Finance';
  if (/(game|play|gaming)/.test(domain)) return 'Gaming';
  if (/(health|clinic|medic|doctor|therapy|pharma)/.test(domain)) return 'Private';
  if (/(fit|recipe|food|kitchen|travel|trip)/.test(domain)) return /(travel|trip)/.test(domain) ? 'Travel' : 'Lifestyle';
  if (/(design|studio|art|photo|creative)/.test(domain)) return 'Design & Creativity';
  if (/(dev|code|cloud|tech|software|ai)\b/.test(domain)) return 'Tech & AI';
  return 'Other';
}

/** Friendly display names (internal ids stay short and stable). */
export const CATEGORY_LABEL: Record<string, string> = {
  Social: 'Social Media', 'Tech & AI': 'Technology & AI', Education: 'Education & Learning',
  News: 'News & Media', Shopping: 'Shopping & E-commerce',
};
export const label = (c: string) => CATEGORY_LABEL[c] ?? c;
