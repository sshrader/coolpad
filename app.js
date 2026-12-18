(function () {
  var $ = function (id) { return document.getElementById(id); }, R = window.SantaRoute;
  // The page must stay scrollable: on phones one finger scrolls the page (two fingers move the map), and the mouse wheel only zooms after a click.
  var map = L.map('map', { worldCopyJump: true, minZoom: 2, zoomControl: true, scrollWheelZoom: false, dragging: !L.Browser.mobile, tap: false }).setView([30, 20], 2);
  map.on('click', function () { map.scrollWheelZoom.enable(); }); map.getContainer().addEventListener('mouseleave', function () { map.scrollWheelZoom.disable(); });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 8 }).addTo(map);
  var icon = function (html, cls) { return L.divIcon({ html: html, className: cls || '', iconSize: [0, 0] }); };
  L.marker([R.HOME.lat, R.HOME.lng], { icon: icon('🏡', 'stop') }).bindTooltip(R.HOME.name).addTo(map);
  var route = L.polyline([[R.HOME.lat, R.HOME.lng]].concat(R.STOPS.map(function (s) { return [s.lat, s.lng]; })), { color: '#ffd166', weight: 2, dashArray: '6 8', opacity: 0.6 }).addTo(map);
  var pops = [];
  var stops = R.STOPS.map(function (s, i) { var node = document.createElement('div'), b = document.createElement('b'), t = document.createElement('div'); b.textContent = s.name; node.appendChild(b); node.appendChild(t); pops.push(t); var m = L.marker([s.lat, s.lng], { icon: icon('🎁', 'stop todo') }).bindTooltip(s.name).bindPopup(node, { className: 'pop', closeButton: false, autoPanPadding: [20, 60] }).addTo(map); return m; });
  var trail = L.polyline([[R.HOME.lat, R.HOME.lng]], { color: '#ffd166', weight: 3.5, opacity: 0.95, className: 'trail', interactive: false }).addTo(map);
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var done = {};
  var RIG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 260 96\" class=\"rigsvg\"> <defs><linearGradient id=\"sl\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#e63946\"/><stop offset=\"1\" stop-color=\"#9d1021\"/></linearGradient></defs> <g class=\"sparkle\" fill=\"#ffd166\"><circle cx=\"248\" cy=\"48\" r=\"2\"/><circle cx=\"256\" cy=\"38\" r=\"1.5\"/><circle cx=\"252\" cy=\"60\" r=\"1.6\"/></g> <!-- harness --> <path d=\"M62 44 L100 46 L146 50 M62 52 L100 52 L146 54\" stroke=\"#ffd166\" stroke-width=\"1.6\" fill=\"none\"/> <!-- reindeer 2 (back) --> <g class=\"deer d2\" transform=\"translate(66,0)\"> <g class=\"leg l1\"><path d=\"M30 52 L26 76\" stroke=\"#6b4423\" stroke-width=\"3.2\" stroke-linecap=\"round\"/></g><g class=\"leg l2\"><path d=\"M40 52 L46 76\" stroke=\"#6b4423\" stroke-width=\"3.2\" stroke-linecap=\"round\"/></g> <ellipse cx=\"38\" cy=\"46\" rx=\"20\" ry=\"9\" fill=\"#8b5a2b\"/><ellipse cx=\"30\" cy=\"49\" rx=\"12\" ry=\"5\" fill=\"#a8743f\" opacity=\".6\"/> <path d=\"M20 42 L8 32\" stroke=\"#8b5a2b\" stroke-width=\"7\" stroke-linecap=\"round\"/><ellipse cx=\"6\" cy=\"31\" rx=\"7\" ry=\"5\" fill=\"#8b5a2b\"/><circle cx=\"3\" cy=\"29\" r=\"1.2\" fill=\"#111\"/><circle cx=\"-1\" cy=\"32\" r=\"1.6\" fill=\"#3b2412\"/> <path d=\"M8 26 L6 14 M6 20 L0 16 M8 24 L14 15 M12 19 L16 14\" stroke=\"#4a2c14\" stroke-width=\"1.8\" stroke-linecap=\"round\" fill=\"none\"/> <path d=\"M58 44 L63 40\" stroke=\"#fff\" stroke-width=\"3\" stroke-linecap=\"round\"/> <g class=\"leg l3\"><path d=\"M52 52 L48 76\" stroke=\"#6b4423\" stroke-width=\"3.2\" stroke-linecap=\"round\"/></g><g class=\"leg l4\"><path d=\"M24 54 L32 76\" stroke=\"#6b4423\" stroke-width=\"3.2\" stroke-linecap=\"round\"/></g> </g> <!-- reindeer 1 (front) --> <g class=\"deer d1\" transform=\"translate(0,0)\"> <g class=\"leg l2\"><path d=\"M30 52 L26 76\" stroke=\"#6b4423\" stroke-width=\"3.2\" stroke-linecap=\"round\"/></g><g class=\"leg l1\"><path d=\"M40 52 L46 76\" stroke=\"#6b4423\" stroke-width=\"3.2\" stroke-linecap=\"round\"/></g> <ellipse cx=\"38\" cy=\"46\" rx=\"20\" ry=\"9\" fill=\"#9a6633\"/><ellipse cx=\"30\" cy=\"49\" rx=\"12\" ry=\"5\" fill=\"#b8844b\" opacity=\".6\"/> <path d=\"M20 42 L8 32\" stroke=\"#9a6633\" stroke-width=\"7\" stroke-linecap=\"round\"/><ellipse cx=\"6\" cy=\"31\" rx=\"7\" ry=\"5\" fill=\"#9a6633\"/><circle cx=\"3\" cy=\"29\" r=\"1.2\" fill=\"#111\"/><circle cx=\"-1\" cy=\"32\" r=\"1.6\" fill=\"#3b2412\"/> <path d=\"M8 26 L6 14 M6 20 L0 16 M8 24 L14 15 M12 19 L16 14\" stroke=\"#4a2c14\" stroke-width=\"1.8\" stroke-linecap=\"round\" fill=\"none\"/> <path d=\"M58 44 L63 40\" stroke=\"#fff\" stroke-width=\"3\" stroke-linecap=\"round\"/> <g class=\"leg l4\"><path d=\"M52 52 L48 76\" stroke=\"#6b4423\" stroke-width=\"3.2\" stroke-linecap=\"round\"/></g><g class=\"leg l3\"><path d=\"M24 54 L32 76\" stroke=\"#6b4423\" stroke-width=\"3.2\" stroke-linecap=\"round\"/></g> </g> <!-- sleigh --> <g transform=\"translate(138,0)\"> <path d=\"M0 74 Q-6 70 -4 64 M0 74 L96 74 Q108 74 110 62\" stroke=\"#ffd166\" stroke-width=\"3.5\" fill=\"none\" stroke-linecap=\"round\"/> <path d=\"M14 74 L14 58 M70 74 L70 58\" stroke=\"#c9a227\" stroke-width=\"2.5\"/> <path d=\"M4 52 Q6 66 22 66 L88 66 Q104 66 108 40 Q96 50 88 50 L20 50 Q10 50 4 52 Z\" fill=\"url(#sl)\" stroke=\"#6d0b17\" stroke-width=\"1.2\"/> <path d=\"M8 56 Q40 60 104 52\" stroke=\"#ffd166\" stroke-width=\"1.6\" fill=\"none\"/> <!-- sack of gifts --> <path d=\"M62 50 Q56 28 74 26 Q92 28 88 50 Z\" fill=\"#7a5a2c\" stroke=\"#4b3516\" stroke-width=\"1\"/><rect x=\"66\" y=\"22\" width=\"12\" height=\"9\" rx=\"2\" fill=\"#2a9d4a\"/><path d=\"M72 22 L72 31\" stroke=\"#ffd166\" stroke-width=\"2\"/><rect x=\"80\" y=\"26\" width=\"10\" height=\"9\" rx=\"2\" fill=\"#3a86ff\"/> <!-- Santa --> <path d=\"M26 50 Q24 28 40 26 Q56 28 52 50 Z\" fill=\"#d62828\"/><rect x=\"26\" y=\"40\" width=\"26\" height=\"4\" fill=\"#222\"/><rect x=\"36\" y=\"39.5\" width=\"6\" height=\"5\" fill=\"#ffd166\"/> <circle cx=\"40\" cy=\"20\" r=\"9\" fill=\"#f6c9a0\"/><path d=\"M31 21 Q40 36 49 21 Q40 26 31 21 Z\" fill=\"#fff\"/><circle cx=\"40\" cy=\"19\" r=\"1.2\" fill=\"#222\"/><circle cx=\"36\" cy=\"19\" r=\"1.2\" fill=\"#222\"/> <path d=\"M30 13 Q40 -6 50 13 Z\" fill=\"#d62828\"/><rect x=\"30\" y=\"11.5\" width=\"20\" height=\"4.5\" rx=\"2\" fill=\"#fff\"/><circle cx=\"52\" cy=\"3\" r=\"4\" fill=\"#fff\"/> <path d=\"M30 36 L20 42\" stroke=\"#d62828\" stroke-width=\"6\" stroke-linecap=\"round\"/><circle cx=\"19\" cy=\"43\" r=\"3\" fill=\"#222\"/> </g> </svg>";
  var santa = L.marker([R.HOME.lat, R.HOME.lng], { icon: icon('<div class="rig"><div class="flip">' + RIG + '</div></div>', ''), zIndexOffset: 1000 }).addTo(map);
  var lastLng = null, facing = 1;
  var st = null, offset = 0, seen = {}, followed = false;

  function fmt(ms) { var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); return (m ? m + 'm ' : '') + (s % 60) + 's'; }
  function short(a) { return a.slice(0, 4) + '...' + a.slice(-4); }
  function apply(j) {
    st = j; offset = j.now - Date.now();
    $('mode').hidden = j.mode !== 'demo';
    if (j.coin) {
      $('coincard').hidden = false; $('coinname').textContent = j.coin.name + ' ($' + j.coin.symbol + ')'; $('amt').textContent = j.amount + ' $' + j.coin.symbol;
      $('ca').textContent = j.coin.mint || 'Contract address coming soon'; $('holders').textContent = j.holders;
      var b = $('buy'); if (j.coin.link) { b.href = j.coin.link; b.hidden = false; } else b.hidden = true;
      var cl = $('clinks'), lk = j.coin.links || {}, lbl = { website: '🌐 Website', twitter: '𝕏 Post', telegram: '✈️ Telegram' }; cl.textContent = ''; var any = false;
      ['website', 'twitter', 'telegram'].forEach(function (k) { if (lk[k] && /^https:\/\//.test(lk[k])) { any = true; var a2 = document.createElement('a'); a2.href = lk[k]; a2.target = '_blank'; a2.rel = 'noopener noreferrer'; a2.textContent = lbl[k]; cl.appendChild(a2); } });
      cl.hidden = !any;
      var ch = j.coin.charity, cb = $('charity');
      if (ch) { cb.hidden = false; cb.textContent = ''; var pc = (ch.bps / 100) + '% of this coin\u2019s creator fees go to ' + (ch.name || 'a charity') + ' (wallet ' + ch.wallet.slice(0, 4) + '\u2026' + ch.wallet.slice(-4) + ')' + (ch.locked ? ', locked so it can\u2019t be changed. ' : '. This split is set by the launcher and can be changed unless locked. ');
        cb.appendChild(document.createTextNode(pc)); if (ch.url && /^https:\/\//.test(ch.url)) { var a = document.createElement('a'); a.href = ch.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'Charity page'; cb.appendChild(a); }
      } else cb.hidden = true;
    } else $('coincard').hidden = true;
    $('idle').hidden = j.status !== 'idle';
    done = {}; j.results.forEach(function (r) { done[r.stop] = r; });
    stops.forEach(function (m, i) { var d = !!done[i]; m.setIcon(icon(d ? '⭐' : '🎁', 'stop ' + (d ? 'done' : 'todo'))); if (d) m.bindTooltip(R.STOPS[i].name + ': ' + short(done[i].winner)); });
    var feed = $('feed'); if (j.results.length) { feed.textContent = ''; j.results.slice().reverse().forEach(function (r) {
      var row = document.createElement('div'), b = document.createElement('b'); b.textContent = r.city; row.appendChild(b);
      row.appendChild(document.createTextNode(': ' + r.amount + ' $' + r.symbol + ' to ')); var c = document.createElement('code'); c.textContent = short(r.winner); row.appendChild(c);
      if (r.demo) { var d = document.createElement('span'); d.className = 'mut'; d.textContent = ' (demo)'; row.appendChild(d); }
      feed.appendChild(row); }); }
    else if (j.status === 'idle') $('feed').innerHTML = '<div class="mut">No drops yet.</div>';
  }
  function stopStatus(i) {
    if (!st || st.status === 'idle') return 'Santa has not left the workshop yet.';
    if (done[i]) return 'Santa visited. A gift went to ' + short(done[i].winner) + (done[i].demo ? ' (demo).' : '.');
    var left = st.startedAt + R.arrival(i, st.legMs, st.dwellMs) - (Date.now() + offset);
    return left > 0 ? 'Santa lands in ' + fmt(left) + '.' : 'Santa is landing now.';
  }
  setInterval(function () { pops.forEach(function (t, i) { t.textContent = stopStatus(i); }); }, 1000);
  function poll() { fetch('/api/state').then(function (r) { return r.json(); }).then(apply).catch(function () {}); }
  poll(); setInterval(poll, 3000);

  function frame() {
    requestAnimationFrame(frame); if (!st) return;
    var now = Date.now() + offset, w = st.status === 'idle' ? { state: 'idle', lat: R.HOME.lat, lng: R.HOME.lng } : R.where(now - st.startedAt, st.legMs, st.dwellMs);
    santa.setLatLng([w.lat, w.lng]);
    var pts = [[R.HOME.lat, R.HOME.lng]];
    if (st.status !== 'idle' && w.state !== 'waiting') { for (var q = 0; q < Math.min(w.next, R.STOPS.length); q++) pts.push([R.STOPS[q].lat, R.STOPS[q].lng]); if (w.state !== 'done') pts.push([w.lat, w.lng]); }
    trail.setLatLngs(pts);
    if (follow && w.state !== 'waiting') map.panTo([w.lat, w.lng], { animate: false });
    effects(w);
    var el = santa.getElement(); // face the way he is flying; the art faces west
    if (lastLng !== null && w.state === 'flying' && Math.abs(w.lng - lastLng) > 1e-4) facing = w.lng < lastLng ? 1 : -1;
    lastLng = w.lng;
    if (el) { var f = el.querySelector('.flip'); if (f) f.style.transform = 'scaleX(' + facing + ')'; el.classList.toggle('landed', w.state !== 'flying'); }
    var next = R.STOPS[w.next], t = $('where'), e = $('eta');
    if (w.state === 'idle') { t.textContent = 'Resting at the workshop'; e.textContent = ''; }
    else if (w.state === 'waiting') { t.textContent = 'Loading the sleigh'; e.textContent = 'Takeoff in ' + fmt(w.etaMs); }
    else if (w.state === 'flying') { t.textContent = 'Flying to ' + next.name; e.textContent = 'Landing in ' + fmt(w.etaMs); if (!followed) { followed = true; map.panTo([w.lat, w.lng]); } }
    else if (w.state === 'visiting') { t.textContent = 'Dropping gifts in ' + next.name; e.textContent = 'Next flight in ' + fmt(w.etaMs); }
    else { t.textContent = 'Santa is done for the year'; e.textContent = 'Merry Christmas!'; }
  }
  requestAnimationFrame(frame);
  $('clock').textContent = '';

  /* ---------- holder pins ---------- */
  var pinLayer = L.layerGroup().addTo(map), me = '';
  function pmsg(t, ok) { var m = $('pmsg'); m.textContent = t || ''; m.style.color = ok ? '#7ee787' : '#ff8a80'; }
  function drawPins(list) {
    pinLayer.clearLayers(); $('pcount').textContent = list.length;
    list.forEach(function (p) { L.marker([p.lat, p.lng], { icon: icon('🎄', 'tree') }).bindTooltip(p.who + (p.st ? ', ' + p.st : '')).addTo(pinLayer); });
  }
  function loadPins() { fetch('/api/pins').then(function (r) { return r.json(); }).then(function (j) { drawPins(j.pins || []); }).catch(function () {}); }
  loadPins(); setInterval(loadPins, 10000);
  function phantom() { var p = window.phantom && window.phantom.solana; return p && p.isPhantom ? p : (window.solana && window.solana.isPhantom ? window.solana : null); }
  function b64(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
  $('pwallet').onclick = function () {
    var p = phantom(); if (!p) { pmsg('Phantom was not found. Open this page in a browser with the Phantom extension installed and unlocked.'); return; }
    pmsg('Check Phantom: approve the connection request...', true);
    p.connect().then(function (r) { me = r.publicKey.toString(); $('pwho').textContent = short(me); $('pform').hidden = false; pmsg(''); }).catch(function () { pmsg('The connection was declined.'); });
  };
  function signedPin(action, extra) {
    var p = phantom(); if (!p || !me) { pmsg('Connect your wallet first.'); return; }
    fetch('/api/pin/challenge?wallet=' + encodeURIComponent(me) + '&action=' + action).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error); return j; }); })
      .then(function (c) { return p.signMessage(new TextEncoder().encode(c.message), 'utf8').then(function (s) { return { c: c, sig: s.signature }; }); })
      .then(function (x) { return fetch('/api/pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ wallet: me, nonce: x.c.nonce, signature: b64(x.sig) }, extra)) }); })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Something went wrong.'); return j; }); })
      .then(function (j) { drawPins(j.pins || []); pmsg(action === 'add' ? 'You are on the map.' : 'Your pin is removed.', true); })
      .catch(function (e) { pmsg(e && e.code === 4001 ? 'You declined the request.' : (e.message || 'Something went wrong.')); });
  }
  $('padd').onclick = function () { signedPin('add', { zip: $('pzip').value.trim() }); };
  $('prem').onclick = function () { signedPin('remove', {}); };


  /* ---------- festive map features ---------- */
  var follow = false, fxbox = document.createElement('div'); fxbox.className = 'fxbox'; map.getContainer().appendChild(fxbox);
  function pressed(btn, on) { btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  $('bfollow').onclick = function () { follow = !follow; pressed(this, follow); if (follow && st) map.setZoom(Math.max(map.getZoom(), 4), { animate: false }); };
  map.on('dragstart', function () { if (follow) { follow = false; pressed($('bfollow'), false); } });
  $('breset').onclick = function () { follow = false; pressed($('bfollow'), false); map.setView([30, 20], 2); };
  $('btrees').onclick = function () { var on = this.getAttribute('aria-pressed') !== 'true'; pressed(this, on); if (on) map.addLayer(pinLayer); else map.removeLayer(pinLayer); };
  // night shade: where the sun is down right now (a rough terminator, good enough to look right)
  var night = L.layerGroup().addTo(map);
  function terminator(date) {
    var rad = Math.PI / 180, n = Math.floor((date - Date.UTC(date.getUTCFullYear(), 0, 0)) / 864e5);
    var dec = -23.44 * Math.cos(2 * Math.PI / 365 * (n + 10)) * rad, hrs = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600, sunLng = -(hrs - 12) * 15;
    if (Math.abs(dec) < 0.01) dec = 0.01;
    var pts = []; for (var lng = -180; lng <= 180; lng += 3) pts.push([Math.atan(-Math.cos((lng - sunLng) * rad) / Math.tan(dec)) / rad, lng]);
    var edge = dec > 0 ? -90 : 90; pts.push([edge, 180], [edge, -180]); return pts;
  }
  function drawNight() { night.clearLayers(); var base = terminator(new Date()); [-360, 0, 360].forEach(function (s) { L.polygon(base.map(function (p) { return [p[0], p[1] + s]; }), { stroke: false, fillColor: '#02040f', fillOpacity: 0.4, interactive: false }).addTo(night); }); }
  drawNight(); setInterval(drawNight, 60000);
  $('bnight').onclick = function () { var on = this.getAttribute('aria-pressed') !== 'true'; pressed(this, on); if (on) map.addLayer(night); else map.removeLayer(night); };
  // sparkles behind the sleigh and a celebration when he lands
  function spawn(lat, lng, ch, dx, dy, dur, size, cls) {
    if (REDUCED || fxbox.childElementCount > 90) return;
    var p = map.latLngToContainerPoint([lat, lng]), e = document.createElement('span'); e.className = 'fx' + (cls ? ' ' + cls : ''); if (ch) e.textContent = ch;
    e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; e.style.setProperty('--dx', dx + 'px'); e.style.setProperty('--dy', dy + 'px'); e.style.animationDuration = dur + 'ms'; if (size) e.style.fontSize = size + 'px';
    fxbox.appendChild(e); setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, dur + 80);
  }
  var prevState = null, lastPuff = 0, celebrated = {};
  function effects(w) {
    var t = performance.now();
    if (w.state === 'flying' && t - lastPuff > 150) { lastPuff = t; spawn(w.lat, w.lng, Math.random() < 0.5 ? '✨' : '❄️', -facing * (20 + Math.random() * 30), 10 + Math.random() * 25, 1100, 12 + Math.random() * 8); }
    if (w.state === 'visiting' && prevState === 'flying' && !celebrated[w.next]) {
      celebrated[w.next] = 1; spawn(w.lat, w.lng, '', 0, 0, 1400, 0, 'ring');
      var ch = ['🎁', '⭐', '🎉', '✨', '❄️', '🎄']; for (var k = 0; k < 16; k++) spawn(w.lat, w.lng, ch[k % ch.length], (Math.random() - 0.5) * 180, -30 - Math.random() * 110, 1300, 16 + Math.random() * 10);
    }
    prevState = w.state;
  }
  // countdown to Christmas
  function xmas() {
    var n = new Date(), y = n.getFullYear(), el = $('xmas');
    if (n.getMonth() === 11 && n.getDate() === 25) { el.textContent = 'Merry Christmas! 🎄'; return; }
    var t = new Date(y, 11, 25); if (n > t) t = new Date(y + 1, 11, 25);
    var s = Math.floor((t - n) / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    el.textContent = '🎄 ' + d + ' days ' + h + 'h ' + m + 'm until Christmas';
  }
  xmas(); setInterval(xmas, 30000);

  /* snow */
  var c = $('snow'), x = c.getContext('2d'), flakes = [];
  function size() { c.width = innerWidth; c.height = innerHeight; } addEventListener('resize', size); size();
  for (var i = 0; i < 70; i++) flakes.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: 1 + Math.random() * 2.5, v: 0.4 + Math.random() * 1.2, d: Math.random() * 6 });
  (function snow() { x.clearRect(0, 0, c.width, c.height); x.fillStyle = 'rgba(255,255,255,.8)'; flakes.forEach(function (f) { f.y += f.v; f.x += Math.sin((f.y / 40) + f.d) * 0.4; if (f.y > c.height) { f.y = -5; f.x = Math.random() * c.width; } x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.3); x.fill(); }); requestAnimationFrame(snow); })();
})();
