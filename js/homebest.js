/* Home: Best Bodega Near Me, ranked right on the home page. */
(function () {
  'use strict';
  const N = NYCB, esc = N.esc, $ = id => document.getElementById(id);
  const out = $('bestOut');
  const CHAINS = /\b(7[- ]?ELEVEN|SEVEN ELEVEN|HUDSON|DUANE READE|CVS|WALGREENS|RITE AID|ALDI|WHOLE FOODS|GENJI|TARGET|TRADER JOE|KEY FOOD|C TOWN|CTOWN|FOODTOWN|STOP & SHOP|STARBUCKS|DUNKIN)\b/;
  async function placeCenter(text) {
    const a = N.parseQuery(text);
    if (a && a.zip) { const c = await N.zipCenter(a.zip).catch(() => null); if (c) return c; }
    try {
      const g = await N.geocodeNYC(text);
      if (g) return g.ll;
    } catch (e) { /* ignore */ }
    return null;
  }
  let bmap = null, blayer = null, bmarkers = [];
  function showMap(pos, top) {
    const w = $('bestMapWrap'); if (!w || !window.L) return;
    w.hidden = false;
    if (!bmap) { bmap = N.makeMap($('bestMap')); if (!bmap) return; blayer = L.layerGroup().addTo(bmap); }
    bmap.invalidateSize(); blayer.clearLayers(); bmarkers = [];
    const pts = [pos];
    top.forEach((st, i) => { bmarkers[i] = L.marker(st._coords, { icon: L.divIcon({ className: 'best-pin', html: '<span>' + (i + 1) + '</span>', iconSize: [28, 28] }) }).bindPopup('<b>#' + (i + 1) + ' ' + esc(st._meter.name) + '</b><br>' + esc(st._meter.address)).addTo(blayer); pts.push(st._coords); });
    L.circleMarker(pos, { radius: 7, color: '#1d4ed8', fillColor: '#3b82f6', fillOpacity: 1 }).bindPopup('You / search point').addTo(blayer);
    bmap.fitBounds(pts, { padding: [24, 24], maxZoom: 16 });
  }
  let ran = false;
  async function run(typed) {
    ran = true;
    out.innerHTML = '<p class="notice">Finding your location…</p>';
    try {
      let pos;
      if (typed) {
        out.innerHTML = `<p class="notice">Finding “${esc(typed)}” in NYC…</p>`;
        pos = await placeCenter(typed);
        if (!pos) { N.msg(out, `Couldn't find “${typed}” in NYC. Try a ZIP, a neighborhood, or an address like “350 5th Ave”.`, 'error'); return; }
      } else {
        try { pos = await N.geolocate(); } catch (e) { N.msg(out, 'Type a ZIP, neighborhood or address in the box, then tap Go.'); return; }
        if (N.distM(pos, [40.73, -73.93]) > 40000) { N.msg(out, 'You’re not in NYC right now. Type a ZIP, neighborhood or address in the box, then tap Go.'); return; }
      }
      out.innerHTML = '<p class="notice">Scoring the bodegas around you…</p>';
      const [res, places] = await Promise.all([N.storesWithGrades({ circle: [pos[0], pos[1], 800] }), CheeseMeter.nearby(pos, 800).catch(() => [])]);
      const near = res.stores.filter(s => s._coords && N.isBodegaish(s) && !CHAINS.test(((s.dba_name || '') + ' ' + (s.entity_name || '')).toUpperCase()))
        .sort((a, b) => N.distM(pos, a._coords) - N.distM(pos, b._coords)).slice(0, 12);
      await Promise.all(near.map(async st => {
        const m = st._meter = { name: N.storeName(st), address: N.storeAddress(st), coords: st._coords, grade: st._grade };
        m.g = CheeseMeter.matchPlace(m, places);
        await Promise.all([CheeseMeter.votesFor(m), CheeseMeter.complaintsFor(m)]);
        st._score = CheeseMeter.score(m).total;
      }));
      near.sort((a, b) => b._score - a._score);
      const top = near.slice(0, 5);
      if (!top.length) { N.msg(out, '🐈 No bodegas within half a mile? Even the cat left. Try another address.'); return; }
      showMap(pos, top);
      out.innerHTML = '<ol class="best-list">' + top.map((st, i) => {
        const m = st._meter;
        return `<li><div class="name"><span class="rank">#${i + 1}</span> ${esc(m.name)} ${CheeseMeter.scoreChip(CheeseMeter.score(m))}</div>
          <div class="small muted">${esc(m.address)} · ${N.fmtDist(N.distM(pos, st._coords))}</div><div>${N.gradeBadge(st._grade)} <span class="oslot" data-i="${i}"></span></div>
          ${CheeseMeter.placeLinks(m.name, m.address, st._coords)}<div data-claim-slot="${i}"></div><span class="hslot" data-i="${i}"></span><div class="tslot" data-i="${i}"></div></li>`;
      }).join('') + '</ol>';
      if (window.Claims) { const items = top.map(st => ({ name: st._meter.name, address: st._meter.address })); Claims.decorate(out, items).then(() => items.forEach((it, i) => { if (Claims.get(it) && bmarkers[i]) bmarkers[i].setIcon(L.divIcon({ className: 'best-pin gold', html: '<span>' + (i + 1) + '</span>', iconSize: [28, 28] })); })); }
      if (window.StoreTags) out.querySelectorAll('.tslot').forEach(sl => { const st = top[+sl.dataset.i]; StoreTags.render(sl, { name: st._meter.name, address: st._meter.address }); });
      if (window.OpenNow) out.querySelectorAll('.oslot').forEach(sl => { const st = top[+sl.dataset.i]; OpenNow.fill(sl, { name: st._meter.name, coords: st._coords }, pos, 900); });
      if (window.MyBodega) { out.querySelectorAll('.hslot').forEach(sl => { const st = top[+sl.dataset.i]; sl.replaceWith(MyBodega.heart({ name: st._meter.name, address: st._meter.address, coords: st._coords })); }); MyBodega.syncHearts(); }
    } catch (e) { N.msg(out, e.message || 'The NY State data service is not answering. Try again in a minute.', 'error'); }
  }
  $('bestGo').addEventListener('click', () => run(''));
  window.BestNow = { show() { if (!ran) { $('bestQ').value = 'Wall Street'; run('11 Wall Street'); } } };
  if ($('bestHood')) { N.hoodSelect($('bestHood')); $('bestHood').addEventListener('change', () => { const v = $('bestHood').value; if (!v) return; $('bestQ').value = v.replace(/\b\w/g, m => m.toUpperCase()); run(v); }); }
  $('bestForm').addEventListener('submit', e => { e.preventDefault(); run($('bestQ').value.trim()); });
})();
