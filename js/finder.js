/* Bodega Finder: search stores by ZIP / neighborhood / name / location, show grades on a map + list. */
(function () {
  'use strict';
  const N = NYCB, esc = N.esc;
  N.addStrings({ es: { 'f.title': 'Buscador de bodegas', 'f.ph': 'Código postal, barrio o nombre', 'f.search': 'Buscar', 'f.near': '📍 Cerca de mí',
    'f.try': 'Pruebe:', 'f.only': 'Solo tiendas tipo bodega', 'f.grade': 'Calificación:', 'f.area': '🔎 Buscar en esta zona del mapa',
    'f.results': 'Resultados', 'f.start': 'Busque un código postal, barrio o nombre, o toque “Cerca de mí”.' } });
  N.renderChrome('finder');

  const $ = id => document.getElementById(id);
  const statusEl = $('status'), listEl = $('results'), countEl = $('count');
  $('gradeSrc').textContent = N.GRADE_SOURCE;
  const map = N.makeMap($('map'));
  const layer = map ? L.layerGroup().addTo(map) : null;
  let current = { stores: [], origin: null, label: '' };
  const markers = new Map();

  function storeLI(st, i) {
    const name = N.storeName(st), addr = N.storeAddress(st), g = st._grade;
    const dist = current.origin && st._coords ? ` · ${N.fmtDist(N.distM(current.origin, st._coords))}` : '';
    const dirs = st._coords ? `https://www.openstreetmap.org/directions?to=${st._coords[0]},${st._coords[1]}` : `https://www.openstreetmap.org/search?query=${encodeURIComponent(addr)}`;
    const li = document.createElement('li');
    li.innerHTML = `<details class="store" id="st-${i}"><summary><div class="name">${esc(name)}</div>
      <div class="small muted">${esc(addr)}${dist}</div><div>${N.gradeBadge(g)}</div></summary>
      <div class="body">
        ${g ? `<div class="small"><b>Latest inspection (${esc(N.fmtDate(g.latest.date))}):</b></div>${N.deficiencyList(g)}` : `<p class="small muted">${esc(N.t('grade.none'))}.</p>`}
        <p class="small muted">Licensed as ${esc(N.titleCase(st.entity_name))}${st.square_footage ? ` · ${Number(st.square_footage).toLocaleString()} sq ft` : ''} · License ${esc(st.license_number)}</p>
        <a class="small" href="${dirs}" target="_blank" rel="noopener">Directions (OpenStreetMap)</a>
        <div class="cheese-meter" hidden></div>
      </div></details>`;
    const det = li.querySelector('details');
    det.addEventListener('toggle', () => {
      if (det.open) {
        CheeseMeter.render(det.querySelector('.cheese-meter'), { name, address: addr, coords: st._coords });
        const m = markers.get(i); if (m && map) m.openPopup();
      }
    });
    return li;
  }

  function render() {
    const only = $('bodegaOnly').checked, gf = $('gradeFilter').value;
    let list = current.stores.filter(s => !only || N.isBodegaish(s));
    if (gf === 'none') list = list.filter(s => !s._grade);
    else if (gf) list = list.filter(s => s._grade && s._grade.latest.grade === gf);
    if (current.origin) list.sort((a, b) => (a._coords ? N.distM(current.origin, a._coords) : 1e9) - (b._coords ? N.distM(current.origin, b._coords) : 1e9));
    listEl.innerHTML = '';
    markers.clear();
    if (layer) layer.clearLayers();
    countEl.textContent = current.stores.length ? `${list.length} of ${current.stores.length} licensed stores · ${current.label}` : '';
    if (!current.stores.length) return;
    if (!list.length) { N.msg(statusEl, 'No stores match these filters. Try unticking “Bodega-style stores only” or choosing “All” grades.'); return; }
    const bounds = [];
    const frag = document.createDocumentFragment();
    list.forEach((st, i) => {
      frag.appendChild(storeLI(st, i));
      if (layer && st._coords) {
        const m = N.gradeMarker(st._coords, st._grade).bindPopup(`<b>${esc(N.storeName(st))}</b><br>${esc(N.storeAddress(st))}<br>${N.gradeBadge(st._grade, { streak: false })}`);
        m.on('click', () => { const d = document.getElementById('st-' + i); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); d.classList.add('hl'); setTimeout(() => d.classList.remove('hl'), 1500); } });
        m.addTo(layer); markers.set(i, m); bounds.push(st._coords);
      }
    });
    listEl.appendChild(frag);
    if (current.origin && layer) L.circleMarker(current.origin, { radius: 7, color: '#1d4ed8', fillColor: '#3b82f6', fillOpacity: 1 }).bindPopup('You are here').addTo(layer);
    if (map && bounds.length && !current.keepView) map.fitBounds(bounds, { padding: [24, 24], maxZoom: 16 });
  }

  async function run(area, label, origin, keepView) {
    statusEl.innerHTML = `<p class="notice">${esc(N.t('loading'))}</p>`;
    listEl.innerHTML = ''; countEl.textContent = '';
    try {
      const res = await N.storesWithGrades(area);
      current = { stores: res.stores, origin, label, keepView };
      statusEl.innerHTML = '';
      if (!res.stores.length) { N.msg(statusEl, `No licensed food stores found for ${label}. Check the spelling, or try a ZIP code.`); render(); return; }
      if (!res.gradesOk) N.msg(statusEl, 'Stores loaded, but inspection grades could not be loaded right now. Grades show as missing until you search again.', 'error');
      if (res.stores.length >= 600) statusEl.insertAdjacentHTML('beforeend', '<p class="notice small">Showing the first 600 matches. Narrow your search for the rest.</p>');
      render();
    } catch (e) {
      current = { stores: [], origin: null, label: '' };
      N.msg(statusEl, N.t('err.data'), 'error');
      if (layer) layer.clearLayers();
    }
  }

  function search(q) {
    const a = N.parseQuery(q);
    if (!a) return;
    history.replaceState(null, '', '?q=' + encodeURIComponent(q));
    run(a.zip ? { zip: a.zip } : { name: a.name || q }, a.label, null);
  }

  $('searchForm').addEventListener('submit', e => { e.preventDefault(); search($('q').value); });
  $('bodegaOnly').addEventListener('change', render);
  $('gradeFilter').addEventListener('change', render);
  $('nearMe').addEventListener('click', async () => {
    statusEl.innerHTML = '<p class="notice">Finding your location…</p>';
    try {
      const pos = await N.geolocate();
      history.replaceState(null, '', location.pathname);
      run({ circle: [pos[0], pos[1], 800] }, 'within ½ mile of you', pos);
    } catch (e) { N.msg(statusEl, e.message, 'error'); }
  });
  $('areaBtn').addEventListener('click', () => {
    if (!map) return;
    if (map.getZoom() < 14) { N.msg(statusEl, 'Zoom in a little more (a few blocks across), then search this area.'); return; }
    const b = map.getBounds();
    run({ box: [b.getNorth(), b.getWest(), b.getSouth(), b.getEast()].map(x => x.toFixed(5)) }, 'this map area', null, true);
  });
  document.addEventListener('langchange', render);

  const q0 = new URLSearchParams(location.search).get('q');
  if (q0) { $('q').value = q0; search(q0); }
})();
