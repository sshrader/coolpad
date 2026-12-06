'use strict';
// Santa's coin run: an admin page sets up the coin, a public map shows Santa visiting cities, and each stop is a random airdrop.
// This first version runs in DEMO mode: holders and airdrops are simulated so the whole experience can be seen on Railway.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = require('./route.js');
const PORT = +process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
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
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
const STATIC = { '/': 'index.html', '/admin': 'admin.html', '/app.js': 'app.js', '/admin.js': 'admin.js', '/style.css': 'style.css', '/route.js': 'route.js' };
const SEC = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' };
function send(res, code, body, headers) {
  const isStr = typeof body === 'string';
  res.writeHead(code, Object.assign({ 'Content-Type': isStr ? 'text/plain; charset=utf-8' : 'application/json', 'Cache-Control': 'no-store' }, SEC, headers));
  res.end(isStr ? body : JSON.stringify(body));
}
const hits = new Map();
function limited(key, max) { const now = Date.now(), h = (hits.get(key) || []).filter((t) => now - t < 60000); h.push(now); hits.set(key, h); return h.length > max; }
setInterval(() => hits.clear(), 300000).unref();
function body(req, res) {
  return new Promise((ok) => {
    let n = 0; const chunks = [];
    req.on('data', (c) => { n += c.length; if (n > 20000) { send(res, 413, { error: 'Too big.' }); req.destroy(); ok(null); } else chunks.push(c); });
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

function publicState() {
  const { leg, dwell } = timing(), r = state.run, elapsed = r.status === 'idle' ? -1 : Date.now() - r.startedAt;
  return { mode: MODE, now: Date.now(), coin: state.coin, status: r.status, startedAt: r.startedAt, legMs: leg, dwellMs: dwell, amount: r.amount, results: r.results.slice(-50), holders: holderCount(), santa: R.where(elapsed, leg, dwell), stops: R.STOPS.length };
}

const server = http.createServer(async (req, res) => {
  try {
    const p = new URL(req.url, 'http://x').pathname;
    if (req.method === 'GET' && p === '/api/state') return send(res, 200, publicState());
    if (req.method === 'GET' && p === '/api/health') return send(res, 200, { ok: true });
    if (req.method === 'POST' && p.startsWith('/api/admin/')) {
      if (!authed(req, res)) return;
      const b = await body(req, res); if (!b) return;
      if (p === '/api/admin/check') return send(res, 200, { ok: true, mode: MODE });
      if (p === '/api/admin/coin') {
        const name = clean(b.name, 32), symbol = clean(b.symbol, 10).replace(/^\$/, ''), mint = clean(b.mint, 44), image = clean(b.image, 300), link = clean(b.link, 300);
        if (!name || !/^[A-Za-z0-9]{1,10}$/.test(symbol)) return send(res, 400, { error: 'Give the coin a name and a ticker of 1 to 10 letters or digits.' });
        if (mint && !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint)) return send(res, 400, { error: 'That mint address is not valid.' });
        if (image && !/^https:\/\//.test(image)) return send(res, 400, { error: 'The image must be an https link.' });
        if (link && !/^https:\/\//.test(link)) return send(res, 400, { error: 'The buy link must be an https link.' });
        state.coin = { name, symbol, mint, image, link, createdAt: Date.now() }; save(); return send(res, 200, publicState());
      }
      if (p === '/api/admin/start') {
        if (!state.coin) return send(res, 400, { error: 'Create the coin first.' });
        if (state.run.status === 'running') return send(res, 409, { error: 'The run is already going.' });
        const delaySec = num(b.delaySec, 0, 3600, 5);
        state.run = { status: 'running', startedAt: Date.now() + delaySec * 1000, legSec: num(b.legSec, 5, 600, 20), dwellSec: num(b.dwellSec, 3, 600, 10), amount: clean(b.amount, 30) || '1,000,000', results: [] };
        save(); return send(res, 200, publicState());
      }
      if (p === '/api/admin/reset') { state = defaults(); save(); return send(res, 200, publicState()); }
      return send(res, 404, { error: 'Not found.' });
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
    const f = STATIC[p];
    if (f) { const extra = p === '/admin' ? { 'X-Robots-Tag': 'noindex' } : {}; res.writeHead(200, Object.assign({ 'Content-Type': TYPES[path.extname(f)], 'Cache-Control': 'no-cache' }, SEC, extra)); return res.end(fs.readFileSync(path.join(__dirname, f))); }
    send(res, 404, 'Not found');
  } catch (e) { console.error(e); send(res, 500, { error: 'Something went wrong.' }); }
});
if (require.main === module) server.listen(PORT, '0.0.0.0', () => console.log('Santa run on ' + PORT + ' (' + MODE + ' mode)'));
module.exports = server;
