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
  /* Two-step Google lookup that uses the free tiers:
     1) Text Search asking for the place ID only (free, unlimited). Place IDs may be kept, so it's saved per store.
     2) Place Details for rating + price (its own 1,000 free a month). Rating/price are never stored, only cached 30 min. */
  async function placeId(name, address, coords) {
    const pk = 'nycb.pid:' + (name + ' ' + address).toLowerCase();
    try { const v = localStorage.getItem(pk); if (v !== null) return v || null; } catch (e) { /* ignore */ }
    const body = { textQuery: (name + ' ' + address).trim(), pageSize: 1 };
    if (coords) body.locationBias = { circle: { center: { latitude: coords[0], longitude: coords[1] }, radius: 300 } };
    const data = await NYCB.fetchJSON(SITE_CONFIG.PLACES_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': GOOGLE_PLACES_KEY.trim(), 'X-Goog-FieldMask': 'places.id' },
      body: JSON.stringify(body)
    }, 10000);
    const id = (data && data.places && data.places[0] && data.places[0].id) || '';
    try { localStorage.setItem(pk, id); } catch (e) { /* ignore */ }
    return id || null;
  }
  async function lookup(name, address, coords) {
    const k = 'nycb.cheese:' + (name + ' ' + address).toLowerCase();
    const hit = cacheGet(k);
    if (hit !== undefined) return hit;
    const id = await placeId(name, address, coords);
    let p = null;
    if (id) {
      p = await NYCB.fetchJSON('https://places.googleapis.com/v1/places/' + encodeURIComponent(id), {
        headers: { 'X-Goog-Api-Key': GOOGLE_PLACES_KEY.trim(), 'X-Goog-FieldMask': 'id,displayName,priceLevel,rating,userRatingCount,googleMapsUri' }
      }, 10000);
      if (p && !sameName(name, p.displayName && p.displayName.text)) {
        p = null;
        try { localStorage.setItem('nycb.pid:' + (name + ' ' + address).toLowerCase(), ''); } catch (e) { /* ignore */ }
      }
    }
    cacheSet(k, p);
    return p;
  }


  function cheeses(n) {
    let h = '<span class="cheese-icons" role="img" aria-label="' + n + ' of 4 cheese: ' + LABELS[n] + '">';
    for (let i = 1; i <= 4; i++) h += `<span class="cheese ${i <= n ? 'on' : 'off'}" aria-hidden="true">🧀</span>`;
    return h + '</span>';
  }

  /* ---------- Bodega Score recipe ----------
     Inspection grade 40% + Quality-o-Meter (Google reviews) 35% + Cheese Meter price 25%.
     Every part is 1-5; a part with no data (no grade, no reviews, no price) counts as 1. */
  const RECIPE = { grade: 0.40, quality: 0.35, price: 0.25 };
  function gradePts(est) { const g = est && est.latest && est.latest.grade; return g === 'A' ? 5 : g === 'B' ? 3 : 1; }
  function qualityPts(g) {
    if (!g || typeof g.rating !== 'number' || !g.userRatingCount) return 1;
    const trust = Math.min(1, Math.log10(g.userRatingCount + 1) / 2); // 99+ reviews = full trust
    return 1 + (g.rating - 1) * trust;
  }
  function cheeseLevel(g, votes) {
    const gl = g && LEVELS[g.priceLevel];
    if (gl) return { lvl: gl, src: 'google' };
    if (votes && votes.n) return { lvl: votes.avg, src: 'votes', n: votes.n };
    return null;
  }
  function pricePts(cl) { return cl ? 5 - (Math.min(4, Math.max(1, cl.lvl)) - 1) * 4 / 3 : 1; }
  function score(store) {
    const cl = cheeseLevel(store.g, store.votes);
    const parts = { grade: gradePts(store.grade), quality: qualityPts(store.g), price: pricePts(cl) };
    const total = parts.grade * RECIPE.grade + parts.quality * RECIPE.quality + parts.price * RECIPE.price;
    return { total: Math.round(total * 10) / 10, parts, cl };
  }
  function scoreChip(sc) {
    const cls = sc.total >= 4 ? 'hi' : sc.total >= 2.5 ? 'mid' : 'lo';
    return `<span class="score-chip ${cls}" title="Cheese-o-Meter: grade ${sc.parts.grade.toFixed(1)}, reviews ${sc.parts.quality.toFixed(1)}, price ${sc.parts.price.toFixed(1)}">🧀 ${sc.total.toFixed(1)}<small>/5</small></span>`;
  }
  function cheese5(v) {
    let h = `<span class="cheese-icons big" role="img" aria-label="${v.toFixed(1)} of 5 cheese">`;
    for (let i = 1; i <= 5; i++) { const f = Math.max(0, Math.min(1, v - (i - 1))); h += `<span class="cheese5" aria-hidden="true"><span class="c-off">🧀</span><span class="c-on" style="width:${Math.round(f * 100)}%">🧀</span></span>`; }
    return h + '</span>';
  }
  function bar(v) { return `<span class="pbar"><span style="width:${Math.round((v - 1) / 4 * 100)}%"></span></span> <b>${v.toFixed(1)}</b>`; }
  function qualityText(g) {
    if (!g || typeof g.rating !== 'number' || !g.userRatingCount) return 'No Google reviews yet';
    return `★ ${g.rating.toFixed(1)} on ${g.userRatingCount.toLocaleString()} Google review${g.userRatingCount === 1 ? '' : 's'}${g.googleMapsUri ? ` · <a href="${esc(g.googleMapsUri)}" target="_blank" rel="noopener">Google Maps</a>` : ''}`;
  }
  async function googleFor(store) {
    if (store.g !== undefined) return store.g;
    if (!enabled()) return (store.g = null);
    try { store.g = await lookup(store.name, store.address, store.coords); } catch (e) { store.g = null; }
    return store.g;
  }
  async function votesFor(store) {
    if (store.votes !== undefined) return store.votes;
    if (!SITE_CONFIG.CHEESE_API_URL) return (store.votes = null);
    const id = vkey(store);
    try { const d = await jsonp(SITE_CONFIG.CHEESE_API_URL + '?ids=' + encodeURIComponent(id)); store.votes = d && d.data ? d.data[id] || null : null; }
    catch (e) { store.votes = null; }
    return store.votes;
  }

  /* Render into el. store = {name, address, coords, grade, g?, votes?}. */
  async function render(el, store) {
    if (!el) return;
    if (el.dataset.loaded) return;
    el.dataset.loaded = '1';
    el.hidden = false;
    el.innerHTML = '<span class="small muted">Cheese Meter: loading…</span>';
    await Promise.all([googleFor(store), votesFor(store)]);
    draw(el, store);
  }
  function draw(el, store) {
    const id = vkey(store);
    let mine = 0; try { mine = Number(localStorage.getItem('nycb.vote:' + id)) || 0; } catch (e) { /* ignore */ }
    const sc = score(store), cl = sc.cl, gr = store.grade && store.grade.latest && store.grade.latest.grade;
    let h = `<div class="com-head"><span class="cheese-title">Cheese-o-Meter</span> ${cheese5(sc.total)} <span class="com-total">${sc.total.toFixed(1)}<small>/5</small></span></div>`;
    h += '<table class="com-parts small"><tbody>';
    h += `<tr><td>🅰️ Inspection grade <span class="muted">40%</span></td><td>${bar(sc.parts.grade)}</td><td class="muted">${gr ? 'Grade ' + esc(gr) : 'No inspection on file'}</td></tr>`;
    h += `<tr><td>⭐ Reviews <span class="muted">35%</span></td><td>${bar(sc.parts.quality)}</td><td class="muted">${qualityText(store.g)}</td></tr>`;
    let ptxt = 'No price info or votes yet';
    if (cl) { const l = Math.min(4, Math.max(1, Math.round(cl.lvl))); ptxt = `${'🧀'.repeat(l)} ${LABELS[l]}${cl.src === 'votes' ? ` · ${cl.lvl.toFixed(1)} from ${cl.n} vote${cl.n === 1 ? '' : 's'}` : ' · Google'}`; }
    h += `<tr><td>💲 Price <span class="muted">25%</span></td><td>${bar(sc.parts.price)}</td><td class="muted">${ptxt}</td></tr>`;
    h += '</tbody></table><div class="small muted">Cheaper, cleaner and better reviewed = more cheese. Missing info counts as 1.</div>';
    if (SITE_CONFIG.CHEESE_API_URL) {
      h += '<div class="cheese-vote small">Your price vote: ';
      for (let i = 1; i <= 4; i++) h += `<button type="button" class="cheese-btn${mine === i ? ' picked' : ''}" data-v="${i}" title="${LABELS[i]}" aria-label="${i} cheese: ${LABELS[i]}">${'🧀'.repeat(i)}</button>`;
      h += '</div><div class="small muted">1 cheese = cheap, 4 = pricey. Votes from visitors like you.</div>';
    }
    el.innerHTML = h;
    el.querySelectorAll('.cheese-btn').forEach(b => b.addEventListener('click', async () => {
      const v = Number(b.dataset.v);
      el.querySelectorAll('.cheese-btn').forEach(x => x.disabled = true);
      try {
        const d = await jsonp(SITE_CONFIG.CHEESE_API_URL + '?store=' + encodeURIComponent(id) + '&level=' + v + '&client=' + encodeURIComponent(clientId()));
        try { localStorage.setItem('nycb.vote:' + id, String(v)); } catch (e) { /* ignore */ }
        store.votes = d && d.data ? d.data[id] || null : store.votes;
        draw(el, store);
        el.dispatchEvent(new CustomEvent('scorechange', { bubbles: true, detail: score(store) }));
      } catch (e) { el.querySelectorAll('.cheese-btn').forEach(x => x.disabled = false); }
    }));
  }

  /* One Google Nearby Search around a point: bodega-type places with rating + price. */
  async function nearby(center, radius) {
    if (!enabled()) return [];
    const k = 'nycb.near:' + center.map(x => x.toFixed(3)).join(',') + ':' + radius;
    const hit = cacheGet(k); if (hit !== undefined) return hit;
    const data = await NYCB.fetchJSON('https://places.googleapis.com/v1/places:searchNearby', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': GOOGLE_PLACES_KEY.trim(),
        'X-Goog-FieldMask': 'places.id,places.displayName,places.location,places.priceLevel,places.rating,places.userRatingCount,places.googleMapsUri' },
      body: JSON.stringify({ includedPrimaryTypes: ['convenience_store', 'grocery_store', 'deli', 'liquor_store'], maxResultCount: 20, rankPreference: 'DISTANCE',
        locationRestriction: { circle: { center: { latitude: center[0], longitude: center[1] }, radius } } })
    }, 10000);
    const out = (data && data.places) || [];
    cacheSet(k, out);
    return out;
  }
  /* Match a NY State store to one of the nearby Google places. */
  function matchPlace(store, places) {
    if (!store.coords) return null;
    let best = null, bd = 1e9;
    places.forEach(p => {
      if (!p.location) return;
      const d = NYCB.distM(store.coords, [p.location.latitude, p.location.longitude]);
      const named = sameName(store.name, p.displayName && p.displayName.text);
      if ((named && d < 90) || d < 12) { if (d < bd) { bd = d; best = p; } }
    });
    return best;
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
  window.CheeseMeter = { enabled, render, placeLinks, score, scoreChip, nearby, matchPlace, votesFor, googleFor };
})();
