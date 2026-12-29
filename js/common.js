/* NYC Bodega: shared helpers (data, i18n, layout, weather, grades). */
(function () {
  'use strict';
  const C = SITE_CONFIG;

  /* ---------------- i18n ---------------- */
  const STRINGS = {
    en: {
      'nav.home': 'Home', 'nav.finder': 'Finder', 'nav.grades': 'Grades', 'nav.today': 'Bodega of the Day',
      'nav.late': 'Open Late', 'nav.cheese': 'Cheese-o-Meter', 'nav.owners': 'For owners', 'nav.account': '🔑 Owner sign-in', 'nav.stock': 'What to Stock', 'nav.stories': '📖 Stories', 'nav.cats': '🐈 Cats',
      'footer.sources': 'Data: NY State Dept. of Agriculture & Markets (Retail Food Stores; Food Safety Inspections) via data.ny.gov · Weather: Open-Meteo · Maps & hours: © OpenStreetMap contributors',
      'footer.indep': 'Independent site, not affiliated with NY State or any bodega group.',
      'footer.copy': '© 2026 NYC Bodega', 'brand.tag': 'Heart of the Block',
      'grade.none': 'No recent inspection on file',
      'grade.streak': 'Clean streak', 'grade.inspected': 'Inspected',
      'err.data': 'The NY State data service is not answering right now. Please try again in a minute.',
      'loading': 'Loading…', 'lang': 'Español'
    },
    es: {
      'nav.home': 'Inicio', 'nav.finder': 'Buscador', 'nav.grades': 'Inspecciones', 'nav.today': 'Bodega del Día',
      'nav.late': 'Abierto tarde', 'nav.cheese': 'Quesómetro', 'nav.owners': 'Para dueños', 'nav.account': '🔑 Entrar', 'nav.stock': 'Qué vender', 'nav.stories': '📖 Historias', 'nav.cats': '🐈 Gatos',
      'footer.sources': 'Datos: Departamento de Agricultura y Mercados del Estado de NY (tiendas de alimentos; inspecciones) vía data.ny.gov · Clima: Open-Meteo · Mapas y horarios: © colaboradores de OpenStreetMap',
      'footer.indep': 'Sitio independiente, sin afiliación con el Estado de NY ni con ningún grupo de bodegas.',
      'footer.copy': '© 2026 NYC Bodega', 'brand.tag': 'El corazón de la cuadra', 'footer.about': 'Sobre NYC Bodega', 'home.queso': 'Hola, soy Queso 👋',
      'grade.none': 'Sin inspección reciente registrada',
      'grade.streak': 'Racha limpia', 'grade.inspected': 'Inspeccionada',
      'err.data': 'El servicio de datos del Estado de NY no responde ahora. Inténtelo de nuevo en un minuto.',
      'loading': 'Cargando…', 'lang': 'English'
    }
  };
  let lang = 'en'; try { localStorage.removeItem('nycb.lang'); } catch (e) { /* ignore */ } // English only (Alex, 2026-12-26)
  function t(key) { return (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.en[key] || key; }
  function addStrings(dict) { for (const l in dict) STRINGS[l] = Object.assign(STRINGS[l] || {}, dict[l]); }
  function applyI18n(root) {
    (root || document).querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.dataset.i18n;
      const html = el.hasAttribute('data-i18n-html'); // our own strings only
      if (STRINGS.en[k] === undefined) STRINGS.en[k] = html ? el.innerHTML : el.textContent; // markup text is the English default
      if (html) el.innerHTML = t(k); else el.textContent = t(k);
    });
    (root || document).querySelectorAll('[data-i18n-ph]').forEach(el => {
      const k = el.dataset.i18nPh;
      if (STRINGS.en[k] === undefined) STRINGS.en[k] = el.placeholder;
      el.placeholder = t(k);
    });
    document.documentElement.lang = lang;
  }
  function setLang(l) { lang = l; localStorage.setItem('nycb.lang', l); applyI18n(); document.dispatchEvent(new CustomEvent('langchange', { detail: l })); }

  /* ---------------- layout ---------------- */
  function renderChrome(active) {
    const OWNER = ['owners', 'stock', 'grades', 'account', 'qr'];
    const owner = OWNER.includes(active);
    const nav = owner
      ? [['owners.html', 'nav.owners', 'owners'], ['stock.html', 'nav.stock', 'stock'], ['grades.html', 'nav.grades', 'grades']]
      : [['index.html', 'nav.home', 'home']];
    const sw = owner
      ? '<div class="mode-stack"><a class="mode-switch" href="index.html">Back to personal mode</a><a class="mode-signin" href="account.html">🔑 Owner sign-in</a></div>'
      : '<a class="mode-switch" href="owners.html">Bodega owner?</a>';
    const header = document.createElement('header');
    header.className = 'site-header' + (owner ? ' owner-mode' : '');
    header.innerHTML = '<div class="wrap header-row"><a class="logo" href="' + (owner ? 'owners.html' : 'index.html') + '"><img class="logo-mark" src="images/brand/queso-128.png?v=2" alt="" width="40" height="40"> NYC Bodega<span class="logo-tag">' + (owner ? 'Owner mode' : '<span data-i18n="brand.tag">Heart of the Block</span>') + '</span></a>' + sw +
      '</div>' +
      '<nav class="wrap nav" aria-label="Main">' + nav.map(n => `<a href="${n[0]}" data-i18n="${n[1]}"${n[2] === active ? ' aria-current="page"' : ''}></a>`).join('') + '</nav>';
    document.body.prepend(header);
    /* Signed-in owners see "Owner sign-out" instead of "Owner sign-in" (Alex, 2026-12-29) */
    (function () { let ss = null; try { ss = JSON.parse(localStorage.getItem('nycb.owner') || 'null'); } catch (e) { }
      const si = header.querySelector('.mode-signin'); if (!si || !ss || !ss.token) return;
      si.textContent = '🔑 Owner sign-out'; si.href = '#';
      si.addEventListener('click', async e => { e.preventDefault(); try { if (window.Claims) await Claims.api({ op: 'signout', token: ss.token }); } catch (x) { } localStorage.removeItem('nycb.owner'); location.href = 'owners.html'; }); })();
    const footer = document.createElement('footer');
    footer.className = 'site-footer';
    footer.innerHTML = '<div class="wrap"><p data-i18n="footer.sources"></p><p data-i18n="footer.indep"></p><p data-i18n="footer.copy"></p><p><a href="about.html" data-i18n="footer.about">About NYC Bodega</a></p></div>';
    if (owner) ownerEmbed();
    document.body.append(footer);
    applyI18n();
  }


  /* Owner pages: "Put it on your site" copy-paste snippets with Queso and the Cheese-o-Meter. */
  function ownerEmbed() {
    const main = document.querySelector('main'); if (!main || document.getElementById('ownerEmbed')) return;
    const S = 'https://nycbodega.com/';
    const ifr = (q, t, w, h) => `<iframe src="${S}badge.html${q}" title="${t}" width="${w}" height="${h}" style="border:0;overflow:hidden" scrolling="no" loading="lazy"></iframe>`;
    const tiles = [
      ['🧀 Cheese-o-Meter', ifr('?cm=1&mini=1', 'Cheese-o-Meter on NYC Bodega', 172, 46), ifr('?cm=1&demo=1&mini=1', 'Cheese-o-Meter sample', 172, 46)],
      ['Queso badge', ifr('?mini=1', 'NYC Bodega', 172, 46)],
      ['Queso + link', `<a href="${S}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:5px;text-decoration:none;font:700 12px sans-serif;color:#1f2a5a"><img src="${S}images/brand/queso-128.png" alt="Queso, the NYC Bodega cat" width="24" height="24">Find us on NYC Bodega</a>`],
      ['Text link', `<a href="${S}" target="_blank" rel="noopener">NYC Bodega</a>`]
    ];
    const sec = document.createElement('section');
    sec.id = 'ownerEmbed'; sec.className = 'card owner-embed'; sec.style.marginTop = '18px';
    sec.innerHTML = `<h2><img src="images/brand/queso-128.png?v=2" alt="" width="30" height="30" style="vertical-align:-7px"> Put it on your site</h2>
      <p class="small muted">Free. Tap Copy, then paste into your site's HTML or a Blogger, Wix or Squarespace "Embed" block. For your own store's Cheese-o-Meter score, <a href="owners.html#mygrade">look up your bodega</a>; it only shows while your score is good.</p>
      <p class="small qr-perk-line">🖨️ <b>Free QR sign for your register:</b> <a href="owners.html#mygrade">look up your bodega</a> and tap QR sign. Once customers scan it, your store joins the 🎲 Random Bodega spin on our Home page, free.</p>
      <div class="embed-row">${tiles.map(([l, code, prev]) => `<div class="embed-tile"><div class="embed-prev">${prev || code}</div><div class="embed-lbl">${esc(l)}</div><textarea class="embed-code" hidden readonly>${esc(code)}</textarea><button type="button" class="embed-copy">Copy</button></div>`).join('')}
        <div class="embed-tile"><div class="embed-prev" style="font-size:32px">🖨️</div><div class="embed-lbl">QR sign for your register</div><a class="embed-copy" style="text-decoration:none" href="owners.html#mygrade">Make mine</a></div></div>`;
    main.appendChild(sec);
    wireCopy(sec);
  }
  function wireCopy(root) {
    root.querySelectorAll('.embed-copy').forEach(b => b.addEventListener('click', async () => {
      const t = b.parentNode.querySelector('.embed-code'); let ok = false;
      try { await navigator.clipboard.writeText(t.value); ok = true; } catch (e) { t.hidden = false; t.select(); try { ok = document.execCommand('copy'); } catch (e2) { } t.hidden = true; }
      const o = b.textContent; b.textContent = ok ? 'Copied ✓' : 'Copy failed'; setTimeout(() => { b.textContent = o; }, 1600);
    }));
  }

  /* ---------------- photo pop-up (close-up) ---------------- */
  function lightbox(src, alt, capHtml) {
    let box = document.getElementById('nycbLightbox');
    if (!box) {
      box = document.createElement('div'); box.id = 'nycbLightbox'; box.className = 'lightbox'; box.hidden = true;
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
      box.innerHTML = '<div class="lb-inner"><button class="lb-close" type="button" aria-label="Close">✕</button><img alt=""><div class="lb-cap"></div></div>';
      document.body.appendChild(box);
      const close = () => { box.hidden = true; document.body.classList.remove('lb-open'); };
      box.addEventListener('click', e => { if (e.target === box || e.target.closest('.lb-close')) close(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) close(); });
    }
    const img = box.querySelector('img'); img.hidden = !src; if (src) img.src = src; else img.removeAttribute('src'); img.alt = alt || '';
    box.classList.toggle('lb-text', !src);
    box.querySelector('.lb-cap').innerHTML = capHtml || '';
    box.hidden = false; document.body.classList.add('lb-open');
    box.querySelector('.lb-close').focus();
  }

  /* ---------------- utils ---------------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function titleCase(s) { return String(s || '').toLowerCase().replace(/\b([a-z])/g, m => m.toUpperCase()).replace(/\b(Llc|Inc|Corp|Ny)\b/g, m => m.toUpperCase()); }
  function sqlStr(s) { return "'" + String(s).replace(/'/g, "''") + "'"; }
  function fmtDate(iso) {
    if (!iso) return '';
    const d = new Date(iso.slice(0, 10) + 'T12:00:00');
    return d.toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }
  function distM(a, b) { // haversine meters, [lat,lng]
    const R = 6371000, toR = x => x * Math.PI / 180;
    const dLat = toR(b[0] - a[0]), dLng = toR(b[1] - a[1]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a[0])) * Math.cos(toR(b[0])) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function fmtDist(m) { return m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1609.34).toFixed(1) + ' mi'; }
  function nyNow() { // wall-clock parts in New York
    const p = new Intl.DateTimeFormat('en-US', { timeZone: C.TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hour12: false })
      .formatToParts(new Date()).reduce((o, x) => (o[x.type] = x.value, o), {});
    const dow = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday); // 0=Mon
    return { dateStr: `${p.year}-${p.month}-${p.day}`, dow, minutes: (parseInt(p.hour, 10) % 24) * 60 + parseInt(p.minute, 10) };
  }
  function msg(el, text, kind) { el.innerHTML = `<p class="notice ${kind || ''}">${esc(text)}</p>`; }

  /* ---------------- fetch ---------------- */
  async function fetchJSON(url, opts, timeoutMs) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeoutMs || 20000);
    try {
      const r = await fetch(url, Object.assign({ signal: ctl.signal }, opts || {}));
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally { clearTimeout(timer); }
  }
  function soql(base, params) {
    const u = new URL(base);
    Object.entries(params).forEach(([k, v]) => { if (v != null) u.searchParams.set(k, v); });
    return fetchJSON(u.toString());
  }
  const storeCounties = 'county in(' + C.STORE_COUNTIES.map(sqlStr).join(',') + ')';
  const inspCounties = 'county in(' + C.INSPECTION_COUNTIES.map(sqlStr).join(',') + ')';

  /* Area spec: {zip} | {circle:[lat,lng,m]} | {box:[n,w,s,e]} | {name} */
  function areaWhere(area, geoField, zipField) {
    if (area.zip) return `${zipField}=${sqlStr(area.zip)}`;
    if (area.circle) return `within_circle(${geoField}, ${area.circle[0]}, ${area.circle[1]}, ${Math.round(area.circle[2])})`;
    if (area.box) return `within_box(${geoField}, ${area.box[0]}, ${area.box[1]}, ${area.box[2]}, ${area.box[3]})`;
    return null;
  }
  function likeTerm(term) { return sqlStr('%' + term.toUpperCase().replace(/[%_]/g, '') + '%'); }

  async function fetchStores(area, limit) {
    let where = storeCounties;
    const aw = areaWhere(area, 'georeference', 'zip_code');
    if (aw) where += ' AND ' + aw;
    if (area.name) where += ` AND (upper(dba_name) like ${likeTerm(area.name)} OR upper(entity_name) like ${likeTerm(area.name)})`;
    return soql(C.STORES_URL, {
      $select: 'license_number,estab_type,entity_name,dba_name,street_number,street_name,city,zip_code,square_footage,georeference,county',
      $where: where, $limit: limit || 600, $order: 'dba_name'
    });
  }
  async function fetchInspections(area, limit) {
    let where = inspCounties;
    const aw = areaWhere(area, 'georeference', 'zipcode');
    if (aw) where += ' AND ' + aw;
    if (area.name) where += ` AND (upper(owner_name) like ${likeTerm(area.name)} OR upper(trade_name) like ${likeTerm(area.name)})`;
    if (area.county) where += ` AND county=${sqlStr(area.county)}`;
    if (area.owner) where += ` AND owner_name=${sqlStr(area.owner)}`;
    if (area.street) where += ` AND street=${sqlStr(area.street)}`;
    return soql(C.INSPECTIONS_URL, {
      $select: 'county,inspection_grade,inspection_date,trade_name,owner_name,street,city,zipcode,deficiency_number,deficiency_description,georeference',
      $where: where, $limit: limit || 5000, $order: 'inspection_date DESC'
    });
  }

  /* ---------------- address normalization & grade join ---------------- */
  const ABBR = { AVENUE: 'AVE', AV: 'AVE', STREET: 'ST', STR: 'ST', ROAD: 'RD', BOULEVARD: 'BLVD', BLVD: 'BLVD', PLACE: 'PL', PARKWAY: 'PKWY',
    DRIVE: 'DR', LANE: 'LN', TERRACE: 'TER', COURT: 'CT', HIGHWAY: 'HWY', EXPRESSWAY: 'EXPY', TURNPIKE: 'TPKE', SQUARE: 'SQ',
    EAST: 'E', WEST: 'W', NORTH: 'N', SOUTH: 'S', SAINT: 'ST', FIRST: '1', SECOND: '2', THIRD: '3', FOURTH: '4', FIFTH: '5' };
  function normStreet(s) {
    return String(s || '').toUpperCase().replace(/#+/g, ' ').replace(/[.,'"]/g, ' ').replace(/\b(\d+)(ST|ND|RD|TH)\b/g, '$1')
      .split(/\s+/).filter(Boolean).map(w => ABBR[w] || w).join(' ').trim();
  }
  function normName(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\b(INC|CORP|CORPORATION|LLC|CO|LTD)\b/g, ' ').replace(/\s+/g, ' ').trim(); }
  function zip5(z) { return String(z || '').slice(0, 5); }
  function storeAddrKey(st) { return normStreet((st.street_number || '') + ' ' + (st.street_name || '')) + '|' + zip5(st.zip_code); }
  function inspAddrKey(r) { return normStreet(r.street) + '|' + zip5(r.zipcode); }

  /* Group inspection rows into establishments with their latest inspection. */
  function groupInspections(rows) {
    const byEst = new Map();
    for (const r of rows) {
      const k = normName(r.owner_name) + '#' + inspAddrKey(r);
      let e = byEst.get(k);
      if (!e) {
        e = { key: k, owner: r.owner_name, trade: r.trade_name, street: r.street, city: r.city, zip: zip5(r.zipcode), county: r.county,
          coords: r.georeference && r.georeference.coordinates ? [r.georeference.coordinates[1], r.georeference.coordinates[0]] : null,
          addrKey: inspAddrKey(r), inspections: new Map() };
        byEst.set(k, e);
      }
      const d = (r.inspection_date || '').slice(0, 10);
      let insp = e.inspections.get(d);
      if (!insp) { insp = { date: d, grade: r.inspection_grade, deficiencies: [] }; e.inspections.set(d, insp); }
      // grade ordering on same day: keep the worst one if mixed
      if (r.inspection_grade && r.inspection_grade > (insp.grade || '')) insp.grade = r.inspection_grade;
      if (r.deficiency_number && !insp.deficiencies.some(x => x.number === r.deficiency_number && x.text === r.deficiency_description))
        insp.deficiencies.push({ number: r.deficiency_number, text: r.deficiency_description || '' });
    }
    const list = [];
    for (const e of byEst.values()) {
      const hist = [...e.inspections.values()].sort((a, b) => b.date.localeCompare(a.date));
      e.history = hist; e.latest = hist[0];
      let streak = 0; for (const h of hist) { if (h.grade === 'A') streak++; else break; }
      e.aStreak = streak;
      delete e.inspections;
      list.push(e);
    }
    return list;
  }
  function buildGradeIndex(rows) {
    const ests = groupInspections(rows);
    const byAddr = new Map();
    ests.forEach(e => { if (!byAddr.has(e.addrKey)) byAddr.set(e.addrKey, []); byAddr.get(e.addrKey).push(e); });
    return { ests, byAddr };
  }
  /* Match a licensed store to its inspection record: same address, then owner name; else nearest point within 15 m with a name match. */
  function matchGrade(store, index) {
    const sName = normName(store.entity_name), dName = normName(store.dba_name);
    const nameHit = e => { const o = normName(e.owner), tr = normName(e.trade); return o === sName || (o && sName.startsWith(o)) || (tr && (dName.startsWith(tr) || sName.startsWith(tr))); };
    const cands = index.byAddr.get(storeAddrKey(store)) || [];
    if (cands.length) {
      const named = cands.filter(nameHit);
      if (named.length) return pickLatest(named);
      if (cands.length === 1) return cands[0];
    }
    const sc = storeCoords(store);
    if (sc) {
      const near = index.ests.filter(e => e.coords && distM(sc, e.coords) < 15 && nameHit(e));
      if (near.length) return pickLatest(near);
    }
    return null;
  }
  function pickLatest(list) { return list.slice().sort((a, b) => b.latest.date.localeCompare(a.latest.date))[0]; }
  function storeCoords(st) { const g = st.georeference; return g && g.coordinates ? [g.coordinates[1], g.coordinates[0]] : null; }
  function storeName(st) { return titleCase(st.dba_name || st.entity_name); }
  function storeAddress(st) {
    return titleCase(((st.street_number || '') + ' ' + String(st.street_name || '').replace(/#+/g, '')).replace(/\s+/g, ' ').trim()) + ', ' + titleCase(st.city) + ', NY ' + zip5(st.zip_code);
  }
  function isBodegaish(st) {
    const sq = parseFloat(st.square_footage);
    const nm = ((st.dba_name || '') + ' ' + (st.entity_name || '')).toUpperCase();
    return (!isNaN(sq) && sq > 0 && sq <= C.BODEGA_MAX_SQFT) || C.BODEGA_NAME_WORDS.some(w => nm.includes(w));
  }

  /* Combined lookup: stores in an area + their grades. */
  async function storesWithGrades(area) {
    const [stores, insp] = await Promise.all([fetchStores(area), fetchInspections(area).catch(() => null)]);
    const index = insp ? buildGradeIndex(insp) : null;
    stores.forEach(s => { s._grade = index ? matchGrade(s, index) : null; s._coords = storeCoords(s); });
    return { stores, gradesOk: !!insp };
  }

  /* ---------------- grade badge ---------------- */
  function gradeBadge(est, opts) {
    opts = opts || {};
    if (!est || !est.latest) return `<span class="badge grade-none">${esc(t('grade.none'))}</span>`;
    const g = est.latest.grade || '?';
    let h = `<span class="badge grade grade-${esc(g)}" title="NY State inspection grade ${esc(g)}">${esc(g)}</span>`;
    if (opts.date !== false) h += ` <span class="muted small">${esc(t('grade.inspected'))} ${esc(fmtDate(est.latest.date))}</span>`;
    if (g === 'A' && opts.streak !== false) h += ` <span class="badge streak" title="Latest inspection grade is A${est.aStreak > 1 ? '; ' + est.aStreak + ' A grades in a row on file' : ''}">✨ ${esc(t('grade.streak'))}${est.aStreak > 1 ? ' ×' + est.aStreak : ''}</span>`;
    return h;
  }
  function deficiencyList(est) {
    if (!est || !est.latest) return '';
    const d = est.latest.deficiencies;
    if (!d.length) return '<p class="small muted">No deficiencies listed for this inspection.</p>';
    return '<ul class="deficiencies">' + d.map(x => `<li><b>${esc(x.number)}</b> ${esc(x.text.replace(/^[-\s]+/, ''))}</li>`).join('') + '</ul>';
  }
  const GRADE_SOURCE = 'Grades: NY State Dept. of Agriculture & Markets, Food Safety Inspections (last 24 months). A = no critical deficiencies, B = deficiencies not critical, C = critical deficiency found.';

  /* ---------------- weather ---------------- */
  const WMO = { 0: ['Clear', '🌙'], 1: ['Mostly clear', '🌙'], 2: ['Partly cloudy', '⛅'], 3: ['Overcast', '☁️'], 45: ['Fog', '🌫️'], 48: ['Freezing fog', '🌫️'],
    51: ['Light drizzle', '🌦️'], 53: ['Drizzle', '🌦️'], 55: ['Heavy drizzle', '🌧️'], 56: ['Freezing drizzle', '🧊'], 57: ['Freezing drizzle', '🧊'],
    61: ['Light rain', '🌧️'], 63: ['Rain', '🌧️'], 65: ['Heavy rain', '🌧️'], 66: ['Freezing rain', '🧊'], 67: ['Freezing rain', '🧊'],
    71: ['Light snow', '🌨️'], 73: ['Snow', '🌨️'], 75: ['Heavy snow', '❄️'], 77: ['Snow grains', '🌨️'], 80: ['Rain showers', '🌦️'], 81: ['Rain showers', '🌧️'],
    82: ['Violent showers', '⛈️'], 85: ['Snow showers', '🌨️'], 86: ['Heavy snow showers', '❄️'], 95: ['Thunderstorm', '⛈️'], 96: ['Thunderstorm, hail', '⛈️'], 99: ['Thunderstorm, hail', '⛈️'] };
  async function getWeather() {
    const cached = JSON.parse(sessionStorage.getItem('nycb.wx') || 'null');
    if (cached && Date.now() - cached.at < 10 * 60 * 1000) return cached.data;
    const data = await fetchJSON(C.WEATHER_URL, null, 10000);
    if (!data || !data.current) throw new Error('no weather');
    sessionStorage.setItem('nycb.wx', JSON.stringify({ at: Date.now(), data }));
    return data;
  }
  function snackAdvice(temp, code, precip) {
    if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snowing: hot chopped cheese and a coffee, boots on.';
    if (precip > 0 || [51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(code)) return 'Wet out: grab an umbrella, or the closest bodega wins.';
    if (temp <= 32) return 'Freezing: hot tea and a BEC, walk fast.';
    if (temp <= 50) return 'Chilly: hoodie weather for a quick snack run.';
    if (temp >= 85) return 'Hot: ice-cold drinks from the back fridge.';
    return 'Easy snack-run weather.';
  }
  async function renderWeather(el) {
    if (!el) return;
    el.textContent = t('loading');
    try {
      const w = await getWeather();
      const c = w.current, info = WMO[c.weather_code] || ['Weather', '🌡️'];
      el.innerHTML = `<span aria-hidden="true">${info[1]}</span> NYC right now: <b>${Math.round(c.temperature_2m)}°F</b>, ${esc(info[0].toLowerCase())}${c.precipitation > 0 ? `, ${c.precipitation} mm precip` : ''}. <span class="muted">${esc(snackAdvice(c.temperature_2m, c.weather_code, c.precipitation))}</span> <span class="small muted">(Open-Meteo)</span>`;
    } catch (e) {
      el.textContent = 'Weather is unavailable right now. Dress for New York.';
    }
  }

  /* ---------------- places / zips ---------------- */
  const NEIGHBORHOODS = {
    'harlem': '10027', 'east harlem': '10029', 'el barrio': '10029', 'spanish harlem': '10029', 'washington heights': '10032', 'inwood': '10034',
    'upper west side': '10024', 'upper east side': '10028', 'midtown': '10019', 'hells kitchen': '10036', "hell's kitchen": '10036', 'chelsea': '10011',
    'east village': '10009', 'lower east side': '10002', 'chinatown': '10013', 'soho': '10012', 'tribeca': '10013', 'financial district': '10004',
    'west village': '10014', 'greenwich village': '10012', 'murray hill': '10016', 'gramercy': '10010', 'kips bay': '10016',
    'williamsburg': '11211', 'bushwick': '11237', 'bed-stuy': '11221', 'bed stuy': '11221', 'bedford-stuyvesant': '11216', 'crown heights': '11213',
    'park slope': '11215', 'sunset park': '11220', 'red hook': '11231', 'greenpoint': '11222', 'flatbush': '11226', 'east new york': '11207',
    'brownsville': '11212', 'bay ridge': '11209', 'bensonhurst': '11214', 'coney island': '11224', 'gravesend': '11223', 'fort greene': '11205',
    'clinton hill': '11205', 'prospect heights': '11238', 'downtown brooklyn': '11201', 'brooklyn heights': '11201', 'cobble hill': '11201',
    'astoria': '11103', 'long island city': '11101', 'lic': '11101', 'jackson heights': '11372', 'corona': '11368', 'elmhurst': '11373',
    'flushing': '11354', 'jamaica': '11432', 'ridgewood': '11385', 'sunnyside': '11104', 'woodside': '11377', 'forest hills': '11375',
    'mott haven': '10454', 'south bronx': '10455', 'hunts point': '10474', 'fordham': '10458', 'belmont': '10458', 'tremont': '10457',
    'concourse': '10451', 'highbridge': '10452', 'kingsbridge': '10463', 'riverdale': '10471', 'parkchester': '10462', 'soundview': '10473',
    'st george': '10301', 'stapleton': '10304', 'port richmond': '10302', 'tottenville': '10307',
    'columbus circle': '10019', 'times square': '10036', 'union square': '10003', 'herald square': '10001', 'penn station': '10001',
    'grand central': '10017', 'flatiron': '10010', 'nolita': '10012', 'little italy': '10013', 'two bridges': '10002', 'battery park': '10280',
    'morningside heights': '10027', 'hamilton heights': '10031', 'yorkville': '10128', 'lenox hill': '10065', 'dumbo': '11201',
    'carroll gardens': '11231', 'boerum hill': '11217', 'gowanus': '11215', 'windsor terrace': '11218', 'kensington': '11218',
    'ditmas park': '11226', 'midwood': '11230', 'sheepshead bay': '11235', 'brighton beach': '11235', 'canarsie': '11236',
    'east flatbush': '11203', 'prospect lefferts gardens': '11225', 'bedford park': '10468', 'morris park': '10462', 'pelham bay': '10461',
    'throgs neck': '10465', 'castle hill': '10462', 'melrose': '10451', 'morrisania': '10456', 'university heights': '10453',
    'woodhaven': '11421', 'richmond hill': '11418', 'ozone park': '11416', 'rego park': '11374', 'kew gardens': '11415',
    'bayside': '11361', 'maspeth': '11378', 'glendale': '11385', 'east elmhurst': '11369', 'far rockaway': '11691', 'rockaway': '11694',
    'new brighton': '10301', 'great kills': '10308'
  };
  function lev(a, b) {
    const d = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } }
    return d[b.length];
  }
  function fuzzyHood(q) {
    q = q.toLowerCase().replace(/[^a-z' -]/g, '').replace(/\s+/g, ' ').trim();
    if (q.length < 4) return null;
    let best = null, bd = 99;
    for (const k of Object.keys(NEIGHBORHOODS)) { const dd = lev(q, k); if (dd < bd) { bd = dd; best = k; } }
    return bd <= (q.length >= 9 ? 2 : 1) ? best : null;
  }
  function boroughOf(zip) { const z = +zip; return z < 10300 ? 'Manhattan' : z < 10400 ? 'Staten Island' : z < 10500 ? 'Bronx' : (z >= 11200 && z < 11300) ? 'Brooklyn' : 'Queens'; }
  /* Fill a <select> with neighborhoods grouped by borough. */
  function hoodSelect(sel) {
    const g = {};
    Object.keys(NEIGHBORHOODS).filter(k => !/^(lic|bed stuy|hells kitchen|el barrio)$/.test(k)).sort().forEach(k => { (g[boroughOf(NEIGHBORHOODS[k])] = g[boroughOf(NEIGHBORHOODS[k])] || []).push(k); });
    sel.innerHTML = '<option value="">Pick a neighborhood…</option>' + ['Manhattan', 'Brooklyn', 'Queens', 'Bronx', 'Staten Island'].map(b => `<optgroup label="${b}">${(g[b] || []).map(k => `<option value="${esc(k)}">${esc(titleCase(k))}</option>`).join('')}</optgroup>`).join('');
  }
  /* Free-text place in NYC (landmark, street, address) via OpenStreetMap Nominatim. */
  async function geocodeNYC(q) {
    const u = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&bounded=1&viewbox=-74.26,40.92,-73.70,40.49&q=' + encodeURIComponent(/new york|nyc|brooklyn|queens|bronx|staten/i.test(q) ? q : q + ', New York City');
    const d = await fetchJSON(u, {}, 12000);
    return d && d[0] ? { ll: [+d[0].lat, +d[0].lon], label: String(d[0].display_name || q).split(',').slice(0, 2).join(',') } : null;
  }
  /* Parse a search box: zip -> {zip}, known neighborhood -> {zip, label}, else {name}. */
  function parseQuery(q) {
    q = (q || '').trim();
    if (!q) return null;
    if (/^\d{5}$/.test(q)) return { zip: q, label: 'ZIP ' + q };
    const B = { queens: 'Queens', brooklyn: 'Kings', bronx: 'Bronx', 'the bronx': 'Bronx', manhattan: 'New York', 'staten island': 'Richmond' };
    if (B[q.toLowerCase()]) return { county: B[q.toLowerCase()], label: titleCase(q) + ' (whole borough)' };
    const n = NEIGHBORHOODS[q.toLowerCase()];
    if (n) return { zip: n, label: titleCase(q) + ' (ZIP ' + n + ')' };
    const f = fuzzyHood(q);
    if (f) return { zip: NEIGHBORHOODS[f], label: titleCase(f) + ' (ZIP ' + NEIGHBORHOODS[f] + ')', fixed: f };
    return { name: q, label: '“' + q + '”' };
  }
  function geolocate() {
    return new Promise((res, rej) => {
      if (!navigator.geolocation) return rej(new Error('Location is not available in this browser.'));
      navigator.geolocation.getCurrentPosition(p => res([p.coords.latitude, p.coords.longitude]),
        e => rej(new Error(e.code === 1 ? 'Location permission was denied. Search by ZIP or neighborhood instead.' : 'Could not get your location. Search by ZIP or neighborhood instead.')),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
    });
  }
  /* Approximate center of a ZIP from licensed store points. */
  async function zipCenter(zip) {
    const rows = await soql(C.STORES_URL, { $select: 'georeference', $where: `zip_code=${sqlStr(zip)} AND georeference IS NOT NULL`, $limit: 200 });
    const pts = rows.map(r => r.georeference && r.georeference.coordinates).filter(Boolean);
    if (!pts.length) return null;
    return [pts.reduce((s, p) => s + p[1], 0) / pts.length, pts.reduce((s, p) => s + p[0], 0) / pts.length];
  }

  /* ---------------- map ---------------- */
  function makeMap(el, center, zoom) {
    if (typeof L === 'undefined') { el.innerHTML = '<p class="notice">Map could not load. The list still works.</p>'; return null; }
    const map = L.map(el, { scrollWheelZoom: false }).setView(center || C.NYC_CENTER, zoom || 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
    return map;
  }
  const GRADE_COLORS = { A: '#1a8f4c', B: '#d99a00', C: '#c8372d' };
  function gradeMarker(latlng, est) {
    const g = est && est.latest ? est.latest.grade : null;
    return L.circleMarker(latlng, { radius: 8, weight: 2, color: '#fff', fillColor: GRADE_COLORS[g] || '#7a7a7a', fillOpacity: 0.95 });
  }

  window.NYCB = { wireCopy, lightbox, t, addStrings, applyI18n, setLang, getLang: () => lang, renderChrome, esc, titleCase, sqlStr, fmtDate, distM, fmtDist, nyNow, msg,
    fetchJSON, soql, fetchStores, fetchInspections, groupInspections, buildGradeIndex, matchGrade, storesWithGrades, storeCoords, storeName,
    storeAddress, isBodegaish, gradeBadge, deficiencyList, GRADE_SOURCE, renderWeather, getWeather, WMO, parseQuery, geolocate, zipCenter, hoodSelect, geocodeNYC,
    makeMap, gradeMarker, GRADE_COLORS, inspCounties, normName, normStreet };
})();
