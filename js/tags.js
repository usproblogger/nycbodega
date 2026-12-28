/* Store tags (24/7, ATM, Chopped cheese…): suggested by visitors and owners, shown once approved in the sheet. */
(function () {
  'use strict';
  const N = NYCB, esc = N.esc, C = SITE_CONFIG;
  const TAGS = [['24/7', '🕛'], ['Deli counter', '🥪'], ['ATM', '🏧'], ['Chopped cheese', '<img class="ci" src="images/cheese/big-wedge.png?v=1" alt="">'], ['Cat on duty', '🐈'], ['EBT/SNAP', '💳'], ['Hot food', '🔥'], ['Cash only', '💵']];
  const ICON = Object.fromEntries(TAGS);
  let n = 0;
  function jsonp(url) {
    return new Promise((res, rej) => {
      const cb = 'nycbT' + (++n) + Date.now(), s = document.createElement('script'), t = setTimeout(() => { done(); rej(new Error('timeout')); }, 15000);
      function done() { clearTimeout(t); delete window[cb]; s.remove(); }
      window[cb] = d => { done(); res(d); };
      s.onerror = () => { done(); rej(new Error('load')); };
      s.src = url + '&callback=' + cb; document.body.appendChild(s);
    });
  }
  const key = st => String((st.name || '') + ' ' + (st.address || ''));
  const norm = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 120);
  function client() { try { let c = localStorage.getItem('nycb.client'); if (!c) { c = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem('nycb.client', c); } return c; } catch (e) { return 'anon' + Date.now(); } }
  async function render(el, store) {
    if (!el || !C.CHEESE_API_URL) return;
    let have = [];
    try { const d = await jsonp(C.CHEESE_API_URL + '?tags=1&tids=' + encodeURIComponent(key(store))); have = (d && d.data && d.data[norm(key(store))]) || []; } catch (e) { /* no tags */ }
    const sentKey = 'nycb.tags:' + norm(key(store));
    let sent = []; try { sent = JSON.parse(localStorage.getItem(sentKey) || '[]'); } catch (e) { /* ignore */ }
    el.innerHTML = `<div class="tag-row">${have.map(t => `<span class="store-tag">${ICON[t] || '🏷️'} ${esc(t)}</span>`).join('')}</div>
      <button type="button" class="tag-open secondary small">🏷️ Know this spot? Add a tag</button>
      <div class="tag-pick" hidden>${TAGS.filter(([t]) => !have.includes(t)).map(([t, i]) => `<button type="button" class="tag-btn${sent.includes(t) ? ' sent' : ''}" data-t="${esc(t)}"${sent.includes(t) ? ' disabled' : ''}>${i} ${esc(t)}</button>`).join('')}
      <p class="small muted tag-msg">Tags show up once we check them.</p></div>`;
    el.querySelector('.tag-open').addEventListener('click', () => { const p = el.querySelector('.tag-pick'); p.hidden = !p.hidden; });
    el.querySelectorAll('.tag-btn').forEach(b => b.addEventListener('click', async () => {
      b.disabled = true;
      try {
        const d = await jsonp(C.CHEESE_API_URL + '?tagadd=' + encodeURIComponent(b.dataset.t) + '&tstore=' + encodeURIComponent(key(store)) + '&client=' + encodeURIComponent(client()));
        if (d && d.sent) { b.classList.add('sent'); sent.push(b.dataset.t); localStorage.setItem(sentKey, JSON.stringify(sent)); el.querySelector('.tag-msg').textContent = '👍 Thanks! We’ll check it and add it.'; }
        else b.disabled = false;
      } catch (e) { b.disabled = false; }
    }));
  }
  window.StoreTags = { render };
})();
