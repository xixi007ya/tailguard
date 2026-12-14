import { test } from 'node:test';
import assert from 'node:assert';
import { scoreToken, decisionLog } from '../lib/score.mjs';

test('liquid large-cap scores low risk', () => {
  const s = scoreToken({ market_cap: 5e9, total_volume: 5e8, price_change_percentage_24h: 3, ath_change_percentage: -20 });
  assert.ok(s.risk < 35, `risk ${s.risk}`); assert.notEqual(s.verdict, 'AVOID');
});
test('micro-cap illiquid token is AVOID with reasons', () => {
  const s = scoreToken({ market_cap: 2e5, total_volume: 500, price_change_percentage_24h: -45, ath_change_percentage: -97 });
  assert.equal(s.verdict, 'AVOID'); assert.ok(s.reasons.length >= 2);
});
test('decision log summarises verdicts', () => {
  const log = decisionLog([{ symbol: 'a', verdict: 'RESEARCH', risk: 20, opportunity: 60 },
    { symbol: 'b', verdict: 'AVOID', risk: 90, opportunity: 0 }]);
  assert.equal(log.scanned, 2); assert.equal(log.counts.AVOID, 1);
});
