# Superteam Earn submission draft — TailGuard

Track: **Long Tail: AI Agents with CoinGecko Data**
Listing: https://superteam.fun/earn/listing/long-tail-ai-agents-with-coingecko-data/
Deadline: 15 Dec 2026, 23:59 UTC · Results: 22 Dec

## Project name
TailGuard — Solana Long-Tail Risk Agent

## One-liner
An autonomous agent that scans ~500 Solana long-tail tokens with live CoinGecko data, scores risk vs
opportunity with transparent rules, explains why, and risk-checks any Solana wallet. It never trades.

## Role of the CoinGecko API
Core data engine: `/coins/markets?category=solana-ecosystem` supplies the scan universe (price, mcap,
24h volume/change, ATH distance); `/simple/token_price/solana` prices wallet mints by contract;
`/onchain/networks/solana/trending_pools` unlocks with an API key. Every score derives from CoinGecko data,
attributed in the UI.

## How Solana is used
Solana-ecosystem market universe + Solana mainnet RPC wallet reads (SPL & Token-2022 holdings via
getTokenAccountsByOwner), priced by mint. Read-only, no custody.

## Links (fill before submitting)
- Live demo: <deploy URL or repo link — agent/bot entries may link the repo>
- GitHub repo: <public repo URL>
- Demo video (≤3 min): <YouTube/Loom/X URL>
- X handles: <team X handles>

## Payout wallet (Solana)
92jLNpJbB5UQgAhJs4eJmzrzLxn15V7pXxzWe8GqRDxb

## Checklist
- [ ] Public GitHub repo pushed (no keys committed)
- [ ] 2–4 screenshots/GIFs in README
- [ ] Demo video ≤3 min, public link
- [ ] Submit on Superteam Earn before 15 Dec 23:59 UTC
- [ ] (Optional) Build-in-public post tagging @coingecko_api @superteam
