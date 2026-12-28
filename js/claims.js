/* Owner claims: Verified owner badge, owner hours + deal (approved claims from the Claims tab), and the claim + PayPal flow. */
(function () {
  'use strict';
  const C = SITE_CONFIG, esc = NYCB.esc;
  const key = s => String((s.name || '') + ' ' + (s.address || '')).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 120);
  let n = 0;
  function jsonp(url) {
    return new Promise((res, rej) => {
      const cb = 'nycbC' + (++n) + Date.now(), s = document.createElement('script');
      const t = setTimeout(() => { cleanup(); rej(new Error('timeout')); }, 12000);
      function cleanup() { clearTimeout(t); delete window[cb]; s.remove(); }
      window[cb] = d => { cleanup(); res(d); };
      s.onerror = () => { cleanup(); rej(new Error('net')); };
      s.src = url + (url.includes('?') ? '&' : '?') + 'callback=' + cb; document.head.appendChild(s);
    });
  }
  const cache = {};
  async function load(stores) {
    if (!C.CHEESE_API_URL) return {};
    const ks = [...new Set(stores.map(key))].filter(k => k && !(k in cache));
    if (ks.length) {
      try { const d = await jsonp(C.CHEESE_API_URL + '?claims=1&cids=' + encodeURIComponent(ks.join('~'))); ks.forEach(k => { cache[k] = (d && d.data && d.data[k]) || null; }); }
      catch (e) { ks.forEach(k => { cache[k] = null; }); }
    }
    const out = {}; stores.forEach(s => { out[key(s)] = cache[key(s)] || null; }); return out;
  }
  function get(store) { return cache[key(store)] || null; }
  function badgeHtml(c) {
    if (!c) return '';
    return `<div class="verified-box"><span class="badge verified">✔ Verified owner</span>${c.hours ? `<div class="small"><b>Hours:</b> ${esc(c.hours)}</div>` : ''}${c.deal ? `<div class="small"><b>Today's deal:</b> ${esc(c.deal)}</div>` : ''}</div>`;
  }
  /* Fill every [data-claim-slot] inside root; items[i] is the store for slot i. */
  async function decorate(root, items) {
    await load(items);
    root.querySelectorAll('[data-claim-slot]').forEach(sl => { const st = items[+sl.dataset.claimSlot]; if (st) sl.innerHTML = badgeHtml(get(st)); });
  }
  function clientId() { try { let c = localStorage.getItem('nycb.client'); if (!c) { c = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem('nycb.client', c); } return c; } catch (e) { return 'anon' + Math.random().toString(36).slice(2, 10); } }
  function paypalForm(id, store, pp) {
    const f = document.createElement('form');
    f.method = 'post'; f.action = 'https://www.paypal.com/cgi-bin/webscr'; f.target = '_top';
    const v = { cmd: '_xclick-subscriptions', business: pp || C.PAYPAL_EMAIL, item_name: 'NYC Bodega Verified owner: ' + store.name, item_number: id, custom: id,
      a3: Number(C.CLAIM_PRICE || 5).toFixed(2), p3: '1', t3: 'M', src: '1', currency_code: 'USD', no_shipping: '1', no_note: '1',
      notify_url: C.CHEESE_API_URL, return: 'https://www.nycbodega.com/owners.html?claimed=1', cancel_return: 'https://www.nycbodega.com/owners.html' };
    for (const k in v) { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v[k]; f.appendChild(i); }
    const b = document.createElement('button'); b.className = 'btn'; b.type = 'submit'; b.textContent = `Pay $${Number(C.CLAIM_PRICE || 5)} a month with PayPal`; f.appendChild(b);
    return f;
  }
  /* Claim button + form for one store, rendered into el. */
  function claimUI(el, store) {
    const price = Number(C.CLAIM_PRICE || 5);
    el.innerHTML = `<button type="button" class="btn claim-btn">🏷️ Claim this bodega, $${price} a month</button>`;
    el.querySelector('.claim-btn').addEventListener('click', () => {
      el.innerHTML = `<form class="claim-form">
        <p class="small"><b>Verified owner, $${price} a month:</b> a ✔ Verified badge and a gold map pin, plus an owner sign-in to post your news, menu, inventory, hours and today's deal on your store's own page. Cancel anytime in PayPal.</p>
        <input name="owner" required maxlength="60" placeholder="Your name" aria-label="Your name">
        <input name="contact" type="email" required maxlength="100" placeholder="Your email (you'll sign in with it)" aria-label="Your email">
        <input name="phone" maxlength="30" placeholder="Store phone (optional)" aria-label="Store phone">
        <input name="hours" maxlength="200" placeholder="Hours, like Open 24/7 or 6am to 1am" aria-label="Hours">
        <input name="deal" maxlength="160" placeholder="Today's deal (optional), like 2 coffees for $3" aria-label="Deal">
        <label class="small"><input type="checkbox" name="ok" required> I own or manage this store.</label>
        <button class="btn" type="submit">Next: pay with PayPal</button><div class="claim-msg small"></div></form>`;
      const f = el.querySelector('form');
      f.addEventListener('submit', async ev => {
        ev.preventDefault();
        const fd = new FormData(f), msg = f.querySelector('.claim-msg');
        msg.textContent = 'Saving…';
        const q = new URLSearchParams({ claim: '1', ckey: key(store), store: store.name, addr: store.address, owner: fd.get('owner'), contact: fd.get('contact') + (fd.get('phone') ? ' · ' + fd.get('phone') : ''), hours: fd.get('hours') || '', deal: fd.get('deal') || '', client: clientId() });
        try {
          const d = await jsonp(C.CHEESE_API_URL + '?' + q.toString());
          if (!d || !d.ok) { msg.textContent = 'Please fill in your name and your email.'; return; }
          el.innerHTML = '<p class="small">Saved. Last step: start the monthly PayPal payment. Your badge goes live once we confirm it.</p>';
          el.appendChild(paypalForm(d.id, store, d.pp));
        } catch (e) { msg.textContent = 'The site could not save that. Try again in a minute.'; }
      });
    });
  }
  /* Owner account API (POST JSON to the Apps Script; readable response, no preflight with text/plain). */
  async function api(body) {
    const r = await fetch(C.CHEESE_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ owner: 1 }, body)) });
    return r.json();
  }
  /* Every bodega has its own page, built on the fly from its name + address. */
  function pageUrl(name, address, coords) {
    const q = new URLSearchParams({ n: name || '', a: address || '' });
    if (coords && coords.length === 2) q.set('ll', (+coords[0]).toFixed(5) + ',' + (+coords[1]).toFixed(5));
    return 'bodega.html?' + q.toString();
  }
  window.Claims = { load, get, badgeHtml, decorate, claimUI, key, jsonp, api, pageUrl };
})();
