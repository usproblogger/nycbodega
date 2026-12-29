/* Random Bodega: a fresh random pick among NYC A-grade bodegas on every visit, plus a Spin again button. */
(function () {
  'use strict';
  const N = NYCB, esc = N.esc, C = SITE_CONFIG;
  N.addStrings({ es: { 'd.title': 'Bodega NYC al Azar' } });
  const $ = id => document.getElementById(id);
  
  function seedFrom(str) { // FNV-1a 32-bit
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h;
  }
  const NAME_WORDS = ['DELI', 'GROCERY', 'MINI MARKET', 'BODEGA', 'CANDY'];
  const poolWhere = N.inspCounties + " AND inspection_grade='A' AND (" +
    NAME_WORDS.map(w => `upper(trade_name) like '%${w}%' OR upper(owner_name) like '%${w}%'`).join(' OR ') + ')';

  let poolN = 0, qrPool = null;
  async function pick() {
    if (!poolN) {
      const cnt = await N.soql(C.INSPECTIONS_URL, { $select: 'count(*) as n', $where: poolWhere });
      poolN = parseInt(cnt[0].n, 10);
    }
    // Free perk: stores whose register QR sign got scanned in the last 60 days get a 1-in-3 shot at each spin.
    if (C.CHEESE_API_URL && Math.random() < 1 / 3) {
      try {
        if (!qrPool) qrPool = await new Promise((ok, bad) => { const cb = 'nycbQP' + Date.now(), s = document.createElement('script'); const tm = setTimeout(() => bad(new Error('t')), 6000);
          window[cb] = d => { clearTimeout(tm); ok((d && d.pool) || []); }; s.onerror = () => bad(new Error('n')); s.src = C.CHEESE_API_URL + '?qrpool=1&callback=' + cb; document.head.appendChild(s); });
        if (qrPool.length) {
          const p = qrPool[Math.floor(Math.random() * qrPool.length)], zip = (p.a.match(/\b(1[01]\d{3})\b/) || [])[1] || '';
          const area = { name: p.n.split(/\s+/).slice(0, 3).join(' ') }; if (zip) area.zip = zip;
          const ests = N.groupInspections(await N.fetchInspections(area, 300)), street = N.normStreet(p.a.split(',')[0]);
          const est = ests.find(e => N.normStreet(e.street) === street) || (ests.length === 1 ? ests[0] : null);
          if (est && (est.latest.grade === 'A' || est.latest.grade === 'B')) return { est };
        }
      } catch (e) { /* fall through to the regular pool */ }
    }
    if (!poolN) throw new Error('empty pool');
    for (let k = 0; k < 8; k++) {
      const off = Math.floor(Math.random() * poolN);
      const row = (await N.soql(C.INSPECTIONS_URL, { $select: 'owner_name,street,zipcode', $where: poolWhere, $order: 'owner_name,street,inspection_date,zipcode', $offset: off, $limit: 1 }))[0];
      if (!row) continue;
      const rows = await N.fetchInspections({ owner: row.owner_name, street: row.street }, 200);
      const est = N.groupInspections(rows.filter(r => r.zipcode === row.zipcode))[0];
      if (est && est.latest.grade === 'A') return { est };
    }
    throw new Error('no A-grade pick');
  }

  function votes(key) {
    const v = localStorage.getItem('nycb.cat.' + key);
    let yes = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('nycb.cat.') && localStorage.getItem(k) === 'yes') yes++; }
    $('voteMsg').textContent = v ? `Your vote: ${v === 'yes' ? '🐈 cat spotted' : 'no cat'}. Cats you've reported on this device: ${yes}.` : '';
  }

  let map = null, marker = null;
  async function show() {
    $('spinBtn').disabled = true;
    $('status').innerHTML = '<p class="notice">🎲 Picking a random bodega…</p>';
    try {
      const { est } = await pick();
      const name = N.titleCase(est.trade || est.owner), addr = `${N.titleCase(est.street)}, ${N.titleCase(est.city)}, NY ${est.zip}`;
      $('fName').textContent = name; $('fAddr').textContent = addr;
      $('fGrade').innerHTML = N.gradeBadge(est);
      if ($('fTags') && window.StoreTags) StoreTags.render($('fTags'), { name, address: addr });
      if ($('fOpen')) { $('fOpen').innerHTML = ''; if (window.OpenNow && est.coords) OpenNow.fill($('fOpen'), { name, coords: est.coords }); }
      $('fDef').innerHTML = `<p class="small muted">Operator: ${esc(N.titleCase(est.owner))}. ${est.latest.deficiencies.length ? '' : 'No deficiencies listed at the latest inspection.'}</p>` + (est.latest.deficiencies.length ? N.deficiencyList(est) : '');
      $('fDirs').href = est.coords ? `https://www.openstreetmap.org/directions?to=${est.coords[0]},${est.coords[1]}` : `https://www.openstreetmap.org/search?query=${encodeURIComponent(addr)}`;
      $('featured').hidden = false; $('status').innerHTML = '';
      if (est.coords) {
        $('map').hidden = false;
        if (!map) map = N.makeMap($('map'), est.coords, 16); else map.setView(est.coords, 16);
        if (map) { if (marker) marker.remove(); marker = N.gradeMarker(est.coords, est).addTo(map).bindPopup(`<b>${esc(name)}</b><br>${esc(addr)}`); }
      } else $('map').hidden = true;
      document.querySelectorAll('#today .pill-row').forEach(x => x.remove());
      const cm = $('fCheese'); delete cm.dataset.loaded;
      CheeseMeter.render(cm, { name, address: addr, coords: est.coords, grade: est });
      if ($('fClaim')) { $('fClaim').innerHTML = ''; if (window.Claims) Claims.load([{ name, address: addr }]).then(() => { $('fClaim').innerHTML = Claims.badgeHtml(Claims.get({ name, address: addr })); }); }
      const links = CheeseMeter.placeLinks(name, addr, est.coords);
      if ($('today').classList.contains('slim')) $('map').insertAdjacentHTML('afterend', links.replace('class="pill-row"', 'class="pill-row below-map"'));
      else cm.insertAdjacentHTML('beforebegin', links);
      curKey = N.normName(est.owner).replace(/\s/g, '_');
      votes(curKey);
    } catch (e) {
      N.msg($('status'), 'The random pick could not load because the NY State data service is not answering. Tap Spin again in a minute.', 'error');
    }
    $('spinBtn').disabled = false;
  }
  let curKey = '';
  ['voteYes', 'voteNo'].forEach(id => $(id).addEventListener('click', () => { if (!curKey) return; localStorage.setItem('nycb.cat.' + curKey, id === 'voteYes' ? 'yes' : 'no'); votes(curKey); }));
  $('spinBtn').addEventListener('click', () => { $('today').hidden = false; show(); });
  const sec = $('today');
  if (sec && sec.classList.contains('slim')) sec.hidden = true; else show();
})();
