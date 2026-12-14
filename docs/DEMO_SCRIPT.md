# Demo video script (≤3 min)

0:00 Hook — "51 million tokens live on the long tail. Everyone watches the top 100. TailGuard watches the rest."
0:20 Run `node agent.mjs` live: 470 Solana tokens scanned, decision log appears (counts, top opportunities, highest risk).
0:50 Open dashboard: long-tail board sorted by opportunity; click AVOID filter; read one token's reasons aloud.
1:30 Wallet scan: paste a Solana address → holdings priced by CoinGecko mint lookup, unpriced mints flagged, weighted risk.
2:10 Show scoring transparency: open lib/score.mjs, 4 risk factors, no black box. `--watch` + `--json` for other agents.
2:40 Close — "CoinGecko data drives every score. Solana RPC grounds it in real wallets. It never trades; it decides what deserves human attention."
