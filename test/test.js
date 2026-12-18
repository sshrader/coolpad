'use strict';
process.env.DATA_DIR = require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'coolpad-'));
process.env.ADMIN_TOKEN = 'secret-token-123';
const http = require('http'), crypto = require('crypto');
const zipServer = http.createServer((req, res) => { if (req.url === '/us/60601') { res.end(JSON.stringify({ places: [{ latitude: '41.8858', longitude: '-87.6181', 'state abbreviation': 'IL' }] })); } else { res.writeHead(404); res.end('{}'); } });

const R = require('../route.js'), server = require('../server.js');
let failed = 0; const check = (n, ok) => { console.log((ok ? 'PASS ' : 'FAIL ') + n); if (!ok) failed++; };
(async () => {
  check('Santa waits before takeoff', R.where(-5000, 20000, 10000).state === 'waiting');
  check('Santa flies first', R.where(5000, 20000, 10000).state === 'flying');
  check('Santa lands and visits', R.where(25000, 20000, 10000).state === 'visiting' && R.where(25000, 20000, 10000).next === 0);
  check('the run ends', R.where(R.endMs(20000, 10000) + 1, 20000, 10000).state === 'done');
  await new Promise((ok) => zipServer.listen(0, '127.0.0.1', ok)); process.env.ZIP_API = 'http://127.0.0.1:' + zipServer.address().port + '/us/';
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const base = 'http://127.0.0.1:' + server.address().port;
  const post = (p, b, t) => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin-Token': t === undefined ? 'secret-token-123' : t }, body: JSON.stringify(b || {}) });
  { const r = await fetch(base + '/logo.png'); check('logo is a PNG', r.headers.get('content-type') === 'image/png' && (await r.arrayBuffer()).byteLength > 1000); }
  for (const p of ['/', '/admin', '/app.js', '/admin.js', '/style.css', '/site.css', '/route.js', '/logo.png', '/favicon.png', '/api/state', '/api/health']) check('serves ' + p, (await fetch(base + p)).status === 200);
  check('admin refuses a wrong password', (await post('/api/admin/check', {}, 'nope')).status === 401);
  check('admin refuses no password', (await post('/api/admin/coin', {}, '')).status === 401);
  check('start needs a coin first', (await post('/api/admin/start', {})).status === 400);
  check('a bad ticker is refused', (await post('/api/admin/coin', { name: 'X', symbol: 'bad ticker!' })).status === 400);
  check('a bad link is refused', (await post('/api/admin/coin', { name: 'X', symbol: 'X', link: 'javascript:alert(1)' })).status === 400);
  check('the coin saves', (await post('/api/admin/coin', { name: 'Santa Coin', symbol: '$SANTA' })).status === 200);
  check('the coin is public', (await (await fetch(base + '/api/state')).json()).coin.symbol === 'SANTA');
  const s = await post('/api/admin/start', { delaySec: 0, legSec: 5, dwellSec: 3, amount: '100' });
  check('the run starts', s.status === 200 && (await s.json()).status === 'running');
  check('a second start is refused', (await post('/api/admin/start', {})).status === 409);
  await new Promise((r) => setTimeout(r, 6500));
  const st = await (await fetch(base + '/api/state')).json();
  check('the first stop gets an airdrop', st.results.length >= 1 && st.results[0].city === 'Auckland' && st.results[0].winner.length === 44);
  // holder pins: sign with a real ed25519 key, the way a wallet does
  const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const b58 = (buf) => { let n = BigInt('0x' + buf.toString('hex')), s = ''; while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n; } for (const x of buf) { if (x === 0) s = '1' + s; else break; } return s; };
  const kp = crypto.generateKeyPairSync('ed25519'), wallet = b58(kp.publicKey.export({ format: 'der', type: 'spki' }).subarray(12));
  const pinCall = async (action, zip, tamper) => {
    const c = await (await fetch(base + '/api/pin/challenge?wallet=' + wallet + '&action=' + action)).json();
    const sig = crypto.sign(null, Buffer.from(tamper ? c.message + 'x' : c.message), kp.privateKey).toString('base64');
    return fetch(base + '/api/pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ wallet, nonce: c.nonce, signature: sig, zip }) });
  };
  check('a bad signature is refused', (await pinCall('add', '60601', true)).status === 401);
  check('a bad ZIP is refused', (await pinCall('add', 'abcde')).status === 400);
  check('an unknown ZIP is refused', (await pinCall('add', '00000')).status === 400);
  const added = await pinCall('add', '60601'); const addedJ = await added.json();
  check('a signed pin is added', added.status === 200 && addedJ.pins.length === 1);
  check('the pin is rounded and has no ZIP', addedJ.pins[0].lat === 41.9 && addedJ.pins[0].lng === -87.6 && addedJ.pins[0].st === 'IL' && !JSON.stringify(addedJ).includes('60601'));
  check('the pin is public', (await (await fetch(base + '/api/pins')).json()).pins.length === 1);
  const nonce1 = await (await fetch(base + '/api/pin/challenge?wallet=' + wallet + '&action=add')).json();
  const sig1 = crypto.sign(null, Buffer.from(nonce1.message), kp.privateKey).toString('base64');
  const post1 = () => fetch(base + '/api/pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ wallet, nonce: nonce1.nonce, signature: sig1, zip: '60601' }) });
  await post1(); check('a signature cannot be used twice', (await post1()).status === 401);
  check('a pin can be removed', (await (await pinCall('remove')).json()).pins.length === 0);
  // the coin image path: a real 128x128 PNG of noise (about 65 KB once encoded), sent the way the admin page sends it
  const zlib = require('zlib'), crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(128, 0); ih.writeUInt32BE(128, 4); ih[8] = 8; ih[9] = 2;
  const raw = crypto.randomBytes(128 * (1 + 128 * 3)), png = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
  const bigPad = 'data:image/png;base64,' + png.toString('base64');
  const md = await post('/api/admin/metadata', { logo: bigPad, name: 'Santa Coin', symbol: 'SANTA', description: 'ho ho' });
  const mdj = await md.json();
  check('coin details save (the image is bigger than a normal request)', md.status === 201 && /\/metadata\/[a-f0-9]{16}\.json$/.test(mdj.uri));
  check('the saved details are public', (await fetch(mdj.uri.replace(/^https?:\/\/[^/]+/, base))).status === 200 && (await fetch(mdj.image.replace(/^https?:\/\/[^/]+/, base))).status === 200);
  check('a huge body is still refused', (await post('/api/admin/coin', { name: 'x'.repeat(40000), symbol: 'X' })).status === 413);
  check('a launch with a bad mint is refused (and does not hang)', (await post('/api/admin/launched', { mint: 'nope', signature: 'nope' })).status === 400);
  check('reset clears the run', (await (await post('/api/admin/reset', {})).json()).status === 'idle');
  server.close(); zipServer.close(); setTimeout(() => process.exit(failed ? 1 : 0), 100);
})();
