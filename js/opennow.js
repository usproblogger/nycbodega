/* Open Now badges: match a store to an OpenStreetMap shop nearby and read its opening_hours.
   Shows a badge only when OSM has hours for a matching shop; otherwise nothing (never guessed). */
(function () {
  'use strict';
  const N = NYCB, C = SITE_CONFIG, OH = window.OpeningHours;
  const cache = new Map();
  async function shopsAround(ll, radius) {
    const k = ll.map(x => x.toFixed(3)).join(',') + ':' + radius;
    if (cache.has(k)) return cache.get(k);
    const q = `[out:json][timeout:25];nwr["shop"~"^(convenience|deli|supermarket|grocery)$"]["opening_hours"](around:${radius},${ll[0].toFixed(5)},${ll[1].toFixed(5)});out center tags;`;
    const p = (async () => {
      for (const url of C.OVERPASS_URLS) {
        try {
          const d = await N.fetchJSON(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }, 30000);
          if (d && Array.isArray(d.elements)) return d.elements.map(e => {
            const t = e.tags || {}, lat = e.lat != null ? e.lat : e.center && e.center.lat, lon = e.lon != null ? e.lon : e.center && e.center.lon;
            return lat == null ? null : { name: t.name || '', hours: t.opening_hours, ll: [lat, lon] };
          }).filter(Boolean);
        } catch (e) { /* try next */ }
      }
      return [];
    })();
    cache.set(k, p);
    return p;
  }
  const words = s => new Set(N.normName(s).split(' ').filter(w => w.length > 2 && !/^(DELI|GROCERY|MARKET|MINI|FOOD|CORP|THE|AND)$/.test(w)));
  function match(store, shops) {
    if (!store.coords) return null;
    let best = null, bd = Infinity;
    const w = words(store.name);
    for (const s of shops) {
      const d = N.distM(store.coords, s.ll);
      if (d > 60) continue;
      const sw = words(s.name), shared = [...w].some(x => sw.has(x));
      if ((shared && d < 60) || d < 20) { if (d < bd) { bd = d; best = s; } }
    }
    return best;
  }
  function badge(shop) {
    if (!shop || !OH) return '';
    const now = N.nyNow(), st = OH.status(shop.hours, now.dow, now.minutes);
    if (!st) return '';
    if (st.open) return `<span class="open-badge on">🟢 ${st.allDay ? 'Open 24/7' : 'Open now · till ' + OH.fmtMin(st.closesAt)}</span>`;
    return `<span class="open-badge off">🔴 Closed${st.opensAt != null ? ' · opens ' + OH.fmtMin(st.opensAt) : ''}</span>`;
  }
  /* Fill el with a badge for store {name, coords}; center/radius let a list share one lookup. */
  async function fill(el, store, center, radius) {
    if (!el || !store.coords) return;
    const shops = await shopsAround(center || store.coords, radius || 80);
    el.innerHTML = badge(match(store, shops));
  }
  window.OpenNow = { fill };
})();
