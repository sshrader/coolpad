(function () {
  var $ = function (id) { return document.getElementById(id); }, R = window.SantaRoute;
  var map = L.map('map', { worldCopyJump: true, minZoom: 2, zoomControl: true }).setView([30, 20], 2);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 8 }).addTo(map);
  var icon = function (html, cls) { return L.divIcon({ html: html, className: cls || '', iconSize: [0, 0] }); };
  L.marker([R.HOME.lat, R.HOME.lng], { icon: icon('🏠', 'stop') }).bindTooltip(R.HOME.name).addTo(map);
  var path = L.polyline([[R.HOME.lat, R.HOME.lng]].concat(R.STOPS.map(function (s) { return [s.lat, s.lng]; })), { color: '#ffd166', weight: 2, dashArray: '6 8', opacity: 0.6 }).addTo(map);
  var stops = R.STOPS.map(function (s) { var m = L.marker([s.lat, s.lng], { icon: icon('🎁', 'stop todo') }).bindTooltip(s.name).addTo(map); return m; });
  var santa = L.marker([R.HOME.lat, R.HOME.lng], { icon: icon('🛷', 'santa'), zIndexOffset: 1000 }).addTo(map);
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
    } else $('coincard').hidden = true;
    $('idle').hidden = j.status !== 'idle';
    var done = {}; j.results.forEach(function (r) { done[r.stop] = r; });
    stops.forEach(function (m, i) { var d = !!done[i]; m.setIcon(icon(d ? '✅' : '🎁', 'stop ' + (d ? 'done' : 'todo'))); if (d) m.bindTooltip(R.STOPS[i].name + ': ' + short(done[i].winner)); });
    var feed = $('feed'); if (j.results.length) { feed.textContent = ''; j.results.slice().reverse().forEach(function (r) {
      var row = document.createElement('div'), b = document.createElement('b'); b.textContent = r.city; row.appendChild(b);
      row.appendChild(document.createTextNode(': ' + r.amount + ' $' + r.symbol + ' to ')); var c = document.createElement('code'); c.textContent = short(r.winner); row.appendChild(c);
      if (r.demo) { var d = document.createElement('span'); d.className = 'mut'; d.textContent = ' (demo)'; row.appendChild(d); }
      feed.appendChild(row); }); }
    else if (j.status === 'idle') $('feed').innerHTML = '<div class="mut">No drops yet.</div>';
  }
  function poll() { fetch('/api/state').then(function (r) { return r.json(); }).then(apply).catch(function () {}); }
  poll(); setInterval(poll, 3000);

  function frame() {
    requestAnimationFrame(frame); if (!st) return;
    var now = Date.now() + offset, w = st.status === 'idle' ? { state: 'idle', lat: R.HOME.lat, lng: R.HOME.lng } : R.where(now - st.startedAt, st.legMs, st.dwellMs);
    santa.setLatLng([w.lat, w.lng]);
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
    list.forEach(function (p) { L.circleMarker([p.lat, p.lng], { radius: 6, color: '#fff', weight: 2, fillColor: '#d62828', fillOpacity: 1 }).bindTooltip(p.who + (p.st ? ', ' + p.st : '')).addTo(pinLayer); });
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

  /* snow */
  var c = $('snow'), x = c.getContext('2d'), flakes = [];
  function size() { c.width = innerWidth; c.height = innerHeight; } addEventListener('resize', size); size();
  for (var i = 0; i < 70; i++) flakes.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: 1 + Math.random() * 2.5, v: 0.4 + Math.random() * 1.2, d: Math.random() * 6 });
  (function snow() { x.clearRect(0, 0, c.width, c.height); x.fillStyle = 'rgba(255,255,255,.8)'; flakes.forEach(function (f) { f.y += f.v; f.x += Math.sin((f.y / 40) + f.d) * 0.4; if (f.y > c.height) { f.y = -5; f.x = Math.random() * c.width; } x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.3); x.fill(); }); requestAnimationFrame(snow); })();
})();
