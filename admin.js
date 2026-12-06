(function () {
  var $ = function (id) { return document.getElementById(id); }, tok = '';
  function say(id, t, ok) { var m = $(id); m.textContent = t || ''; m.className = 'msg ' + (ok ? 'ok' : 'err'); }
  function api(path, body) {
    return fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin-Token': tok }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Something went wrong.'); return j; }); });
  }
  function est() { var leg = +$('leg').value || 20, dw = +$('dwell').value || 10, n = window.SantaRoute.STOPS.length; $('est').textContent = 'The whole trip takes about ' + Math.round(n * (leg + dw) / 60) + ' minutes for ' + n + ' stops.'; }
  ['leg', 'dwell'].forEach(function (i) { $(i).addEventListener('input', est); }); est();
  $('signin').onclick = function () {
    tok = $('tok').value; api('/api/admin/check').then(function (j) { say('m0', 'Signed in.', true); $('panel').hidden = false; $('mode').hidden = j.mode !== 'demo'; return fetch('/api/state').then(function (r) { return r.json(); }); })
      .then(function (s) { if (s && s.coin) { $('name').value = s.coin.name; $('symbol').value = s.coin.symbol; $('mint').value = s.coin.mint || ''; $('link').value = s.coin.link || ''; } }).catch(function (e) { say('m0', e.message); });
  };
  $('savecoin').onclick = function () { api('/api/admin/coin', { name: $('name').value, symbol: $('symbol').value, mint: $('mint').value, link: $('link').value }).then(function () { say('m1', 'Saved.', true); }).catch(function (e) { say('m1', e.message); }); };
  $('start').onclick = function () { api('/api/admin/start', { delaySec: $('delay').value, legSec: $('leg').value, dwellSec: $('dwell').value, amount: $('amount').value }).then(function () { say('m2', 'Santa is on his way. Open the site to watch.', true); }).catch(function (e) { say('m2', e.message); }); };
  $('reset').onclick = function () { if (!confirm('Clear the coin and the run?')) return; api('/api/admin/reset').then(function () { say('m2', 'Reset.', true); }).catch(function (e) { say('m2', e.message); }); };
})();
