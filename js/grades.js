/* Inspection Grades: latest grade per establishment from the NY State inspections dataset. */
(function () {
  'use strict';
  const N = NYCB, esc = N.esc;
  N.addStrings({ es: { 'g.title': 'Calificaciones de inspección',
    'g.intro': 'La última inspección estatal de seguridad alimentaria de cada tienda, con la fecha y lo que encontró el inspector. A (sin deficiencias críticas), B (deficiencias no críticas), C (se encontró una deficiencia crítica).',
    'f.ph': 'Código postal, barrio o nombre', 'f.search': 'Buscar', 'f.near': '📍 Cerca de mí', 'f.try': 'Pruebe:', 'f.grade': 'Calificación:' } });
  N.renderChrome('grades');
  const $ = id => document.getElementById(id);
  const statusEl = $('status'), listEl = $('results');
  $('src').textContent = N.GRADE_SOURCE + ' Source: NY State Dept. of Agriculture & Markets via data.ny.gov.';
  const WORDS = SITE_CONFIG.BODEGA_NAME_WORDS;
  let ests = [], origin = null, label = '';

  function li(e, i) {
    const name = N.titleCase(e.trade || e.owner), addr = `${N.titleCase(e.street)}, ${N.titleCase(e.city)}, NY ${e.zip}`;
    const dist = origin && e.coords ? ` · ${N.fmtDist(N.distM(origin, e.coords))}` : '';
    const past = e.history.slice(1, 6).map(h => `<span class="pill">${esc(N.fmtDate(h.date))}: <b>${esc(h.grade)}</b></span>`).join(' ');
    const el = document.createElement('li');
    el.innerHTML = `<details class="store"><summary><div class="name">${esc(name)}</div><div class="small muted">${esc(addr)}${dist}</div>
      <div>${N.gradeBadge(e)}</div></summary><div class="body">
      <div class="small"><b>Inspection on ${esc(N.fmtDate(e.latest.date))}, grade ${esc(e.latest.grade)}</b></div>${N.deficiencyList(e)}
      ${past ? `<div class="small" style="margin-top:8px">Earlier inspections on file:</div><div class="pill-row">${past}</div>` : ''}
      <p class="small muted">Operator: ${esc(N.titleCase(e.owner))}</p>
      <p class="small"><b>📍 ${esc(addr)}</b></p>
      <div class="mini-map" style="height:200px;border-radius:12px;margin:6px 0" hidden></div>
      <div class="pill-row"><a class="pill" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name + ', ' + addr)}">Open in Google Maps</a>
      <a class="pill" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(addr)}">Directions</a></div>
      <div class="cheese-meter" hidden></div></div></details>`;
    const det = el.querySelector('details');
    det.addEventListener('toggle', () => {
      if (!det.open) return;
      CheeseMeter.render(det.querySelector('.cheese-meter'), { name, address: addr, coords: e.coords });
      const mEl = det.querySelector('.mini-map');
      if (e.coords && !mEl.dataset.done) {
        mEl.hidden = false; mEl.dataset.done = '1';
        const m = N.makeMap(mEl, e.coords, 17);
        if (m) { N.gradeMarker(e.coords, e).addTo(m).bindPopup(esc(name)); setTimeout(() => m.invalidateSize(), 50); }
      }
    });
    return el;
  }

  function render() {
    const gf = $('gradeFilter').value, sort = $('sort').value, only = $('bodegaOnly').checked;
    let list = ests.filter(e => (!gf || e.latest.grade === gf) && (!only || WORDS.some(w => ((e.trade || '') + ' ' + (e.owner || '')).toUpperCase().includes(w))));
    const nm = e => (e.trade || e.owner || '');
    const cmp = {
      name: (a, b) => nm(a).localeCompare(nm(b)),
      date: (a, b) => b.latest.date.localeCompare(a.latest.date),
      grade: (a, b) => a.latest.grade.localeCompare(b.latest.grade) || nm(a).localeCompare(nm(b)),
      worst: (a, b) => b.latest.grade.localeCompare(a.latest.grade) || nm(a).localeCompare(nm(b))
    }[sort];
    list.sort(origin && sort === 'name' ? (a, b) => N.distM(origin, a.coords || [0, 0]) - N.distM(origin, b.coords || [0, 0]) : cmp);
    const c = { A: 0, B: 0, C: 0 }; ests.forEach(e => { c[e.latest.grade] = (c[e.latest.grade] || 0) + 1; });
    $('stats').innerHTML = ests.length ? `<span class="stat">${ests.length} inspected stores · ${esc(label)}</span>` +
      ['A', 'B', 'C'].map(g => `<span class="stat"><span class="badge grade grade-${g}">${g}</span> ${c[g] || 0}</span>`).join('') : '';
    listEl.innerHTML = '';
    if (ests.length && !list.length) { N.msg(statusEl, 'No stores match this filter.'); return; }
    if (ests.length) statusEl.innerHTML = '';
    const f = document.createDocumentFragment();
    list.slice(0, 400).forEach((e, i) => f.appendChild(li(e, i)));
    listEl.appendChild(f);
    if (list.length > 400) listEl.insertAdjacentHTML('beforeend', '<li class="notice small">Showing 400. Filter or narrow your search to see the rest.</li>');
  }

  async function run(area, lbl, org) {
    statusEl.innerHTML = `<p class="notice">${esc(N.t('loading'))}</p>`; listEl.innerHTML = ''; $('stats').innerHTML = '';
    try {
      const rows = await N.fetchInspections(area, 8000);
      ests = N.groupInspections(rows); origin = org; label = lbl;
      if (!ests.length) { N.msg(statusEl, `No inspections on file in the last 24 months for ${lbl}. Try a ZIP code or another spelling.`); render(); return; }
      render();
    } catch (e) { ests = []; N.msg(statusEl, N.t('err.data'), 'error'); }
  }
  function search(q) {
    const a = N.parseQuery(q); if (!a) return;
    history.replaceState(null, '', '?q=' + encodeURIComponent(q));
    run(a.zip ? { zip: a.zip } : a.county ? { county: a.county } : { name: a.name }, a.label, null);
  }
  $('searchForm').addEventListener('submit', e => { e.preventDefault(); search($('q').value); });
  ['gradeFilter', 'sort', 'bodegaOnly'].forEach(id => $(id).addEventListener('change', render));
  $('nearMe').addEventListener('click', async () => {
    statusEl.innerHTML = '<p class="notice">Finding your location…</p>';
    try { const p = await N.geolocate(); run({ circle: [p[0], p[1], 800] }, 'within ½ mile of you', p); }
    catch (e) { N.msg(statusEl, e.message, 'error'); }
  });
  document.addEventListener('langchange', render);
  const q0 = new URLSearchParams(location.search).get('q');
  if (q0) { $('q').value = q0; search(q0); }
})();
