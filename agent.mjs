#!/usr/bin/env node
// TailGuard agent: autonomous long-tail scanner.
//   node agent.mjs                  one scan, human-readable decision log
//   node agent.mjs --json           machine-readable output (for other agents)
//   node agent.mjs --watch 900      rescan every 900s, alert only on changes
//   node agent.mjs --wallet <addr>  risk-report a Solana wallet
import { cg } from './lib/coingecko.mjs';
import { walletHoldings } from './lib/solana.mjs';
import { scoreToken, decisionLog, fmt } from './lib/score.mjs';

const args = process.argv.slice(2);
const has = f => args.includes(f);
const val = f => args[args.indexOf(f) + 1];

async function scan() {
  const [p1, p2] = await Promise.all([cg.solanaMarkets(1), cg.solanaMarkets(2).catch(() => [])]);
  const tail = [...p1, ...p2].filter(t => t.market_cap > 0).slice(30)
    .map(t => ({ symbol: t.symbol, name: t.name, price: t.current_price, market_cap: t.market_cap,
      total_volume: t.total_volume, price_change_percentage_24h: t.price_change_percentage_24h, ...scoreToken(t) }));
  return { decision: decisionLog(tail), tokens: tail.sort((a, b) => b.opportunity - a.opportunity) };
}

function print({ decision, tokens }) {
  console.log(`\n🦎 TailGuard decision log — ${decision.ts}`);
  console.log(`Scanned ${decision.scanned} Solana long-tail tokens:`, decision.counts);
  console.log('Top opportunities:', decision.topOpportunities);
  console.log('Highest risk:     ', decision.highestRisk);
  for (const t of tokens.slice(0, 10))
    console.log(`  ${t.verdict.padEnd(8)} ${t.symbol.toUpperCase().padEnd(10)} risk ${String(t.risk).padStart(3)} opp ${String(t.opportunity).padStart(3)} mcap $${fmt(t.market_cap)} — ${t.reasons[0]}`);
  console.log(decision.note);
}

if (has('--wallet')) {
  const w = await walletHoldings(val('--wallet'));
  console.log(`${w.address}\n${w.sol} SOL, ${w.tokens.length} SPL token(s)`);
  for (const t of w.tokens.slice(0, 15)) {
    let line = `  ${t.mint}  amount ${t.amount}`;
    try { const p = (await cg.tokenPrice(t.mint))[t.mint];
      if (p) line += `  $${p.usd}  value $${fmt(p.usd * t.amount)}`;
      else line += '  UNPRICED on CoinGecko — illiquid long-tail risk';
    } catch (e) { line += `  price lookup failed (${e.message})`; }
    console.log(line);
  }
} else if (has('--watch')) {
  const every = Math.max(60, Number(val('--watch')) || 900) * 1000;
  let prev = '';
  for (;;) {
    try { const r = await scan(); const sig = r.decision.topOpportunities + r.decision.highestRisk;
      if (sig !== prev) { print(r); prev = sig; } else console.log(new Date().toISOString(), 'no change');
    } catch (e) { console.error('scan failed:', e.message); }
    await new Promise(r => setTimeout(r, every));
  }
} else {
  const r = await scan();
  has('--json') ? console.log(JSON.stringify(r, null, 2)) : print(r);
}
