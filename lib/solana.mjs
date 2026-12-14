// Solana mainnet reads via public JSON-RPC (override with SOLANA_RPC_URL).
const RPC = process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
const TOKEN_PROGRAM = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const TOKEN_2022 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';

async function rpc(method, params) {
  const res = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  const j = await res.json();
  if (j.error) throw new Error(`Solana RPC ${method}: ${j.error.message}`);
  return j.result;
}

export async function walletHoldings(address) {
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) throw new Error('Invalid Solana address');
  const [bal, spl, t22] = await Promise.all([
    rpc('getBalance', [address]),
    rpc('getTokenAccountsByOwner', [address, { programId: TOKEN_PROGRAM }, { encoding: 'jsonParsed' }]),
    rpc('getTokenAccountsByOwner', [address, { programId: TOKEN_2022 }, { encoding: 'jsonParsed' }]).catch(() => ({ value: [] })),
  ]);
  const tokens = [...spl.value, ...t22.value]
    .map(a => a.account.data.parsed.info)
    .map(i => ({ mint: i.mint, amount: i.tokenAmount.uiAmount ?? 0, decimals: i.tokenAmount.decimals }))
    .filter(t => t.amount > 0)
    .sort((a, b) => b.amount - a.amount);
  return { address, sol: bal.value / 1e9, tokens };
}
