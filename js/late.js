/* Open Late Now: OSM convenience/deli shops near a point, filtered by opening_hours evaluated in NYC time. */
(function () {
  'use strict';
  const N = NYCB, esc = N.esc, C = SITE_CONFIG, OH = window.OpeningHours;
  N.addStrings({ es: { 'l.title': 'Abierto tarde cerca de mí', 'f.search': 'Ir', 'f.near': '📍 Cerca de mí' } });
  const P = window.LATE_PREFIX || '';
  const $ = id => document.getElementById(P + id);
  if (!$('map')) return;
  if (!P) { N.renderChrome('late'); N.renderWeather(document.getElementById('weather')); }
  const statusEl = $('status'), listEl = $('results');
  const map = N.makeMap($('map'));
  const layer = map ? L.layerGroup().addTo(map) : null;
  let shops = [], origin = null, label = '';
  const RADIUS = 1200;

  async function overpass(lat, lng) {
    const q = `[out:json][timeout:25];nwr["shop"~"^(convenience|deli)$"](around:${RADIUS},${lat.toFixed(5)},${lng.toFixed(5)});out center tags;`;
    let lastErr;
    for (const url of C.OVERPASS_URLS) {
      try {
        const d = await N.fetchJSON(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }, 30000);
        if (d && Array.isArray(d.elements)) return d.elements;
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('overpass failed');
  }

  function render() {
    const showAll = $('showClosed').checked;
    const now = N.nyNow();
    const rows = shops.map(s => ({ s, st: OH.status(s.hours, now.dow, now.minutes), d: N.distM(origin, s.ll) }));
    const open = rows.filter(r => r.st && r.st.open).sort((a, b) => a.d - b.d);
    const closed = rows.filter(r => r.st && !r.st.open), unknown = rows.filter(r => !r.st);
    const nowStr = OH.fmtMin(now.minutes);
    statusEl.innerHTML = `<p class="notice">Near ${esc(label)}, ${esc(nowStr)} NYC time: <b>${open.length} open now</b> · ${closed.length} closed · ${unknown.length} without hours on OpenStreetMap.</p>`;
    let list = open;
    if (showAll) list = open.concat(closed.sort((a, b) => a.d - b.d), unknown.sort((a, b) => a.d - b.d));
    listEl.innerHTML = ''; if (layer) layer.clearLayers();
    if (!list.length) listEl.innerHTML = '<li class="notice">Nobody nearby lists hours that say they are open right now. Tick the box above to see shops without hours on file.</li>';
    const pts = [origin];
    list.forEach(r => {
      const s = r.s, st = r.st;
      let badge;
      if (!st) badge = '<span class="badge grade-none">Hours unknown</span>';
      else if (st.open) badge = st.allDay ? '<span class="badge open">Open 24 hours</span>' : `<span class="badge open">Open</span> <span class="small">until ${esc(OH.fmtMin(st.closesAt))}</span>`;
      else badge = `<span class="badge closed">Closed</span>${st.opensAt != null ? ` <span class="small muted">opens ${esc(OH.fmtMin(st.opensAt))}</span>` : ''}`;
      const li = document.createElement('li');
      li.className = 'store';
      li.innerHTML = `<div style="padding:12px 14px"><div class="name">${esc(s.name)}</div><div class="small muted">${esc(s.addr || s.kind)} · ${N.fmtDist(r.d)}</div>
        <div>${badge}</div>${s.hours ? `<div class="small muted">Hours on OSM: ${esc(s.hours)}</div>` : ''}
        <div class="late-cheese" data-k="${esc(s.key)}"></div>
        ${window.CheeseMeter ? CheeseMeter.placeLinks(s.name, s.addr ? s.addr + ', New York, NY' : s.ll[0].toFixed(5) + ',' + s.ll[1].toFixed(5), s.ll) : `<a class="small" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${s.ll[0]},${s.ll[1]}">Directions</a>`}</div>`;
      listEl.appendChild(li);
      if (layer) { L.circleMarker(s.ll, { radius: 8, weight: 2, color: '#fff', fillColor: st && st.open ? '#1a8f4c' : '#888', fillOpacity: .95 }).bindPopup(`<b>${esc(s.name)}</b><br>${badge}`).addTo(layer); pts.push(s.ll); }
    });
    fillCheese(list.slice(0, 25).map(r => r.s));
    if ($('mapWrap') && $('mapWrap').hidden) { $('mapWrap').hidden = false; if (map) map.invalidateSize(); }
    if (layer) { L.circleMarker(origin, { radius: 7, color: '#1d4ed8', fillColor: '#3b82f6', fillOpacity: 1 }).bindPopup('Search point').addTo(layer); map.fitBounds(pts, { padding: [24, 24], maxZoom: 16 }); }
  }

  /* Cheese-o-Meter on each card: NY State grade (matched by name + distance), one Google nearby call, votes, city complaints. */
  let meterCtx = null;
  const CHAINS = /\b(7[- ]?ELEVEN|SEVEN ELEVEN|HUDSON|DUANE READE|CVS|WALGREENS|RITE AID|GOPUFF)\b/i;
  function loadMeterCtx(ll) {
    if (!window.CheeseMeter) return Promise.resolve(null);
    return Promise.all([
      N.storesWithGrades({ circle: [ll[0], ll[1], RADIUS + 100] }).then(r => r.stores.filter(x => x._coords)).catch(() => []),
      CheeseMeter.nearby(ll, RADIUS).catch(() => [])
    ]).then(([stores, places]) => ({ stores, places }));
  }
  function toks(x) { return String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter(t => t.length > 2 && !/^(deli|grocery|market|mini|food|corp|inc|the|and|store|gourmet|convenience)$/.test(t)); }
  function matchState(s, stores) {
    const A = toks(s.name); let best = null, bd = 1e9;
    stores.forEach(st => {
      const d = N.distM(s.ll, st._coords), B = new Set(toks(N.storeName(st)));
      const named = A.some(t => B.has(t));
      if ((named && d < 120) || d < 15) { if (d < bd) { bd = d; best = st; } }
    });
    return best;
  }
  const meters = {};
  async function fillCheese(shopsShown) {
    if (!meterCtx) return;
    const ctx = await meterCtx; if (!ctx) return;
    await Promise.all(shopsShown.map(async s => {
      if (/no name on map/.test(s.name) || CHAINS.test(s.name)) return;
      let m = meters[s.key];
      if (!m) {
        const st = matchState(s, ctx.stores);
        m = meters[s.key] = { name: s.name, address: st ? N.storeAddress(st) : s.addr, coords: s.ll, grade: st ? st._grade : null };
        m.g = CheeseMeter.matchPlace(m, ctx.places);
        await Promise.all([CheeseMeter.votesFor(m), st ? CheeseMeter.complaintsFor(m) : Promise.resolve(m.complaints = [])]);
      }
      const sc = CheeseMeter.score(m);
      const el = listEl.querySelector(`.late-cheese[data-k="${CSS.escape(s.key)}"]`);
      if (el) el.innerHTML = `<span class="lc-row">${CheeseMeter.cheese5(sc.total)} <b>${sc.total.toFixed(1)}</b><small>/5</small></span><span class="lc-label"><img src="images/brand/queso-128.png?v=2" alt="" width="18" height="18"> Cheese-o-Meter</span>`;
    }));
  }

  async function run(ll, lbl) {
    origin = ll; label = lbl;
    statusEl.innerHTML = '<p class="notice">Checking OpenStreetMap for shops nearby…</p>'; listEl.innerHTML = '';
    try {
      const els = await overpass(ll[0], ll[1]);
      shops = els.map(e => {
        const t = e.tags || {}, lat = e.lat != null ? e.lat : e.center && e.center.lat, lon = e.lon != null ? e.lon : e.center && e.center.lon;
        if (lat == null) return null;
        const addr = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ');
        return { key: e.type + e.id, name: t.name || (t.shop === 'deli' ? 'Deli (no name on map)' : 'Corner store (no name on map)'), hours: t.opening_hours || '', addr, kind: t.shop, ll: [lat, lon] };
      }).filter(Boolean);
      if (!shops.length) { N.msg(statusEl, 'OpenStreetMap lists no convenience stores or delis within ¾ mile of this spot.'); return; }
      meterCtx = loadMeterCtx(ll);
      render();
    } catch (e) {
      N.msg(statusEl, 'The OpenStreetMap service is busy right now, so open-now hours could not load. Please try again in a minute.', 'error');
    }
  }

  $('nearMe').addEventListener('click', async () => {
    statusEl.innerHTML = '<p class="notice">Finding your location…</p>';
    try { run(await N.geolocate(), 'you'); } catch (e) { N.msg(statusEl, e.message, 'error'); }
  });
  $('searchForm').addEventListener('submit', async e => {
    e.preventDefault();
    const raw = $('q').value.trim();
    const a = N.parseQuery(raw);
    if (!a) return;
    if (a.fixed) $('q').value = a.fixed.replace(/\b\w/g, m => m.toUpperCase());
    if ($('hood')) { const hk = a.fixed || raw.toLowerCase(); $('hood').value = [...$('hood').options].some(o => o.value === hk) ? hk : ''; }
    statusEl.innerHTML = '<p class="notice">Finding that spot…</p>';
    try {
      if (a.zip) {
        const c = await N.zipCenter(a.zip);
        if (c) { if (!P) history.replaceState(null, '', '?q=' + encodeURIComponent($('q').value)); run(c, a.label); return; }
      }
      const g = await N.geocodeNYC(raw);
      if (!g) { N.msg(statusEl, 'Could not find that place in NYC. Try a neighborhood from the list, a ZIP, or a street corner like “W 57th St & 8th Ave”.'); return; }
      if (!P) history.replaceState(null, '', '?q=' + encodeURIComponent(raw));
      run(g.ll, g.label);
    } catch (err) { N.msg(statusEl, N.t('err.data'), 'error'); }
  });
  if ($('hood')) {
    N.hoodSelect($('hood'));
    $('hood').addEventListener('change', () => { const v = $('hood').value; if (!v) return; $('q').value = v.replace(/\b\w/g, m => m.toUpperCase()); $('searchForm').requestSubmit(); });
  }
  $('showClosed').addEventListener('change', () => { if (shops.length) render(); });
  const WALL_ST = [40.7069, -74.0113];
  window.LateNow = {
    show() { if (map) setTimeout(() => map.invalidateSize(), 60); if (!shops.length && !origin) { $('q').value = 'Wall Street'; run(WALL_ST, 'Wall Street (Financial District)'); } }
  };
  const q0 = P ? null : new URLSearchParams(location.search).get('q');
  if (q0) { $('q').value = q0; $('searchForm').requestSubmit(); }
  else if (!P) { $('q').value = 'Wall Street'; run(WALL_ST, 'Wall Street (Financial District)'); }
})();
