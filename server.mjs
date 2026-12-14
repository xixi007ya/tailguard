import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cg } from './lib/coingecko.mjs';
import { walletHoldings } from './lib/solana.mjs';
import { scoreToken, decisionLog } from './lib/score.mjs';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), 'public');
const PORT = process.env.PORT || 4173;
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };

async function scan() {
  const [p1, p2] = await Promise.all([cg.solanaMarkets(1), cg.solanaMarkets(2).catch(() => [])]);
  const all = [...p1, ...p2].filter(t => t.market_cap > 0);
  // Long tail = outside the top-30 Solana names by market cap.
  const tail = all.slice(30).map(t => ({ ...pick(t), ...scoreToken(t) }));
  return { generatedAt: new Date().toISOString(), universe: all.length, scanned: tail.length,
    decision: decisionLog(tail), tokens: tail.sort((a, b) => b.opportunity - a.opportunity) };
}
const pick = t => ({ id: t.id, symbol: t.symbol, name: t.name, image: t.image, price: t.current_price,
  market_cap: t.market_cap, total_volume: t.total_volume, rank: t.market_cap_rank,
  price_change_percentage_24h: t.price_change_percentage_24h, ath_change_percentage: t.ath_change_percentage });

async function walletReport(address) {
  const w = await walletHoldings(address);
  const priced = [];
  for (const t of w.tokens.slice(0, 15)) { // keyless tier: 1 mint/call, cap the fan-out
    try {
      const p = (await cg.tokenPrice(t.mint))[t.mint];
      if (p) { const pseudo = { market_cap: p.usd_market_cap, total_volume: p.usd_24h_vol,
        price_change_percentage_24h: p.usd_24h_change, ath_change_percentage: null };
        priced.push({ ...t, price: p.usd, value: p.usd * t.amount, ...scoreToken(pseudo) }); continue; }
    } catch { /* unpriced below */ }
    priced.push({ ...t, price: null, value: null, risk: 90, opportunity: 0, verdict: 'AVOID',
      reasons: ['no CoinGecko price for this mint — unlisted long-tail token, treat as illiquid until verified'] });
  }
  const totalValue = priced.reduce((s, t) => s + (t.value || 0), 0);
  const weightedRisk = totalValue > 0
    ? Math.round(priced.reduce((s, t) => s + (t.value || 0) * t.risk, 0) / totalValue) : null;
  return { ...w, tokens: priced, totalValue, weightedRisk, generatedAt: new Date().toISOString() };
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/api/scan') return json(res, 200, await scan());
    if (url.pathname === '/api/wallet') return json(res, 200, await walletReport(url.searchParams.get('address') || ''));
    if (url.pathname === '/api/pools') {
      if (!cg.hasKey()) return json(res, 200, { available: false,
        note: 'Set COINGECKO_API_KEY (free Demo key works) to unlock onchain trending pools.' });
      return json(res, 200, { available: true, data: await cg.trendingPools() });
    }
    if (url.pathname === '/api/health') return json(res, 200, { ok: true, coingeckoKey: cg.hasKey() });
    const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const body = await readFile(join(ROOT, file));
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'text/plain' }); res.end(body);
  } catch (e) { json(res, 502, { error: String(e.message || e) }); }
}).listen(PORT, () => console.log(`TailGuard → http://localhost:${PORT}`));
