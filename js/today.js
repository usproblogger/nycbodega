/* Bodega of the Day: deterministic daily pick among NYC stores whose latest grade is A. */
(function () {
  'use strict';
  const N = NYCB, esc = N.esc, C = SITE_CONFIG;
  N.addStrings({ es: { 'd.title': '⭐ Bodega del Día' } });
  N.renderChrome('today');
  const $ = id => document.getElementById(id);
  const today = N.nyNow().dateStr;
  $('dateLine').textContent = new Date(today + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  function seedFrom(str) { // FNV-1a 32-bit
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h;
  }
  const NAME_WORDS = ['DELI', 'GROCERY', 'MINI MARKET', 'BODEGA', 'CANDY'];
  const poolWhere = N.inspCounties + " AND inspection_grade='A' AND (" +
    NAME_WORDS.map(w => `upper(trade_name) like '%${w}%' OR upper(owner_name) like '%${w}%'`).join(' OR ') + ')';

  async function pick() {
    const cacheKey = 'nycb.botd.' + today;
    Object.keys(localStorage).filter(k => k.startsWith('nycb.botd.') && k !== cacheKey).forEach(k => localStorage.removeItem(k));
    const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
    if (cached) return cached;
    const cnt = await N.soql(C.INSPECTIONS_URL, { $select: 'count(*) as n', $where: poolWhere });
    const n = parseInt(cnt[0].n, 10);
    if (!n) throw new Error('empty pool');
    const seed = seedFrom('nycbodega:' + today);
    for (let k = 0; k < 8; k++) {
      const off = (seed + k * 7919) % n;
      const row = (await N.soql(C.INSPECTIONS_URL, { $select: 'owner_name,street,zipcode', $where: poolWhere, $order: 'owner_name,street,inspection_date,zipcode', $offset: off, $limit: 1 }))[0];
      if (!row) continue;
      const rows = await N.fetchInspections({ owner: row.owner_name, street: row.street }, 200);
      const est = N.groupInspections(rows.filter(r => r.zipcode === row.zipcode))[0];
      if (est && est.latest.grade === 'A') {
        const out = { est, picked: today };
        try { localStorage.setItem(cacheKey, JSON.stringify(out)); } catch (e) { /* ignore */ }
        return out;
      }
    }
    throw new Error('no A-grade pick');
  }

  function votes(key) {
    const v = localStorage.getItem('nycb.cat.' + key);
    let yes = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('nycb.cat.') && localStorage.getItem(k) === 'yes') yes++; }
    $('voteMsg').textContent = v ? `Your vote today: ${v === 'yes' ? '🐈 cat spotted' : 'no cat'}. Cats you've reported on this device: ${yes}.` : '';
  }

  (async function () {
    try {
      const { est } = await pick();
      const name = N.titleCase(est.trade || est.owner), addr = `${N.titleCase(est.street)}, ${N.titleCase(est.city)}, NY ${est.zip}`;
      $('fName').textContent = name; $('fAddr').textContent = addr;
      $('fGrade').innerHTML = N.gradeBadge(est);
      $('fDef').innerHTML = `<p class="small muted">Operator: ${esc(N.titleCase(est.owner))}. ${est.latest.deficiencies.length ? '' : 'No deficiencies listed at the latest inspection.'}</p>` + (est.latest.deficiencies.length ? N.deficiencyList(est) : '');
      $('fDirs').href = est.coords ? `https://www.openstreetmap.org/directions?to=${est.coords[0]},${est.coords[1]}` : `https://www.openstreetmap.org/search?query=${encodeURIComponent(addr)}`;
      $('featured').hidden = false; $('status').innerHTML = '';
      if (est.coords) { const map = N.makeMap($('map'), est.coords, 16); if (map) N.gradeMarker(est.coords, est).addTo(map).bindPopup(`<b>${esc(name)}</b><br>${esc(addr)}`); }
      else $('map').hidden = true;
      CheeseMeter.render($('fCheese'), { name, address: addr, coords: est.coords });
      $('fCheese').insertAdjacentHTML('beforebegin', CheeseMeter.placeLinks(name, addr, est.coords));
      const key = today + '.' + N.normName(est.owner).replace(/\s/g, '_');
      ['voteYes', 'voteNo'].forEach(id => $(id).addEventListener('click', () => { localStorage.setItem('nycb.cat.' + key, id === 'voteYes' ? 'yes' : 'no'); votes(key); }));
      votes(key);
    } catch (e) {
      N.msg($('status'), 'Today\'s pick could not load because the NY State data service is not answering. Please try again in a minute.', 'error');
    }
  })();
})();
