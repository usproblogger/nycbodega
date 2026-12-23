/* Cheese Meter: Google price level (1-4 cheese) + rating, fetched on demand
 * from Places API (New) Text Search. Hidden entirely when GOOGLE_PLACES_KEY is empty.
 * Results are cached only in sessionStorage for 30 minutes. */
(function () {
  'use strict';
  const TTL = 30 * 60 * 1000;
  const LEVELS = { PRICE_LEVEL_INEXPENSIVE: 1, PRICE_LEVEL_MODERATE: 2, PRICE_LEVEL_EXPENSIVE: 3, PRICE_LEVEL_VERY_EXPENSIVE: 4 };
  const LABELS = { 1: 'Inexpensive', 2: 'Moderate', 3: 'Expensive', 4: 'Very expensive' };
  const esc = s => NYCB.esc(s);

  function enabled() { return typeof GOOGLE_PLACES_KEY === 'string' && GOOGLE_PLACES_KEY.trim() !== ''; }

  function cacheGet(k) {
    try {
      const v = JSON.parse(sessionStorage.getItem(k) || 'null');
      if (v && Date.now() - v.at < TTL) return v.data;
      sessionStorage.removeItem(k);
    } catch (e) { /* ignore */ }
    return undefined;
  }
  function cacheSet(k, data) { try { sessionStorage.setItem(k, JSON.stringify({ at: Date.now(), data })); } catch (e) { /* full or blocked */ } }

  async function lookup(name, address, coords) {
    const q = (name + ' ' + address).trim();
    const k = 'nycb.cheese:' + q.toLowerCase();
    const hit = cacheGet(k);
    if (hit !== undefined) return hit;
    const body = { textQuery: q, pageSize: 1 };
    if (coords) body.locationBias = { circle: { center: { latitude: coords[0], longitude: coords[1] }, radius: 300 } };
    const data = await NYCB.fetchJSON(SITE_CONFIG.PLACES_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': GOOGLE_PLACES_KEY.trim(),
        'X-Goog-FieldMask': 'places.id,places.priceLevel,places.rating,places.userRatingCount,places.googleMapsUri' },
      body: JSON.stringify(body)
    }, 10000);
    const p = (data && data.places && data.places[0]) || null;
    cacheSet(k, p);
    return p;
  }

  function cheeses(n) {
    let h = '<span class="cheese-icons" role="img" aria-label="' + n + ' of 4 cheese: ' + LABELS[n] + '">';
    for (let i = 1; i <= 4; i++) h += `<span class="cheese ${i <= n ? 'on' : 'off'}" aria-hidden="true">🧀</span>`;
    return h + '</span>';
  }

  /* Render into el. store = {name, address, coords}. Fetches once per element. */
  async function render(el, store) {
    if (!el) return;
    if (!enabled()) { el.hidden = true; el.innerHTML = ''; return; }
    if (el.dataset.loaded) return;
    el.dataset.loaded = '1';
    el.hidden = false;
    el.innerHTML = '<span class="small muted">Cheese Meter: checking Google…</span>';
    try {
      const p = await lookup(store.name, store.address, store.coords);
      if (!p) { el.innerHTML = '<span class="cheese-title">Cheese Meter</span> <span class="small muted">Not found on Google.</span>'; return; }
      const lvl = LEVELS[p.priceLevel];
      let h = '<span class="cheese-title">Cheese Meter</span> ';
      h += lvl ? cheeses(lvl) + ` <span class="small">${LABELS[lvl]}</span>` : '<span class="small muted">No price info</span>';
      if (typeof p.rating === 'number') h += ` <span class="g-rating">★ ${p.rating.toFixed(1)}</span>${p.userRatingCount ? ` <span class="small muted">(${p.userRatingCount.toLocaleString()})</span>` : ''}`;
      h += `<div class="small muted">Prices &amp; ratings from Google${p.googleMapsUri ? ` · <a href="${esc(p.googleMapsUri)}" target="_blank" rel="noopener">View on Google Maps</a>` : ''}</div>`;
      el.innerHTML = h;
    } catch (e) {
      el.innerHTML = '<span class="small muted">Cheese Meter is unavailable right now.</span>';
      delete el.dataset.loaded;
    }
  }


  /* Place links: Google Maps page, Directions, Street View (keyless links),
     plus a Street View photo when GOOGLE_PLACES_KEY is set (needs Street View Static API on that key). */
  function placeLinks(name, address, coords) {
    const enc = encodeURIComponent;
    const q = enc(name + ', ' + address);
    const sv = coords ? `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${coords[0]},${coords[1]}` : `https://www.google.com/maps/search/?api=1&query=${q}`;
    let img = '';
    if (enabled() && coords) {
      const src = `https://maps.googleapis.com/maps/api/streetview?size=600x300&location=${coords[0]},${coords[1]}&fov=80&source=outdoor&key=${enc(GOOGLE_PLACES_KEY)}`;
      img = `<a href="${sv}" target="_blank" rel="noopener"><img class="sv-photo" src="${src}" alt="Street View of ${name.replace(/"/g, '')}" loading="lazy" style="width:100%;max-height:220px;object-fit:cover;border-radius:12px;margin:6px 0" onerror="this.parentNode.remove()"></a>`;
    }
    return `${img}<div class="pill-row">
      <a class="pill" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${q}">📍 Google Maps page</a>
      <a class="pill" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${enc(address)}">🧭 Directions</a>
      <a class="pill" target="_blank" rel="noopener" href="${sv}">👀 Street View</a></div>`;
  }

  window.CheeseMeter = { enabled, render, placeLinks };
})();
