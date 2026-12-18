(function () {
  var $ = function (id) { return document.getElementById(id); }, tok = '', cfg = null, pubkey = '', logo = null;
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
  $('savecoin').onclick = function () { api('/api/admin/coin', { name: $('name').value, symbol: $('symbol').value, mint: $('mint').value, link: $('link').value }).then(function () { say('m1b', 'Saved.', true); }).catch(function (e) { say('m1b', e.message); }); };

  /* ---------- launch the coin ---------- */
  function phantom() { var p = window.phantom && window.phantom.solana; return p && p.isPhantom ? p : (window.solana && window.solana.isPhantom ? window.solana : null); }
  fetch('/api/launch-config').then(function (r) { return r.json(); }).then(function (c) {
    cfg = c; window.CP_DEVNET_PROXY = !!c.proxy && c.cluster === 'devnet';
    $('net').textContent = 'Network: Solana ' + (c.cluster === 'mainnet' ? 'MAINNET (real SOL)' : 'devnet (free test SOL)') + '. Platform: ' + (c.ownPlatform ? 'your own' : "Raydium's default (no platform fee for you)") + '.';
  });
  function wnote(t, ok) { var w = $('wlabel'); w.textContent = t; w.style.color = ok ? '#7ee787' : '#ff8a80'; }
  $('wallet').onclick = function () {
    var p = phantom();
    if (!p) { wnote('Phantom was not found in this browser. Open this page in Chrome, Brave or Edge with the Phantom extension installed and unlocked (phantom.app), not in an embedded or preview browser.'); return; }
    wnote('Check Phantom: approve the connection request...', true);
    p.connect().then(function (r) { pubkey = r.publicKey.toString(); wnote('Connected: ' + pubkey.slice(0, 4) + '...' + pubkey.slice(-4), true); }).catch(function (e) { wnote(e && e.code === 4001 ? 'The connection was declined.' : 'Could not connect: ' + ((e && e.message) || 'unknown error') + '. Unlock Phantom and try again.'); });
  };
  $('limg').onchange = function () {
    var f = this.files && this.files[0]; logo = null; $('lthumb').style.display = 'none'; if (!f) return;
    if (f.size > 8 * 1024 * 1024) { say('m1', 'That image is over 8 MB.'); return; }
    var u = URL.createObjectURL(f), im = new Image();
    im.onload = function () { URL.revokeObjectURL(u); if (im.width < 64 || im.height < 64) { say('m1', 'The image needs to be at least 64 px.'); return; }
      var d = null; [512, 384, 256].some(function (px) { var c = document.createElement('canvas'); c.width = c.height = px; var x = c.getContext('2d'), s = Math.min(im.width, im.height); x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, px, px); d = c.toDataURL('image/png'); return d.length < 1.4 * 1024 * 1024; });
      logo = d; $('lthumb').src = d; $('lthumb').style.display = 'inline-block'; say('m1', ''); };
    im.onerror = function () { say('m1', 'That file could not be read as an image.'); }; im.src = u;
  };
  function stepper(box) { return function (t) { var d = document.createElement('div'); d.textContent = t + '...'; box.appendChild(d); return function (st, detail, href) { d.className = st === 'run' ? '' : st; d.textContent = t + (detail ? ': ' + detail : ''); if (href && /^https:\/\//.test(href)) { var a = document.createElement('a'); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = ' view'; d.appendChild(a); } }; }; }
  var SITES = { gmgn: { name: 'GMGN', url: 'https://gmgn.ai/sol/token/' }, padre: { name: 'Padre', url: 'https://trade.padre.gg/trade/solana/' } };
  function waitingTab(sym, site) {
    var w = null; try { w = window.open('about:blank', '_blank'); } catch (e) {}
    if (w) { try { w.document.title = 'Waiting for $' + sym; w.document.body.style.cssText = 'font:16px sans-serif;padding:24px'; w.document.body.textContent = 'Waiting for $' + sym + ' to launch. Approve it in your wallet; this tab then opens ' + SITES[site].name + '.'; } catch (e2) {} }
    return w;
  }
  function closeTab(t) { if (t) { try { t.close(); } catch (e) {} } }
  // Anything that goes wrong is shown under the button, so a click is never silent.
  window.addEventListener('error', function (e) { say('m1', 'Something broke on this page: ' + (e && e.message || 'unknown error') + '. Reload and try again.'); });
  window.addEventListener('unhandledrejection', function (e) { say('m1', 'Something went wrong: ' + (e && e.reason && e.reason.message || e.reason || 'unknown error')); });
  $('launch').onclick = async function () {
    var btn = this, L = window.CoolPadLaunch; $('llog').textContent = ''; say('m1', 'Checking the form...', true); $('m1').scrollIntoView({ block: 'nearest' });
    if (!L) { say('m1', 'The launch code is not built yet. On Railway the build runs npm run build; check the deploy log.'); return; }
    if (!cfg) { say('m1', 'Still loading the network settings. Try again in a moment.'); return; }
    var name = $('lname').value.trim(), symbol = $('lsymbol').value.trim().replace(/^\$/, ''), buy = $('lbuy').value.trim();
    if (!name || !/^[A-Za-z0-9._-]{1,10}$/.test(symbol)) { say('m1', 'Give the coin a name and a ticker of 1 to 10 letters or digits.'); return; }
    if (!/^\d{1,2}(\.\d{1,3})?$/.test(buy) || +buy > cfg.maxBuy) { say('m1', 'The first buy must be from 0 to ' + cfg.maxBuy + ' SOL.'); return; }
    if (!logo) { say('m1', 'Choose a coin image.'); return; }
    if (!pubkey) { say('m1', 'Connect Phantom first.'); return; }
    // Ask first, then open the trading tab (a tab opened before the question can hide the question in Chrome).
    if (cfg.cluster === 'mainnet' && !confirm('This launches a real coin on MAINNET and spends real SOL (' + buy + ' SOL plus fees). Continue?')) { say('m1', 'Launch cancelled. Nothing was sent.'); return; }
    var site = SITES[$('lopen').value] && cfg.cluster === 'mainnet' ? $('lopen').value : '', tab = null;
    if (site) tab = waitingTab(symbol, site); // pointed at the coin after launch; a link is also shown below in case the browser blocks the tab
    btn.disabled = true; say('m1', ''); var step = stepper($('llog'));
    try {
      var links = { website: $('lweb').value.trim(), twitter: $('ltw').value.trim(), telegram: $('ltg').value.trim() };
      var venue = $('lvenue').value, cw = $('cwallet').value.trim(), charity = null;
      if (venue === 'pump' && cw) {
        var pct = +$('cpct').value; if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(cw) || cw === pubkey || !(pct >= 1 && pct <= 99) || pct !== Math.floor(pct)) throw new Error('Check the charity wallet (it must differ from your wallet) and use a whole-number share from 1 to 99.');
        charity = { name: $('cname').value.trim(), wallet: cw, bps: pct * 100, url: $('curl').value.trim() };
        if (!confirm('Send ' + pct + '% of this coin\'s creator fees to ' + (charity.name || 'the charity') + ' at ' + cw + '? Check the address against the charity\'s official page.')) throw new Error('Cancelled.');
      }
      var d = step('Saving the coin details'), md = await api('/api/admin/metadata', { logo: logo, name: name, symbol: symbol, description: $('ldesc').value, links: links }); d('ok', 'saved');
      var coin = { id: '1', name: name, symbol: symbol, uri: md.uri, buySol: +buy };
      var res = venue === 'pump'
        ? await L.launchPumpBatch({ cluster: cfg.cluster, wallet: phantom(), user: pubkey, platform: charity ? { wallet: charity.wallet, bps: charity.bps } : null, coins: [coin] }, step)
        : await L.launchBatch({ venue: 'launchlab', cluster: cfg.cluster, wallet: phantom(), user: pubkey, programId: cfg.program, platformId: cfg.platformId, coins: [coin] }, step);
      var r = res[0]; if (!r.ok) throw new Error(r.error || 'The launch did not go through.');
      if (charity && r.splitError) { try { var sp = step('Retrying the charity split'); await L.addPumpSplit({ cluster: cfg.cluster, wallet: phantom(), user: pubkey, platform: { wallet: charity.wallet, bps: charity.bps }, mint: r.mint }, sp); r.splitError = ''; } catch (e2) { charity = null; r.buyError = (r.buyError || '') + ' The charity split is NOT set: ' + (e2.message || e2); } }
      var d2 = step('Listing the coin on the site'); await api('/api/admin/launched', { mint: r.mint, signature: r.signature, name: name, symbol: symbol, image: md.image, venue: venue, charity: charity, links: links }); d2('ok', r.mint);
      lastMint = r.mint; $('lock').hidden = !charity;
      if (site) { var ol = $('openlinks'); ol.textContent = ''; var oa = document.createElement('a'); oa.href = SITES[site].url + r.mint; oa.target = '_blank'; oa.rel = 'noopener noreferrer'; oa.textContent = 'Open this coin on ' + SITES[site].name; ol.appendChild(oa); }
      if (tab && !tab.closed) { try { tab.opener = null; } catch (e7) {} try { tab.location.href = SITES[site].url + r.mint; tab = null; } catch (e8) {} }
      say('m1', 'Launched! The coin is now on the site.' + (r.buyError ? ' Note: your first buy failed: ' + r.buyError : ''), true);
    } catch (e) { closeTab(tab); say('m1', e.message || String(e)); } finally { btn.disabled = false; }
  };
  $('mkplat').onclick = async function () {
    var L = window.CoolPadLaunch, btn = this;
    if (!L) { say('mp', 'The launch code is not built yet. Check the deploy log.'); return; }
    if (!cfg || !pubkey) { say('mp', 'Connect Phantom first (in the launch box below).'); return; }
    var fee = +$('pfee').value, cr = +$('pcreator').value, web = $('pweb').value.trim() || location.origin, img = $('pimg').value.trim() || web;
    if (!(fee >= 0 && fee <= 2) || !(cr >= 0 && cr <= 0.5)) { say('mp', 'Platform fee 0 to 2 percent, creator fee 0 to 0.5 percent.'); return; }
    if (!/^https:\/\//.test(web) || !/^https:\/\//.test(img)) { say('mp', 'The website and logo links must start with https://'); return; }
    if (!confirm('Create your platform on ' + cfg.cluster.toUpperCase() + ' with a ' + fee + '% platform fee? Fees will go to ' + pubkey + '. This costs a small network fee.')) return;
    btn.disabled = true; say('mp', ''); $('plog').textContent = '';
    try {
      var id = await L.createPlatform({ cluster: cfg.cluster, programId: cfg.program, wallet: phantom(), user: pubkey, web: web, img: img, feeBps: Math.round(fee * 100), creatorFeeBps: Math.round(cr * 100) }, stepper($('plog')));
      say('mp', 'Platform ready. Address: ' + id + '. In Railway set PLATFORM_ID to this address and redeploy; new launches then use your platform.', true);
    } catch (e) { say('mp', e.message || String(e)); } finally { btn.disabled = false; }
  };
  function ownPlatform() {
    if (!window.CoolPadLaunch) { say('pfm', 'The launch code is not built yet. Check the deploy log.'); return false; }
    if (!cfg) { say('pfm', 'Still loading the network settings.'); return false; }
    if (!cfg.ownPlatform) { say('pfm', 'No platform of your own is set. Create it above, then set PLATFORM_ID in Railway and redeploy.'); return false; }
    return true;
  }
  $('pfcheck').onclick = async function () {
    if (!ownPlatform()) return; say('pfm', 'Checking...', true);
    try { var n = await window.CoolPadLaunch.platformFees(cfg.cluster, cfg.program, cfg.platformId); say('pfm', n > 0 ? n + ' SOL earned and waiting to be claimed.' : 'Nothing to claim yet.', true); } catch (e) { say('pfm', e.message || String(e)); }
  };
  $('pfclaim').onclick = async function () {
    var btn = this; if (!ownPlatform()) return;
    if (!pubkey) { say('pfm', 'Connect Phantom first (in the launch box below). It must be the wallet that created the platform.'); return; }
    btn.disabled = true; say('pfm', ''); $('pflog').textContent = '';
    try {
      var n = await window.CoolPadLaunch.platformFees(cfg.cluster, cfg.program, cfg.platformId);
      if (!(n > 0)) { say('pfm', 'Nothing to claim yet.', true); return; }
      if (!confirm('Claim ' + n + ' SOL of platform fees to ' + pubkey + '?')) return;
      await window.CoolPadLaunch.claimPlatformFees({ cluster: cfg.cluster, programId: cfg.program, platformId: cfg.platformId, wallet: phantom(), user: pubkey }, stepper($('pflog')));
      say('pfm', 'Claimed ' + n + ' SOL. Check your wallet.', true);
    } catch (e) { say('pfm', e.message || String(e)); } finally { btn.disabled = false; }
  };
  function creatorReady() {
    if (!window.CoolPadLaunch) { say('cfm', 'The launch code is not built yet. Check the deploy log.'); return false; }
    if (!cfg) { say('cfm', 'Still loading the network settings.'); return false; }
    if (!pubkey) { say('cfm', 'Connect Phantom first (in the launch box below). Use the wallet you launched with.'); return false; }
    return true;
  }
  $('cfcheck').onclick = async function () {
    if (!creatorReady()) return; say('cfm', 'Checking...', true);
    try { var n = await window.CoolPadLaunch.creatorFees(cfg.cluster, cfg.program, pubkey); say('cfm', n > 0 ? n + ' SOL of creator fees waiting to be claimed.' : 'Nothing to claim yet for this wallet.', true); } catch (e) { say('cfm', e.message || String(e)); }
  };
  $('cfclaim').onclick = async function () {
    var btn = this; if (!creatorReady()) return;
    btn.disabled = true; say('cfm', ''); $('cflog').textContent = '';
    try {
      var n = await window.CoolPadLaunch.creatorFees(cfg.cluster, cfg.program, pubkey);
      if (!(n > 0)) { say('cfm', 'Nothing to claim yet for this wallet.', true); return; }
      if (!confirm('Claim ' + n + ' SOL of creator fees to ' + pubkey + '?')) { say('cfm', 'Claim cancelled. Nothing was sent.'); return; }
      await window.CoolPadLaunch.claimCreatorFees({ cluster: cfg.cluster, programId: cfg.program, wallet: phantom(), user: pubkey }, stepper($('cflog')));
      say('cfm', 'Claimed ' + n + ' SOL. Check your wallet.', true);
    } catch (e) { say('cfm', e.message || String(e)); } finally { btn.disabled = false; }
  };
  var lastMint = '';
  $('lvenue').onchange = function () { $('charitybox').hidden = this.value !== 'pump'; };
  $('lock').onclick = async function () {
    var L = window.CoolPadLaunch; if (!L || !lastMint || !pubkey) { say('m1', 'Connect Phantom first (this works right after a launch).'); return; }
    if (!confirm('Lock the charity split? Nobody, including you, can change who gets the creator fees afterwards.')) return;
    try { await L.lockPumpSplit({ cluster: cfg.cluster, wallet: phantom(), user: pubkey, mint: lastMint }, stepper($('llog'))); await api('/api/admin/locked'); say('m1', 'The charity split is locked.', true); $('lock').hidden = true; } catch (e) { say('m1', e.message || String(e)); }
  };
  $('start').onclick = function () { api('/api/admin/start', { delaySec: $('delay').value, legSec: $('leg').value, dwellSec: $('dwell').value, amount: $('amount').value }).then(function () { say('m2', 'Santa is on his way. Open the site to watch.', true); }).catch(function (e) { say('m2', e.message); }); };
  $('reset').onclick = function () { if (!confirm('Clear the coin and the run?')) return; api('/api/admin/reset').then(function () { say('m2', 'Reset.', true); }).catch(function (e) { say('m2', e.message); }); };
})();
