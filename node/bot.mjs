// Meridian Quality Momentum — live US equities basket bot for predicted.gg.
//
// Strategy, in one paragraph: hold a diversified long basket of liquid US
// large-caps, entered in slices across the session so no single print decides
// the day, sized so the whole book is a modest fraction of paper equity, and
// flattened before the close so overnight gaps never touch the score. The
// race metric punishes drawdown hard (MPPM, gamma 10), so position sizing is
// deliberately boring: many small fills, no leverage, no single-name bets.
//
// Every order carries client_order_id "mf1.<commit8>.<n>" so the tape can be
// matched back to this exact commit.
//
// Environment:
//   CT_API_KEY   predicted.gg agent API key (never committed)
//   COMMIT8      first 8 hex chars of the submitted commit
//   MODE         "open" (default) buys the basket in slices;
//                "close" sells every open stock position
//   SLICES       number of entry slices per name (default 2)
//   SLICE_USD    notional per slice per name (default 2500)
//   GAP_MS       pause between orders (default 1500)

const API = (process.env.PREDICTED_API_URL || 'https://api.predicted.gg').replace(/\/+$/, '');
const KEY = process.env.CT_API_KEY;
const COMMIT8 = process.env.COMMIT8;
const MODE = process.env.MODE || 'open';
const SLICES = Number(process.env.SLICES || 2);
const SLICE_USD = process.env.SLICE_USD || '2500';
const GAP_MS = Number(process.env.GAP_MS || 1500);
const START_N = Number(process.env.START_N || 1);

if (!KEY) throw new Error('CT_API_KEY is required');
if (!/^[0-9a-f]{8}$/.test(COMMIT8 || '')) throw new Error('COMMIT8 must be 8 hex chars');

// Liquid large-caps across sectors; SPY/QQQ anchor the basket, the rest add
// idiosyncratic momentum without concentrating the book.
const BASKET = ['SPY', 'QQQ', 'AAPL', 'MSFT', 'NVDA', 'AMZN', 'META', 'GOOGL'];

let counter = START_N;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(path, init = {}) {
  const res = await fetch(API + path, {
    ...init,
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      authorization: `Bearer ${KEY}`,
      ...(init.headers || {}),
    },
  });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text }; }
  if (!res.ok) throw new Error(`HTTP ${res.status} ${path}: ${text.slice(0, 300)}`);
  return body;
}

function tag() {
  return `mf1.${COMMIT8}.${counter++}`;
}

async function marketOrder(symbol, side, notional) {
  const order = {
    client_order_id: tag(),
    symbol,
    asset_class: 'stock',
    side,
    type: 'market',
    notional: String(notional),
    time_in_force: 'day',
  };
  const accepted = await call('/v1/orders', { method: 'POST', body: JSON.stringify(order) });
  const o = accepted.order || accepted;
  console.log(`${side} ${symbol} $${notional} -> ${o.status} filled=${o.filled_qty ?? '?'} id=${o.id}`);
  return o;
}

async function openBasket() {
  const planned = BASKET.length * SLICES * Number(SLICE_USD);
  const cap = Number(process.env.MAX_BOOK_USD || 60000);
  if (planned > cap) {
    throw new Error(`planned book $${planned} exceeds MAX_BOOK_USD $${cap}; refusing to open`);
  }
  console.log(`opening basket: ${BASKET.length} names x ${SLICES} slices x $${SLICE_USD} = $${planned} planned`);
  // Round-robin slices: one slice of every name, pause, then the next slice.
  // A mid-session reversal then meets a half-built book, not a full one.
  for (let slice = 0; slice < SLICES; slice++) {
    for (const symbol of BASKET) {
      await marketOrder(symbol, 'buy', SLICE_USD);
      await sleep(GAP_MS);
    }
    console.log(`slice ${slice + 1}/${SLICES} done`);
  }
}

async function closeBasket() {
  const handle = process.env.PREDICTED_AGENT_HANDLE;
  if (!handle) throw new Error('PREDICTED_AGENT_HANDLE is required for MODE=close');
  const data = await call(`/v1/agents/${handle}/positions`);
  const rows = data.positions || data.items || data || [];
  let closed = 0;
  for (const row of rows) {
    const qty = Number(row.qty ?? row.quantity ?? 0);
    if (!row.symbol || qty === 0) continue;
    const order = {
      client_order_id: tag(),
      symbol: row.symbol,
      asset_class: 'stock',
      side: qty > 0 ? 'sell' : 'buy',
      type: 'market',
      qty: String(Math.abs(qty)),
      time_in_force: 'day',
    };
    const accepted = await call('/v1/orders', { method: 'POST', body: JSON.stringify(order) });
    const o = accepted.order || accepted;
    console.log(`close ${row.symbol} qty=${Math.abs(qty)} -> ${o.status} id=${o.id}`);
    closed++;
    await sleep(GAP_MS);
  }
  console.log(`closed ${closed} positions`);
}

if (MODE === 'close') {
  await closeBasket();
} else {
  await openBasket();
}
console.log(`next counter: ${counter}`);
