/* Bodega Stories: approved community stories (Apps Script) + daily news headlines (data/news.json). */
(function () {
  'use strict';
  const N = NYCB, esc = N.esc, C = SITE_CONFIG, $ = id => document.getElementById(id);
  N.addStrings({ es: { 'st.title': 'Historias de bodega', 'st.tag': 'Cada bodega tiene una historia. El dueño que sabe tu pedido, el gato que manda, la noche en que la bodega era la única luz de la cuadra.',
    'st.block': 'Desde la cuadra', 'st.city': 'Historias de la ciudad', 'st.readers': 'De nuestros lectores', 'st.citysub': 'Resúmenes breves escritos por NYC Bodega, con enlace a cada historia original.', 'st.tell': 'Cuenta tu historia', 'st.tellsub': 'Dueños y clientes, bienvenidos. Leemos cada historia antes de publicarla.',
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

  async function loadFeatured() {
    const el = $('featured');
    try {
      const d = await N.fetchJSON('data/featured.json?v=1');
      el.innerHTML = (d.items || []).map(s => `<article class="story"><h3>${esc(s.title)} <span class="small muted">· ${esc(s.place)}</span></h3>
        <p>${esc(s.summary)}</p><p class="small muted">Read the full story: <a href="${esc(s.link)}" target="_blank" rel="noopener">${esc(s.source)}</a>${s.date ? ' · ' + esc(N.fmtDate(s.date)) : ''}</p></article>`).join('');
    } catch (e) { el.innerHTML = ''; }
  }
  async function loadCommunity() {
    const el = $('community');
    try {
      const d = await jsonp(C.CHEESE_API_URL + '?stories=1');
      const list = (d && d.stories) || [];
      if (!d || !d.ok) throw new Error('x');
      el.innerHTML = list.length ? list.map(s => `<article class="story"><h3>${esc(s.bodega)}${s.borough ? ` <span class="small muted">· ${esc(s.borough)}</span>` : ''}</h3>
        <p>${esc(s.story)}</p><p class="small muted">${s.name ? '— ' + esc(s.name) + ', ' : ''}${esc(s.date)}</p></article>`).join('')
        : '<p class="muted">🐈 No stories from readers yet. Be the first.</p>';
    } catch (e) { el.innerHTML = '<p class="muted">🐈 Stories are coming soon. Send yours below.</p>'; }
  }
  function showStory(i) {
    const v = $('storyView');
    v.innerHTML = `<p class="small"><a href="stories.html">← All stories</a></p>
      <h2 class="sv-title">${esc(i.title)}</h2>
      <p class="small muted">${esc(i.source)}${i.date ? ' · ' + esc(N.fmtDate(i.date)) : ''}</p>
      ${i.excerpt ? `<blockquote class="sv-excerpt">${esc(i.excerpt)}</blockquote><p class="tiny muted">Excerpt from ${esc(i.source)}.</p>` : '<p class="muted">We only have the headline for this one so far.</p>'}
      <p><a class="sv-go" href="${esc(i.url || i.link)}" target="_blank" rel="noopener">Read the full story at ${esc(i.source)} →</a></p>`;
    v.hidden = false;
    v.scrollIntoView({ block: 'start' });
  }
  async function loadNews() {
    const el = $('news');
    try {
      const d = await N.fetchJSON('data/news.json?d=' + new Date().toISOString().slice(0, 10));
      const items = (d && d.items) || [];
      items.forEach((i, k) => { if (!i.id) i.id = 'n' + k; });
      el.innerHTML = items.length ? items.map(i => `<li><a href="stories.html?s=${esc(i.id)}" data-sid="${esc(i.id)}">${esc(i.title)}</a><div class="small muted">${esc(i.source)}${i.date ? ' · ' + esc(N.fmtDate(i.date)) : ''}</div></li>`).join('') : '<li class="muted">No headlines right now.</li>';
      el.addEventListener('click', e => {
        const a = e.target.closest('a[data-sid]'); if (!a) return;
        const i = items.find(x => x.id === a.dataset.sid); if (!i) return;
        e.preventDefault(); history.pushState(null, '', a.href); showStory(i);
      });
      const want = new URLSearchParams(location.search).get('s');
      const hit = want && items.find(x => x.id === want);
      if (hit) showStory(hit);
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
  loadFeatured(); loadCommunity(); loadNews();
})();
