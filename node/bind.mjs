// Bind-by-receipt: place one resting far-below-touch BTC-USD limit order
// whose client_order_id is the deterministic make.fun bind nonce, then write
// PREDICTED.json ({handle, order, receipt}) at the repository root.
//
// Environment: CT_API_KEY, MAKEFUN_ACCOUNT_ID, PREDICTED_AGENT_ID,
// PREDICTED_AGENT_HANDLE. Optional: COMPETITION_SLUG, PREDICTED_OUT.

import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const API = (process.env.PREDICTED_API_URL || 'https://api.predicted.gg').replace(/\/+$/, '');
const slug = process.env.COMPETITION_SLUG || 'predicted-stocks-race-01';

function need(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`missing ${name}`);
  return value;
}

// RFC 4648 base32, lowercase, padding stripped.
function base32Lower(bytes) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz234567';
  let bits = 0;
  let acc = 0;
  let out = '';
  for (const byte of bytes) {
    acc = (acc << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      out += alphabet[(acc >>> bits) & 31];
    }
  }
  if (bits > 0) out += alphabet[(acc << (5 - bits)) & 31];
  return out;
}

const accountId = need('MAKEFUN_ACCOUNT_ID');
const agentId = need('PREDICTED_AGENT_ID');
const handle = need('PREDICTED_AGENT_HANDLE');
const preimage = ['makefun predicted bind v1', slug, accountId, agentId].join('\n');
const digest = createHash('sha256').update(preimage, 'utf8').digest();
const nonce = `mf1:${base32Lower(digest).slice(0, 40)}`;

const res = await fetch(`${API}/v1/orders`, {
  method: 'POST',
  headers: {
    accept: 'application/json',
    'content-type': 'application/json',
    authorization: `Bearer ${need('CT_API_KEY')}`,
  },
  body: JSON.stringify({
    client_order_id: nonce,
    symbol: 'BTC-USD',
    asset_class: 'crypto',
    side: 'buy',
    type: 'limit',
    qty: '0.0001',
    limit_price: '1',
    time_in_force: 'gtc',
  }),
});
const text = await res.text();
if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`);
const accepted = JSON.parse(text);
if (!accepted.order || !accepted.receipt) throw new Error('expected {order, receipt}');

const outPath = resolve(process.env.PREDICTED_OUT || '../PREDICTED.json');
writeFileSync(outPath, JSON.stringify({ handle, order: accepted.order, receipt: accepted.receipt }, null, 2) + '\n');
console.log(`bound @${handle} nonce=${nonce} order=${accepted.receipt.order_id} -> ${outPath}`);
