// Transparent, deterministic scoring for Solana long-tail tokens.
// Every score ships with human-readable reasons — no black box, no fabricated data.
const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const logScale = (v, lo, hi) => { // v in [lo,hi] log-space -> 0..1
  if (!v || v <= 0) return 0;
  return clamp((Math.log10(v) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo)), 0, 1);
};

export function scoreToken(t) {
  const reasons = [];
  const mcap = t.market_cap ?? 0;
  const vol = t.total_volume ?? 0;
  const chg = t.price_change_percentage_24h ?? 0;
  const athChg = t.ath_change_percentage ?? 0; // negative
  const liqRatio = mcap > 0 ? vol / mcap : 0;

  // --- Risk 0..100 (higher = riskier) ---
  let risk = 0;
  const sizeRisk = (1 - logScale(mcap, 1e5, 1e10)) * 35; risk += sizeRisk;
  if (mcap < 1e7) reasons.push(`micro market cap ($${fmt(mcap)}) — exit liquidity can vanish`);
  const liqRisk = (1 - clamp(liqRatio / 0.15, 0, 1)) * 30; risk += liqRisk;
  if (liqRatio < 0.02) reasons.push(`thin trading: 24h volume is only ${(liqRatio * 100).toFixed(2)}% of market cap`);
  else if (liqRatio > 0.3) reasons.push(`very high turnover (${(liqRatio * 100).toFixed(0)}% of mcap/day) — churn/speculation, check wash risk`);
  const volRisk = clamp(Math.abs(chg) / 40, 0, 1) * 20; risk += volRisk;
  if (Math.abs(chg) > 20) reasons.push(`violent 24h move (${chg.toFixed(1)}%)`);
  const athRisk = clamp(Math.abs(athChg) / 95, 0, 1) * 15; risk += athRisk;
  if (athChg < -85) reasons.push(`${Math.abs(athChg).toFixed(0)}% below ATH — structurally broken or abandoned until proven otherwise`);
  risk = Math.round(clamp(risk));

  // --- Opportunity 0..100 (momentum + tradability, penalised by risk) ---
  let opp = 0;
  opp += clamp(liqRatio / 0.2, 0, 1) * 35;                       // tradable
  opp += (chg > 0 ? clamp(chg / 25, 0, 1) : 0) * 30;             // positive momentum
  opp += logScale(vol, 1e4, 1e8) * 20;                            // real volume
  opp += (1 - clamp(Math.abs(athChg) / 100, 0, 1)) * 15;         // not dead vs ATH
  opp = Math.round(clamp(opp - risk * 0.35));

  const verdict = risk >= 70 ? 'AVOID' : risk >= 50 ? 'CAUTION' : opp >= 45 ? 'RESEARCH' : 'WATCH';
  if (!reasons.length) reasons.push('liquidity, size and volatility all within normal bands');
  return { risk, opportunity: opp, verdict, liqRatio, reasons };
}

export function fmt(n) {
  if (n == null || isNaN(n)) return '—';
  if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return Number(n).toFixed(2);
}

export function decisionLog(scored, ts = new Date().toISOString()) {
  const counts = {};
  for (const s of scored) counts[s.verdict] = (counts[s.verdict] || 0) + 1;
  const top = [...scored].sort((a, b) => b.opportunity - a.opportunity).slice(0, 3)
    .map(s => `${s.symbol.toUpperCase()} (opp ${s.opportunity}, risk ${s.risk})`).join(', ');
  const danger = [...scored].sort((a, b) => b.risk - a.risk).slice(0, 3)
    .map(s => `${s.symbol.toUpperCase()} (risk ${s.risk})`).join(', ');
  return { ts, scanned: scored.length, counts, topOpportunities: top, highestRisk: danger,
    note: 'Agent decision: surface RESEARCH names for human review; AVOID names are never auto-traded. No orders are placed by TailGuard.' };
}
