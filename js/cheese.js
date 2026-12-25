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

  const GENERIC = new Set(['deli','delicatessen','grocery','groceries','and','the','corp','inc','llc','mini','market','food','foods','store','convenience','candy','bodega','of','ny','nyc','new','york','1']);
  function toks(x) { return String(x || '').toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(t => t && !GENERIC.has(t)); }
  function sameName(a, b) { const A = toks(a), B = new Set(toks(b)); if (!A.length || !B.size) return false; return A.some(t => B.has(t)); }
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
        'X-Goog-FieldMask': 'places.id,places.displayName,places.priceLevel,places.rating,places.userRatingCount,places.googleMapsUri' },
      body: JSON.stringify(body)
    }, 10000);
    let p = (data && data.places && data.places[0]) || null;
    if (p && !sameName(name, p.displayName && p.displayName.text)) p = null;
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
    if (!enabled()) { return renderVotes(el, store); }
    if (el.dataset.loaded) return;
    el.dataset.loaded = '1';
    el.hidden = false;
    el.innerHTML = '<span class="small muted">Cheese Meter: checking Google…</span>';
    try {
      const p = await lookup(store.name, store.address, store.coords);
      const lvl = p ? LEVELS[p.priceLevel] : 0;
      if (!lvl) { delete el.dataset.loaded; return renderVotes(el, store, p); }
      let h = '<span class="cheese-title">Cheese Meter</span> ';
      h += cheeses(lvl) + ` <span class="small">${LABELS[lvl]}</span>`;
      if (typeof p.rating === 'number') h += ` <span class="g-rating">★ ${p.rating.toFixed(1)}</span>${p.userRatingCount ? ` <span class="small muted">(${p.userRatingCount.toLocaleString()})</span>` : ''}`;
      h += `<div class="small muted">Prices &amp; ratings from Google${p.googleMapsUri ? ` · <a href="${esc(p.googleMapsUri)}" target="_blank" rel="noopener">View on Google Maps</a>` : ''}</div>`;
      el.innerHTML = h;
    } catch (e) {
      delete el.dataset.loaded;
      return renderVotes(el, store);
    }
  }


  /* Place links: Google Maps page, Directions, Street View (keyless links),
     plus a Street View photo when GOOGLE_PLACES_KEY is set (needs Street View Static API on that key). */
  function placeLinks(name, address, coords) {
    const enc = encodeURIComponent;
    const q = enc(name + ', ' + address);
    const sv = coords ? `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${coords[0]},${coords[1]}` : `https://www.google.com/maps/search/?api=1&query=${q}`;
    let img = '';
    if (enabled() && typeof GOOGLE_STREETVIEW_PHOTO !== 'undefined' && GOOGLE_STREETVIEW_PHOTO && coords) {
      const src = `https://maps.googleapis.com/maps/api/streetview?size=600x300&location=${coords[0]},${coords[1]}&fov=80&source=outdoor&key=${enc(GOOGLE_PLACES_KEY)}`;
      img = `<a href="${sv}" target="_blank" rel="noopener"><img class="sv-photo" src="${src}" alt="Street View of ${name.replace(/"/g, '')}" loading="lazy" style="width:100%;max-height:220px;object-fit:cover;border-radius:12px;margin:6px 0" onerror="this.parentNode.remove()"></a>`;
    }
    return `${img}<div class="pill-row">
      <a class="pill" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${q}">📍 Google Maps page</a>
      <a class="pill" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${enc(address)}">🧭 Directions</a>
      <a class="pill" target="_blank" rel="noopener" href="${sv}">👀 Street View</a></div>`;
  }


  /* Free Cheese Meter: visitors vote 1-4 cheese on prices; shared average via
     SITE_CONFIG.CHEESE_API_URL (Google Apps Script + Sheet). One vote per device per store. */
  function vkey(store) { return String((store.name || '') + ' ' + (store.address || '')).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 120); }
  function clientId() {
    try { let c = localStorage.getItem('nycb.client'); if (!c) { c = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem('nycb.client', c); } return c; }
    catch (e) { return 'anon' + Math.random().toString(36).slice(2, 10); }
  }
  function jsonp(url) {
    return new Promise((ok, bad) => {
      const cb = 'nycbCheese' + Math.random().toString(36).slice(2);
      const sc = document.createElement('script');
      const t = setTimeout(() => { cleanup(); bad(new Error('timeout')); }, 12000);
      function cleanup() { clearTimeout(t); try { delete window[cb]; } catch (e) { window[cb] = undefined; } sc.remove(); }
      window[cb] = d => { cleanup(); ok(d); };
      sc.onerror = () => { cleanup(); bad(new Error('load')); };
      sc.src = url + (url.indexOf('?') < 0 ? '?' : '&') + 'callback=' + cb;
      document.head.appendChild(sc);
    });
  }
  function voteHtml(el, id, info, mine) {
    const avg = info && info.n ? info.avg : 0;
    const lvl = Math.round(avg);
    let h = '<span class="cheese-title">Cheese Meter</span> ';
    h += avg ? cheeses(Math.min(4, Math.max(1, lvl))) + ` <span class="small">${LABELS[Math.min(4, Math.max(1, lvl))]} · ${avg.toFixed(1)} from ${info.n} vote${info.n === 1 ? '' : 's'}</span>`
             : '<span class="small muted">No price votes yet. Be the first.</span>';
    h += '<div class="cheese-vote small">How pricey is it? ';
    for (let i = 1; i <= 4; i++) h += `<button type="button" class="cheese-btn${mine === i ? ' picked' : ''}" data-v="${i}" title="${LABELS[i]}" aria-label="${i} cheese: ${LABELS[i]}">${'🧀'.repeat(i)}</button>`;
    h += '</div><div class="small muted">1 cheese = cheap, 4 = pricey. Votes from visitors like you.</div>';
    el.innerHTML = h;
    el.querySelectorAll('.cheese-btn').forEach(b => b.addEventListener('click', async () => {
      const v = Number(b.dataset.v);
      el.querySelectorAll('.cheese-btn').forEach(x => x.disabled = true);
      try {
        const d = await jsonp(SITE_CONFIG.CHEESE_API_URL + '?store=' + encodeURIComponent(id) + '&level=' + v + '&client=' + encodeURIComponent(clientId()));
        try { localStorage.setItem('nycb.vote:' + id, String(v)); } catch (e) { /* ignore */ }
        voteHtml(el, id, d && d.data ? d.data[id] : null, v);
      } catch (e) { el.querySelectorAll('.cheese-btn').forEach(x => x.disabled = false); }
    }));
  }
  async function renderVotes(el, store, gp) {
    if (!SITE_CONFIG.CHEESE_API_URL) { el.hidden = true; el.innerHTML = ''; return; }
    if (el.dataset.loaded) return;
    el.dataset.loaded = '1';
    el.hidden = false;
    const id = vkey(store);
    let mine = 0; try { mine = Number(localStorage.getItem('nycb.vote:' + id)) || 0; } catch (e) { /* ignore */ }
    el.innerHTML = '<span class="small muted">Cheese Meter: loading votes…</span>';
    try {
      const d = await jsonp(SITE_CONFIG.CHEESE_API_URL + '?ids=' + encodeURIComponent(id));
      voteHtml(el, id, d && d.data ? d.data[id] : null, mine);
    } catch (e) { voteHtml(el, id, null, mine); }
    if (gp && typeof gp.rating === 'number') el.insertAdjacentHTML('beforeend', `<div class="small muted">Google rating <span class="g-rating">★ ${gp.rating.toFixed(1)}</span>${gp.userRatingCount ? ` (${gp.userRatingCount.toLocaleString()})` : ''}${gp.googleMapsUri ? ` · <a href="${esc(gp.googleMapsUri)}" target="_blank" rel="noopener">View on Google Maps</a>` : ''}</div>`);
  }

  window.CheeseMeter = { enabled, render, placeLinks };
})();
