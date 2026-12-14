// CoinGecko API client. Works keyless on public endpoints (rate-limited);
// set COINGECKO_API_KEY (free Demo or paid) to unlock onchain pool endpoints.
const KEY = process.env.COINGECKO_API_KEY || '';
const PLAN = (process.env.COINGECKO_PLAN || 'demo').toLowerCase(); // demo | pro
const BASE = PLAN === 'pro' ? 'https://pro-api.coingecko.com/api/v3' : 'https://api.coingecko.com/api/v3';
const cache = new Map();

async function get(path, ttlMs = 120_000) {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < ttlMs) return hit.data;
  const headers = { accept: 'application/json' };
  if (KEY) headers[PLAN === 'pro' ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key'] = KEY;
  const res = await fetch(BASE + path, { headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`CoinGecko ${res.status}: ${data?.status?.error_message || data?.error || res.statusText}`);
  cache.set(path, { at: Date.now(), data });
  return data;
}

export const cg = {
  hasKey: () => !!KEY,
  // Solana-ecosystem markets, one page of 250 sorted by market cap.
  solanaMarkets: (page = 1) =>
    get(`/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=250&page=${page}&price_change_percentage=24h`),
  trending: () => get('/search/trending', 300_000),
  // Price one Solana mint (keyless tier allows 1 contract per call).
  tokenPrice: (mint) =>
    get(`/simple/token_price/solana?contract_addresses=${mint}&vs_currencies=usd&include_market_cap=true&include_24hr_vol=true&include_24hr_change=true`, 60_000),
  // Onchain trending pools on Solana — requires an API key.
  trendingPools: () => get('/onchain/networks/solana/trending_pools?page=1', 120_000),
};
