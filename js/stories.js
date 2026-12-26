/* Bodega Stories: approved community stories (Apps Script) + daily news headlines (data/news.json). */
(function () {
  'use strict';
  const N = NYCB, esc = N.esc, C = SITE_CONFIG, $ = id => document.getElementById(id);
  N.addStrings({ es: { 'st.title': 'Historias de bodega', 'st.tag': 'Cada bodega tiene una historia. El dueño que sabe tu pedido, el gato que manda, la noche en que la bodega era la única luz de la cuadra.',
    'st.block': 'Desde la cuadra', 'st.tell': 'Cuenta tu historia', 'st.tellsub': 'Dueños y clientes, bienvenidos. Leemos cada historia antes de publicarla.',
    'st.f.bodega': 'Nombre de la bodega', 'st.f.boro': 'Condado', 'st.f.name': 'Tu nombre (opcional)', 'st.f.story': 'Tu historia', 'st.f.send': 'Enviar mi historia',
    'st.news': 'Bodegas en las noticias', 'st.newssrc': 'Los titulares enlazan a los medios originales. Se actualiza a diario desde Google News.' } });
  N.renderChrome('stories');
  let n = 0;
  function jsonp(url) {
    return new Promise((res, rej) => {
      const cb = 'nycbS' + (++n) + Date.now(), s = document.createElement('script'), t = setTimeout(() => { done(); rej(new Error('timeout')); }, 15000);
      function done() { clearTimeout(t); delete window[cb]; s.remove(); }
      window[cb] = d => { done(); res(d); };
      s.onerror = () => { done(); rej(new Error('load')); };
      s.src = url + (url.includes('?') ? '&' : '?') + 'callback=' + cb; document.body.appendChild(s);
    });
  }
  function client() { try { let c = localStorage.getItem('nycb.client'); if (!c) { c = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem('nycb.client', c); } return c; } catch (e) { return 'anon' + Date.now(); } }

  async function loadCommunity() {
    const el = $('community');
    try {
      const d = await jsonp(C.CHEESE_API_URL + '?stories=1');
      const list = (d && d.stories) || [];
      if (!d || !d.ok) throw new Error('x');
      el.innerHTML = list.length ? list.map(s => `<article class="story"><h3>${esc(s.bodega)}${s.borough ? ` <span class="small muted">· ${esc(s.borough)}</span>` : ''}</h3>
        <p>${esc(s.story)}</p><p class="small muted">${s.name ? '— ' + esc(s.name) + ', ' : ''}${esc(s.date)}</p></article>`).join('')
        : '<p class="muted">🐈 No stories up yet. The cat is waiting. Be the first.</p>';
    } catch (e) { el.innerHTML = '<p class="muted">🐈 Stories are coming soon. Send yours below.</p>'; }
  }
  async function loadNews() {
    const el = $('news');
    try {
      const d = await N.fetchJSON('data/news.json?d=' + new Date().toISOString().slice(0, 10));
      const items = (d && d.items) || [];
      el.innerHTML = items.length ? items.map(i => `<li><a href="${esc(i.link)}" target="_blank" rel="noopener">${esc(i.title)}</a><div class="small muted">${esc(i.source)}${i.date ? ' · ' + esc(N.fmtDate(i.date)) : ''}</div></li>`).join('') : '<li class="muted">No headlines right now.</li>';
    } catch (e) { el.innerHTML = '<li class="muted">Headlines could not load. Try again later.</li>'; }
  }
  $('storyForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, msg = $('formMsg'), btn = f.querySelector('button');
    const q = new URLSearchParams({ story: f.story.value.trim(), bodega: f.bodega.value.trim(), borough: f.borough.value, name: f.name.value.trim(), client: client() });
    if (q.get('story').length < 20) { msg.textContent = 'Tell us a little more (at least 20 characters).'; return; }
    btn.disabled = true; msg.textContent = 'Sending…';
    try {
      const d = await jsonp(C.CHEESE_API_URL + '?' + q.toString());
      if (d && d.sent) { f.reset(); msg.textContent = '❤️ Thanks! We’ll read it and put it up soon.'; }
      else msg.textContent = 'That didn’t go through. Please try again in a minute.';
    } catch (err) { msg.textContent = 'That didn’t go through. Please try again in a minute.'; }
    btn.disabled = false;
  });
  loadCommunity(); loadNews();
})();
