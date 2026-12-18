'use strict';
// Santa's coin run: an admin page sets up the coin, a public map shows Santa visiting cities, and each stop is a random airdrop.
// This first version runs in DEMO mode: holders and airdrops are simulated so the whole experience can be seen on Railway.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = require('./route.js');
const PORT = +process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const CLUSTER = process.env.CLUSTER === 'mainnet' ? 'mainnet' : 'devnet'; // the network the coin is launched on
const PUMP_PROGRAM = '6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P';
const PROGRAMS = { mainnet: 'LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj', devnet: 'DRay6fNdQ5J82H7xV6uq2aV3mNrUZ1J4PgSKsWgptcm6' };
// Raydium's own LaunchLab platform, used until you make your own on /admin and set PLATFORM_ID.
const RAYDIUM_PLATFORM = { mainnet: '4Bu96XjU84XjPDSpveTVf6LYGCkfW5FK7SNkREWcEfV4', devnet: '2Jx4KTDrVSdWNazuGpcA8n3ZLTRGGBDxAWhuKe2Xcj2a' };
const B58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const urlEnv = (n) => { const u = String(process.env[n] || '').trim(); return /^https?:\/\//.test(u) ? u : ''; };
const rpcFor = (cluster) => cluster === 'devnet' ? (urlEnv('DEVNET_RPC_URL') || 'https://api.devnet.solana.com') : urlEnv('RPC_URL');
const RPC_METHODS = new Set(['getLatestBlockhash', 'getBlockHeight', 'getAccountInfo', 'getMultipleAccounts', 'getBalance', 'getSlot', 'simulateTransaction', 'sendTransaction', 'getSignatureStatuses', 'getTransaction', 'getGenesisHash', 'getFeeForMessage', 'getMinimumBalanceForRentExemption', 'getRecentPrioritizationFees', 'getTokenAccountBalance', 'getTokenAccountsByOwner', 'getEpochInfo', 'getVersion']);
const IMG_DIR = path.join(DATA_DIR, 'images'), META_DIR = path.join(DATA_DIR, 'metadata');
fs.mkdirSync(IMG_DIR, { recursive: true }); fs.mkdirSync(META_DIR, { recursive: true });
const MODE = process.env.MODE === 'devnet' ? 'devnet' : 'demo'; // real modes come next
fs.mkdirSync(DATA_DIR, { recursive: true });

const defaults = () => ({ coin: null, run: { status: 'idle', startedAt: 0, legSec: 20, dwellSec: 10, amount: '1,000,000', results: [] } });
let state = defaults();
try { state = Object.assign(defaults(), JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'))); } catch (e) {}
const save = () => { const t = STATE_FILE + '.tmp'; fs.writeFileSync(t, JSON.stringify(state)); fs.renameSync(t, STATE_FILE); };

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const fakeAddress = () => { let s = ''; const b = crypto.randomBytes(44); for (let i = 0; i < 44; i++) s += B58[b[i] % 58]; return s; };
const holderCount = () => { // grows while the run goes, demo only
  if (state.run.status === 'idle') return 0;
  return 40 + Math.min(260, Math.floor((Date.now() - state.run.startedAt) / 4000));
};

function timing() { return { leg: state.run.legSec * 1000, dwell: state.run.dwellSec * 1000 }; }
function tickRun() {
  const r = state.run; if (r.status !== 'running') return;
  const { leg, dwell } = timing(), elapsed = Date.now() - r.startedAt; let changed = false;
  for (let i = 0; i < R.STOPS.length; i++) {
    if (elapsed >= R.arrival(i, leg, dwell) && !r.results.some((x) => x.stop === i)) {
      r.results.push({ stop: i, city: R.STOPS[i].name, winner: fakeAddress(), amount: r.amount, symbol: state.coin ? state.coin.symbol : '', at: Date.now(), demo: true });
      changed = true;
    }
  }
  if (elapsed >= R.endMs(leg, dwell)) { r.status = 'done'; changed = true; }
  if (changed) save();
}
setInterval(tickRun, 500).unref();

/* ---------- http ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };
const DIST_LAUNCH = path.join(__dirname, 'dist', 'launch.js');
const STATIC = { '/': 'index.html', '/admin': 'admin.html', '/app.js': 'app.js', '/admin.js': 'admin.js', '/style.css': 'style.css', '/site.css': 'site.css', '/route.js': 'route.js', '/logo.png': 'logo.png', '/favicon.png': 'favicon.png' };
const SEC = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' };
function send(res, code, body, headers) {
  const isStr = typeof body === 'string';
  res.writeHead(code, Object.assign({ 'Content-Type': isStr ? 'text/plain; charset=utf-8' : 'application/json', 'Cache-Control': 'no-store' }, SEC, headers));
  res.end(isStr ? body : JSON.stringify(body));
}
const hits = new Map();
function limited(key, max) { const now = Date.now(), h = (hits.get(key) || []).filter((t) => now - t < 60000); h.push(now); hits.set(key, h); return h.length > max; }
setInterval(() => hits.clear(), 300000).unref();
function body(req, res, max) {
  return new Promise((ok) => {
    let n = 0; const chunks = [];
    req.on('data', (c) => { n += c.length; if (n > (max || 20000)) { send(res, 413, { error: 'Too big.' }); req.destroy(); ok(null); } else chunks.push(c); });
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(chunks).toString() || '{}')); } catch (e) { send(res, 400, { error: 'Bad JSON.' }); ok(null); } });
  });
}
function authed(req, res) {
  const want = String(process.env.ADMIN_TOKEN || '');
  if (want.length < 8) { send(res, 503, { error: 'Admin is off. Set ADMIN_TOKEN (8+ characters) on the server.' }); return false; }
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (limited('adm:' + ip, 30)) { send(res, 429, { error: 'Too many tries. Wait a minute.' }); return false; }
  const got = Buffer.from(String(req.headers['x-admin-token'] || '')), exp = Buffer.from(want);
  if (got.length !== exp.length || !crypto.timingSafeEqual(got, exp)) { send(res, 401, { error: 'Wrong password.' }); return false; }
  return true;
}
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const num = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? Math.max(a, Math.min(b, Math.round(x))) : d; };

function baseUrl(req) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/+$/, '');
  return (String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() || 'http') + '://' + req.headers.host;
}
function launchConfig() {
  const own = String(process.env.PLATFORM_ID || '').trim();
  return { cluster: CLUSTER, program: PROGRAMS[CLUSTER], pumpProgram: PUMP_PROGRAM, platformId: B58_RE.test(own) ? own : RAYDIUM_PLATFORM[CLUSTER], ownPlatform: B58_RE.test(own), proxy: !!rpcFor(CLUSTER) && (CLUSTER === 'mainnet' || !!urlEnv('DEVNET_RPC_URL')), maxBuy: 10 };
}
// Forwards one JSON-RPC call to this site's RPC, so a private RPC address never reaches the browser.
async function rpcProxy(req, res, cluster) {
  const target = cluster === CLUSTER ? rpcFor(cluster) : '';
  if (!target) return send(res, 404, { error: 'No RPC is set up here for ' + cluster + '.' });
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (limited('rpc:' + ip, 3000)) return send(res, 429, { error: 'Too many requests.' });
  const b = await body(req, res); if (!b) return;
  if (Array.isArray(b) || !RPC_METHODS.has(b.method)) return send(res, 400, { error: 'That call is not allowed.' });
  try {
    const r = await fetch(target, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: b.id == null ? 1 : b.id, method: b.method, params: Array.isArray(b.params) ? b.params : [] }), signal: AbortSignal.timeout(20000) });
    res.writeHead(r.status === 429 ? 429 : 200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(await r.text());
  } catch (e) { send(res, 502, { error: 'The RPC did not answer.' }); }
}
// The coin's image and token details, saved on this server so the launch can point at them.
// Optional links on the coin: https only, and the X and Telegram links must really point to those sites.
const LINK_HOSTS = { website: null, twitter: /^(www\.|mobile\.)?(x|twitter)\.com$/, telegram: /^(www\.)?(t\.me|telegram\.me)$/ };
function cleanLinks(src) {
  const out = {}; src = src && typeof src === 'object' ? src : {};
  for (const k of Object.keys(LINK_HOSTS)) {
    const v = String(src[k] == null ? '' : src[k]).trim(); if (!v) continue;
    let u; try { u = new URL(v); } catch (e) { return { error: 'The ' + k + ' link is not a valid address.' }; }
    if (u.protocol !== 'https:' || u.username || u.password || v.length > 300) return { error: 'The ' + k + ' link must start with https:// and be under 300 characters.' };
    if (LINK_HOSTS[k] && !LINK_HOSTS[k].test(u.hostname.toLowerCase())) return { error: 'The ' + k + ' link must be on ' + (k === 'twitter' ? 'x.com' : 't.me') + '.' };
    out[k] = u.href;
  }
  return { links: out };
}
async function metadata(req, res, b) {
  const m = /^data:image\/png;base64,([A-Za-z0-9+\/=]+)$/.exec(String(b.logo || '')), logo = m ? Buffer.from(m[1], 'base64') : null;
  if (!logo || logo.length < 100 || logo.length > 1.3 * 1024 * 1024 || logo.subarray(0, 4).toString('hex') !== '89504e47') return send(res, 400, { error: 'The coin image must be a PNG under 1 MB.' });
  const iw = logo.readUInt32BE(16), ih = logo.readUInt32BE(20);
  if (iw < 64 || ih < 64 || iw > 1024 || ih > 1024) return send(res, 400, { error: 'The coin image must be between 64 and 1024 px.' });
  const name = clean(b.name, 32), symbol = clean(b.symbol, 10), description = clean(b.description, 500);
  if (!name || !/^[A-Za-z0-9._-]{1,10}$/.test(symbol)) return send(res, 400, { error: 'Give the coin a name and a ticker of 1 to 10 letters or digits.' });
  const lk = cleanLinks(b.links); if (lk.error) return send(res, 400, { error: lk.error });
  const id = crypto.randomBytes(8).toString('hex'), base = baseUrl(req), L = lk.links;
  fs.writeFileSync(path.join(IMG_DIR, id + '.png'), logo);
  fs.writeFileSync(path.join(META_DIR, id + '.json'), JSON.stringify({ name, symbol, description, image: base + '/images/' + id + '.png', external_url: L.website || base, website: L.website, twitter: L.twitter, telegram: L.telegram, extensions: L }, null, 2));
  send(res, 201, { uri: base + '/metadata/' + id + '.json', image: base + '/images/' + id + '.png' });
}
// After the wallet launched the coin: read the transaction from the chain before putting the coin on the site.
async function launched(req, res, b) {
  const mint = clean(b.mint, 44), sig = clean(b.signature, 100), target = rpcFor(CLUSTER);
  if (!B58_RE.test(mint) || !/^[1-9A-HJ-NP-Za-km-z]{64,90}$/.test(sig)) return send(res, 400, { error: 'Missing the coin address or the launch signature.' });
  if (!target) return send(res, 503, { error: 'Set RPC_URL so the server can check the launch.' });
  let tx = null;
  for (let i = 0; i < 6 && !tx; i++) {
    try { const r = await (await fetch(target, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getTransaction', params: [sig, { encoding: 'json', maxSupportedTransactionVersion: 0, commitment: 'confirmed' }] }), signal: AbortSignal.timeout(15000) })).json(); tx = r.result; } catch (e) { /* try again */ }
    if (!tx) await new Promise((r) => setTimeout(r, 1500));
  }
  if (!tx || tx.meta.err) return send(res, 400, { error: 'That launch transaction was not found or it failed.' });
  const keys = tx.transaction.message.accountKeys.concat((tx.meta.loadedAddresses || {}).writable || [], (tx.meta.loadedAddresses || {}).readonly || []);
  const pump = b.venue === 'pump';
  if (!keys.includes(mint) || !keys.includes(pump ? PUMP_PROGRAM : PROGRAMS[CLUSTER])) return send(res, 400, { error: 'That transaction is not a ' + (pump ? 'pump.fun' : 'LaunchLab') + ' launch of this coin.' });
  const lk = cleanLinks(b.links); if (lk.error) return send(res, 400, { error: lk.error });
  const ch = b.charity && typeof b.charity === 'object' ? b.charity : null;
  const charity = ch && B58_RE.test(String(ch.wallet || '')) && Number.isInteger(ch.bps) && ch.bps >= 100 && ch.bps <= 9900
    ? { name: clean(ch.name, 60), wallet: ch.wallet, bps: ch.bps, url: /^https:\/\//.test(ch.url || '') ? clean(ch.url, 300) : '', locked: !!ch.locked } : null;
  const link = pump ? (CLUSTER === 'mainnet' ? 'https://pump.fun/coin/' + mint : 'https://explorer.solana.com/address/' + mint + '?cluster=devnet') : CLUSTER === 'mainnet' ? 'https://raydium.io/launchpad/token/?mint=' + mint : 'https://explorer.solana.com/address/' + mint + '?cluster=devnet';
  state.coin = { name: clean(b.name, 32), symbol: clean(b.symbol, 10).replace(/^\$/, ''), mint, image: /^https:\/\//.test(b.image || '') ? clean(b.image, 300) : '', link, signature: sig, venue: pump ? 'pump' : 'launchlab', charity, cluster: CLUSTER, links: lk.links, createdAt: Date.now() };
  save(); send(res, 200, publicState());
}

/* ---------- holder pins: sign in with a wallet, enter a ZIP, appear on the map ---------- */
const pins = state.pins = state.pins || {}; // wallet -> { lat, lng, st, at }
const challenges = new Map();
const zipApi = () => (process.env.ZIP_API || 'https://api.zippopotam.us/us/').replace(/\/?$/, '/');
function b58decode(s) {
  let n = 0n; for (const ch of s) { const i = B58.indexOf(ch); if (i < 0) return null; n = n * 58n + BigInt(i); }
  let hex = n.toString(16); if (hex.length % 2) hex = '0' + hex; let out = Buffer.from(hex, 'hex');
  for (const ch of s) { if (ch === '1') out = Buffer.concat([Buffer.from([0]), out]); else break; }
  return out;
}
function verifySig(wallet, message, sigB64) {
  try {
    const key = b58decode(wallet), sig = Buffer.from(String(sigB64), 'base64');
    if (!key || key.length !== 32 || sig.length !== 64) return false;
    const pub = crypto.createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), key]), format: 'der', type: 'spki' });
    return crypto.verify(null, Buffer.from(message), pub, sig);
  } catch (e) { return false; }
}
const pinMessage = (wallet, nonce, expires, action) => 'Santa map: ' + action + ' my pin\nWallet: ' + wallet + '\nNonce: ' + nonce + '\nExpires: ' + expires;
// Is this wallet a holder? Demo mode says yes to everyone. Otherwise the coin's token balance is read from the chain (not yet tested against a live network).
async function isHolder(wallet) {
  if (MODE === 'demo') return true;
  const mint = state.coin && state.coin.mint, target = rpcFor(CLUSTER);
  if (!mint || !target) return false;
  try {
    const r = await (await fetch(target, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getTokenAccountsByOwner', params: [wallet, { mint }, { encoding: 'jsonParsed' }] }), signal: AbortSignal.timeout(15000) })).json();
    return ((r.result && r.result.value) || []).some((a) => +a.account.data.parsed.info.tokenAmount.uiAmount > 0);
  } catch (e) { return false; }
}
// Only the middle of the ZIP area is kept, rounded to about 10 km, with the state. The ZIP itself is never stored.
async function lookupZip(zip) {
  const r = await fetch(zipApi() + zip, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) return null; const j = await r.json(), pl = j.places && j.places[0]; if (!pl) return null;
  const lat = Math.round(+pl.latitude * 10) / 10, lng = Math.round(+pl.longitude * 10) / 10;
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng, st: String(pl['state abbreviation'] || '').slice(0, 2) } : null;
}
const shortAddr = (a) => a.slice(0, 4) + '...' + a.slice(-4);
function publicPins() { return Object.keys(pins).map((w) => ({ who: shortAddr(w), lat: pins[w].lat, lng: pins[w].lng, st: pins[w].st })); }
async function pinChallenge(req, res, url) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (limited('pc:' + ip, 20)) return send(res, 429, { error: 'Too many tries. Wait a minute.' });
  const wallet = url.searchParams.get('wallet') || '', action = url.searchParams.get('action') === 'remove' ? 'remove' : 'add';
  if (!B58_RE.test(wallet)) return send(res, 400, { error: 'That is not a wallet address.' });
  const nonce = crypto.randomBytes(12).toString('hex'), expires = Date.now() + 5 * 60000;
  challenges.set(nonce, { wallet, expires, action }); if (challenges.size > 5000) challenges.clear();
  send(res, 200, { nonce, expires, message: pinMessage(wallet, nonce, expires, action) });
}
async function pinSave(req, res) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (limited('ps:' + ip, 10)) return send(res, 429, { error: 'Too many tries. Wait a minute.' });
  const b = await body(req, res); if (!b) return;
  const ch = challenges.get(String(b.nonce)); challenges.delete(String(b.nonce)); // one use
  if (!ch || ch.wallet !== b.wallet || ch.expires < Date.now()) return send(res, 401, { error: 'That sign-in expired. Press the button again.' });
  if (!verifySig(b.wallet, pinMessage(b.wallet, b.nonce, ch.expires, ch.action), b.signature)) return send(res, 401, { error: 'The signature did not match this wallet.' });
  if (ch.action === 'remove') { delete pins[b.wallet]; save(); return send(res, 200, { ok: true, pins: publicPins() }); }
  if (!/^\d{5}$/.test(String(b.zip))) return send(res, 400, { error: 'Enter a 5 digit US ZIP code.' });
  if (!(await isHolder(b.wallet))) return send(res, 403, { error: 'This wallet does not hold the coin yet.' });
  if (!pins[b.wallet] && Object.keys(pins).length >= 2000) return send(res, 503, { error: 'The map is full.' });
  let place = null; try { place = await lookupZip(String(b.zip)); } catch (e) { /* below */ }
  if (!place) return send(res, 400, { error: 'That ZIP code was not found.' });
  pins[b.wallet] = Object.assign(place, { at: Date.now() }); save(); send(res, 200, { ok: true, pins: publicPins() });
}

function publicState() {
  const { leg, dwell } = timing(), r = state.run, elapsed = r.status === 'idle' ? -1 : Date.now() - r.startedAt;
  return { mode: MODE, now: Date.now(), coin: state.coin, status: r.status, startedAt: r.startedAt, legMs: leg, dwellMs: dwell, amount: r.amount, results: r.results.slice(-50), holders: holderCount(), santa: R.where(elapsed, leg, dwell), stops: R.STOPS.length };
}

const server = http.createServer(async (req, res) => {
  try {
    const p = new URL(req.url, 'http://x').pathname;
    if (req.method === 'GET' && p === '/api/state') return send(res, 200, publicState());
    if (req.method === 'GET' && p === '/api/pins') return send(res, 200, { pins: publicPins() });
    if (req.method === 'GET' && p === '/api/pin/challenge') return await pinChallenge(req, res, new URL(req.url, 'http://x'));
    if (req.method === 'POST' && p === '/api/pin') return await pinSave(req, res);
    if (req.method === 'GET' && p === '/api/health') return send(res, 200, { ok: true });
    { const m = /^\/api\/rpc\/(mainnet|devnet)$/.exec(p); if (m && req.method === 'POST') return await rpcProxy(req, res, m[1]); }
    if (req.method === 'GET' && p === '/api/launch-config') return send(res, 200, launchConfig());
    if (req.method === 'POST' && p.startsWith('/api/admin/')) {
      if (!authed(req, res)) return;
      const b = await body(req, res, p === '/api/admin/metadata' ? 2 * 1024 * 1024 : 20000); if (!b) return;
      if (p === '/api/admin/check') return send(res, 200, { ok: true, mode: MODE });
      if (p === '/api/admin/metadata') return await metadata(req, res, b);
      if (p === '/api/admin/launched') return await launched(req, res, b);
      if (p === '/api/admin/locked') { if (!state.coin || !state.coin.charity) return send(res, 400, { error: 'No charity split on this coin.' }); state.coin.charity.locked = true; save(); return send(res, 200, publicState()); }
      if (p === '/api/admin/coin') {
        const name = clean(b.name, 32), symbol = clean(b.symbol, 10).replace(/^\$/, ''), mint = clean(b.mint, 44), image = clean(b.image, 300), link = clean(b.link, 300);
        if (!name || !/^[A-Za-z0-9]{1,10}$/.test(symbol)) return send(res, 400, { error: 'Give the coin a name and a ticker of 1 to 10 letters or digits.' });
        if (mint && !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint)) return send(res, 400, { error: 'That mint address is not valid.' });
        if (image && !/^https:\/\//.test(image)) return send(res, 400, { error: 'The image must be an https link.' });
        if (link && !/^https:\/\//.test(link)) return send(res, 400, { error: 'The buy link must be an https link.' });
        const lk2 = cleanLinks(b.links); if (lk2.error) return send(res, 400, { error: lk2.error });
        state.coin = { name, symbol, mint, image, link, links: lk2.links, createdAt: Date.now() }; save(); return send(res, 200, publicState());
      }
      if (p === '/api/admin/start') {
        if (!state.coin) return send(res, 400, { error: 'Create the coin first.' });
        if (state.run.status === 'running') return send(res, 409, { error: 'The run is already going.' });
        const delaySec = num(b.delaySec, 0, 3600, 5);
        state.run = { status: 'running', startedAt: Date.now() + delaySec * 1000, legSec: num(b.legSec, 5, 600, 20), dwellSec: num(b.dwellSec, 3, 600, 10), amount: clean(b.amount, 30) || '1,000,000', results: [] };
        save(); return send(res, 200, publicState());
      }
      if (p === '/api/admin/reset') { const keep = state.pins; state = defaults(); state.pins = pins; for (const k of Object.keys(pins)) delete pins[k]; save(); return send(res, 200, publicState()); }
      return send(res, 404, { error: 'Not found.' });
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
    if (p === '/launch.js') { if (!fs.existsSync(DIST_LAUNCH)) return send(res, 404, 'Not built yet. Run npm run build.'); res.writeHead(200, { 'Content-Type': TYPES['.js'], 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' }); return res.end(fs.readFileSync(DIST_LAUNCH)); }
    { const mm = /^\/(metadata\/([a-f0-9]{16})\.json|images\/([a-f0-9]{16})\.png)$/.exec(p);
      if (mm) { const f = mm[2] ? path.join(META_DIR, mm[2] + '.json') : path.join(IMG_DIR, mm[3] + '.png'); try { const d = fs.readFileSync(f); res.writeHead(200, { 'Content-Type': mm[2] ? 'application/json; charset=utf-8' : 'image/png', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=300', 'X-Content-Type-Options': 'nosniff' }); return res.end(d); } catch (e) { return send(res, 404, 'Not found'); } } }
    const f = STATIC[p];
    if (f) { const extra = p === '/admin' ? { 'X-Robots-Tag': 'noindex' } : {}; res.writeHead(200, Object.assign({ 'Content-Type': TYPES[path.extname(f)], 'Cache-Control': 'no-cache' }, SEC, extra)); return res.end(fs.readFileSync(path.join(__dirname, f))); }
    send(res, 404, 'Not found');
  } catch (e) { console.error(e); send(res, 500, { error: 'Something went wrong.' }); }
});
if (require.main === module) server.listen(PORT, '0.0.0.0', () => console.log('Santa run on ' + PORT + ' (' + MODE + ' mode)'));
module.exports = server;
