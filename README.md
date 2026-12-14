# 🦎 TailGuard — Solana Long-Tail Risk Agent

**Long Tail Hackathon (CoinGecko API × Superteam) · AI Agents track**

Everyone fights over the top 100 coins. Solana's long tail has millions of tokens — and most of the risk.
TailGuard is an autonomous agent that scans the Solana long tail with live CoinGecko data, scores every token
for **risk** and **opportunity** with transparent rules, explains *why* in plain language, and logs its decision.
It never trades. It tells a human what to research and what to avoid.

## What it does

1. **Long-tail scan** — pulls ~500 Solana-ecosystem markets from the CoinGecko API, drops the top 30,
   scores the rest: market-cap size, volume/market-cap liquidity, 24h volatility, distance from ATH.
2. **Verdicts with reasons** — every token gets `RESEARCH / WATCH / CAUTION / AVOID`, a risk score (0–100),
   an opportunity score (0–100), and human-readable reasons (e.g. *"thin trading: 24h volume is only 0.31%
   of market cap"*). No black box.
3. **Agent decision log** — each scan ends in a decision: counts per verdict, top opportunities, highest
   risks. Run it with `--watch` and it rescans on an interval, alerting only when the picture changes.
   `--json` makes it composable by other agents.
4. **Wallet risk scan** — paste any Solana wallet: TailGuard reads SPL + Token-2022 holdings from Solana
   mainnet RPC, prices each mint through CoinGecko's token-price endpoint, flags **unpriced mints** as
   illiquid long-tail risk, and reports value-weighted portfolio risk.

## Run it (zero dependencies, Node ≥ 18)

```bash
npm start            # web dashboard → http://localhost:4173
node agent.mjs       # one autonomous scan + decision log
node agent.mjs --json
node agent.mjs --watch 900
node agent.mjs --wallet <solana-address>
npm test
```

No API key needed: it runs on CoinGecko's public endpoints (rate-limited, responses cached).
Copy `.env.example` to `.env` and add a free CoinGecko Demo key to raise limits and unlock
onchain trending pools (`/api/pools`).

## How CoinGecko API is used

- `GET /coins/markets?category=solana-ecosystem` — the scan universe (price, market cap, 24h volume,
  24h change, ATH distance for ~500 tokens). This data *is* the product: every score derives from it.
- `GET /simple/token_price/solana` — pricing wallet mints by contract address.
- `GET /onchain/networks/solana/trending_pools` — unlocked when an API key is set.
- Attribution: "Data by CoinGecko" is shown in the UI header and footer, per the attribution guide.

## How Solana is used

- Live Solana-ecosystem market universe (CoinGecko category + Solana mint pricing).
- Solana mainnet JSON-RPC reads: `getBalance`, `getTokenAccountsByOwner` for both the SPL Token and
  Token-2022 programs — real wallet holdings, priced and risk-scored.
- Read-only by design: no signing, no custody, paper-trading-safe.

## Scoring model (transparent, in `lib/score.mjs`)

Risk = size (35) + illiquidity (30) + 24h volatility (20) + ATH drawdown (15), each log/linear-scaled.
Opportunity = tradability (35) + positive momentum (30) + real volume (20) + not-dead-vs-ATH (15),
penalised by risk. Thresholds map to the four verdicts. Unit tests in `test/` pin the behaviour.

## Built during the hackathon

Built from scratch on 14 Dec 2026 for the Long Tail Hackathon. Not financial advice; scores are heuristics
over live market data.
