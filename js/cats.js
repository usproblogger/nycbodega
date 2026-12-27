/* Bodega Cats Wall: approved visitor photos (Apps Script + Drive), upload form with in-browser resize. */
(function () {
  'use strict';
  const N = NYCB, esc = N.esc, C = SITE_CONFIG, $ = id => document.getElementById(id);
  N.addStrings({ es: { 'c.title': 'Muro de gatos de bodega', 'c.tag': 'No están en la nómina, pero mandan. Conoce a los gatos detrás del mostrador.',
    'c.up': '¿Viste un gato de bodega?', 'c.upsub': 'Envía una foto. Pide permiso en la tienda y no incluyas personas. Revisamos cada foto antes de publicarla.',
    'c.f.photo': 'Foto', 'c.f.name': 'Nombre del gato (si lo sabes)', 'c.f.bodega': 'Nombre de la bodega', 'c.f.boro': 'Condado', 'c.f.send': 'Enviar mi gato' } });
  const onHome = !!document.getElementById('catsHome');
  if (!onHome) N.renderChrome('cats');
  let n = 0;
  function jsonp(url) {
    return new Promise((res, rej) => {
      const cb = 'nycbC' + (++n) + Date.now(), s = document.createElement('script'), t = setTimeout(() => { done(); rej(new Error('timeout')); }, 20000);
      function done() { clearTimeout(t); delete window[cb]; s.remove(); }
      window[cb] = d => { done(); res(d); };
      s.onerror = () => { done(); rej(new Error('load')); };
      s.src = url + '&callback=' + cb; document.body.appendChild(s);
    });
  }
  function client() { try { let c = localStorage.getItem('nycb.client'); if (!c) { c = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem('nycb.client', c); } return c; } catch (e) { return 'anon' + Date.now(); } }
  async function loadWall() {
    const el = $('wall');
    try {
      const d = await jsonp(C.CHEESE_API_URL + '?cats=1');
      const cats = (d && d.cats) || [];
      let seed = []; try { seed = (await N.fetchJSON('data/cats-seed.json?v=1')).items || []; } catch (e) { /* none */ }
      cats.push(...seed);
      el.innerHTML = cats.length ? cats.map(c => `<figure class="cat-tile"><img data-i="${cats.indexOf(c)}" src="${esc(c.img)}" alt="${esc(c.cat || 'Bodega cat')} at ${esc(c.bodega)}" loading="lazy">
        <figcaption><b>${esc(c.cat || 'Unnamed boss')}</b><span class="small muted">${esc(c.bodega)}${c.borough ? ' · ' + esc(c.borough) : ''}</span>${c.credit ? (onHome ? `<span class="tiny muted">📷 ${esc(c.credit)}, ${esc(c.license)}</span>` : `<span class="tiny muted">📷 <a href="${esc(c.source)}" target="_blank" rel="noopener">${esc(c.credit)}</a>, ${esc(c.license)}</span>`) : ''}</figcaption></figure>`).join('')
        : '<p class="muted">🐈 The wall is empty. The first cat gets the best spot.</p>';
      el.onclick = e => {
        const im = e.target.closest('img[data-i]'); if (!im) return;
        const c = cats[+im.dataset.i];
        N.lightbox(c.img, im.alt, `<b>${esc(c.cat || 'Unnamed boss')}</b> · ${esc(c.bodega)}${c.borough ? ' · ' + esc(c.borough) : ''}${c.credit ? `<div class="small muted">📷 ${onHome ? esc(c.credit) : `<a href="${esc(c.source)}" target="_blank" rel="noopener">${esc(c.credit)}</a>`}, ${esc(c.license)}</div>` : ''}${onHome ? '<a class="lb-go" href="cats.html">See all the cats →</a>' : ''}`);
      };
    } catch (e) { el.innerHTML = '<p class="muted">🐈 The cats are napping. Try again in a minute.</p>'; }
  }
  function resize(file) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const max = 1000, k = Math.min(1, max / Math.max(img.width, img.height));
        const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
        res(cv.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => rej(new Error('img'));
      img.src = url;
    });
  }
  const f = $('catForm');
  f.photo.addEventListener('change', async () => { const p = $('prev'); if (!f.photo.files[0]) { p.hidden = true; return; } try { p.src = await resize(f.photo.files[0]); p.hidden = false; } catch (e) { p.hidden = true; } });
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('catMsg'), btn = f.querySelector('button[type=submit]');
    if (!f.photo.files[0]) { msg.textContent = 'Pick a photo first.'; return; }
    btn.disabled = true; msg.textContent = 'Sending…';
    try {
      const img = await resize(f.photo.files[0]);
      await fetch(C.CHEESE_API_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ cat: 1, img, name: f.name.value.trim(), bodega: f.bodega.value.trim(), borough: f.borough.value, client: client() }) });
      f.reset(); $('prev').hidden = true; msg.textContent = '🐈 Got it! We’ll check the photo and put it on the wall soon.';
    } catch (err) { msg.textContent = 'That didn’t go through. Please try again in a minute.'; }
    btn.disabled = false;
  });
  let loaded = false;
  window.CatsWall = { load() { if (!loaded) { loaded = true; loadWall(); } } };
  if (!onHome) CatsWall.load();
})();
