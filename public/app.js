const $ = s => document.querySelector(s);
const fmt = n => n == null ? '—' : Math.abs(n) >= 1e9 ? '$' + (n/1e9).toFixed(2) + 'B'
  : Math.abs(n) >= 1e6 ? '$' + (n/1e6).toFixed(2) + 'M' : Math.abs(n) >= 1e3 ? '$' + (n/1e3).toFixed(1) + 'K' : '$' + Number(n).toFixed(2);
let tokens = [], filter = 'ALL';

function render() {
  const q = $('#q').value.toLowerCase();
  $('#rows').innerHTML = tokens
    .filter(t => (filter === 'ALL' || t.verdict === filter) && t.symbol.toLowerCase().includes(q))
    .slice(0, 120).map(t => `<tr><td><b>${t.symbol.toUpperCase()}</b> ${t.name}</td>
      <td>$${t.price?.toPrecision(4) ?? '—'}</td><td>${fmt(t.market_cap)}</td><td>${fmt(t.total_volume)}</td>
      <td style="color:${t.price_change_percentage_24h >= 0 ? '#7ee787' : '#ff7b72'}">${t.price_change_percentage_24h?.toFixed(1) ?? '—'}%</td>
      <td>${(t.liqRatio * 100).toFixed(2)}%</td>
      <td><span class="meter"><i style="width:${t.risk}%"></i></span> ${t.risk}</td><td>${t.opportunity}</td>
      <td><span class="badge ${t.verdict}">${t.verdict}</span></td><td>${t.reasons[0]}</td></tr>`).join('');
}
document.querySelectorAll('.filters button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.filters button').forEach(x => x.classList.remove('on'));
  b.classList.add('on'); filter = b.dataset.f; render();
});
$('#q').oninput = render;

fetch('/api/scan').then(r => r.json()).then(d => {
  if (d.error) throw new Error(d.error);
  tokens = d.tokens;
  $('#boardMeta').textContent = `— ${d.scanned} long-tail tokens of ${d.universe} Solana-ecosystem names · ${new Date(d.generatedAt).toLocaleTimeString()}`;
  const c = d.decision.counts;
  $('#decisionBody').innerHTML = `Scanned <b>${d.decision.scanned}</b> tokens →
    ${Object.entries(c).map(([k, v]) => `<span class="badge ${k}">${k} ${v}</span>`).join(' ')}
    <br>Top opportunities: <b>${d.decision.topOpportunities}</b>
    <br>Highest risk: <b>${d.decision.highestRisk}</b><br><span class="sub">${d.decision.note}</span>`;
  render();
}).catch(e => $('#decisionBody').innerHTML = `<span class="err">Live scan failed: ${e.message}. CoinGecko keyless tier is rate-limited — retry in a minute or set COINGECKO_API_KEY.</span>`);

$('#walletForm').onsubmit = async e => {
  e.preventDefault();
  const a = $('#walletInput').value.trim();
  $('#walletBody').textContent = 'Reading Solana mainnet + pricing mints on CoinGecko…';
  const d = await (await fetch('/api/wallet?address=' + encodeURIComponent(a))).json();
  if (d.error) { $('#walletBody').innerHTML = `<span class="err">${d.error}</span>`; return; }
  $('#walletBody').innerHTML = `<p><b>${d.sol.toFixed(4)} SOL</b> · priced holdings ${fmt(d.totalValue)} ·
    value-weighted risk <b>${d.weightedRisk ?? '—'}/100</b></p>` +
    (d.tokens.length ? `<table><thead><tr><th>Mint</th><th>Amount</th><th>Price</th><th>Value</th><th>Risk</th><th>Verdict</th><th>Why</th></tr></thead>
      <tbody>${d.tokens.map(t => `<tr><td title="${t.mint}">${t.mint.slice(0, 4)}…${t.mint.slice(-4)}</td><td>${t.amount}</td>
        <td>${t.price ? '$' + t.price.toPrecision(4) : 'unpriced'}</td><td>${fmt(t.value)}</td><td>${t.risk}</td>
        <td><span class="badge ${t.verdict}">${t.verdict}</span></td><td>${t.reasons[0]}</td></tr>`).join('')}</tbody></table>`
      : '<p>No SPL tokens in this wallet.</p>');
};
