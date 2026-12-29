/* Owner account: sign in with an emailed 6-digit code, then edit the store page (phone, hours, deal, about, news, menu, inventory). */
(function () {
  'use strict';
  const N = NYCB, esc = N.esc, $ = id => document.getElementById(id);
  N.renderChrome('account');
  const LS = 'nycb.owner';
  const ERR = { email: 'That email doesn\'t look right.', taken: 'Another owner already manages that bodega. If that\'s wrong, use the Report link at the bottom of its page.', many: 'One account can manage up to 5 bodegas.', store: 'That store is missing its name or address.', wait: 'A code was just sent. Wait a minute before asking for another.', code: 'That code is wrong or expired. Ask for a new one.', signin: 'Please sign in again.', notyours: 'That store isn\'t on your account.', big: 'That\'s too much to save at once. Trim the inventory list a little.' };
  const msg = (t, bad) => { $('siMsg').innerHTML = t ? `<p class="notice${bad ? ' error' : ''}">${esc(t)}</p>` : ''; };
  let sess = null; try { sess = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { }
  let email = '';
  const qs = new URLSearchParams(location.search); let want = qs.get('n') ? { store: qs.get('n').slice(0, 100), address: (qs.get('a') || '').slice(0, 140) } : null;
  const keyOf = (n, a) => String((n || '') + ' ' + (a || '')).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 120);
  if (want) { const w = document.getElementById('wantNote'); if (w) w.innerHTML = `Signing in to manage <b>${esc(want.store)}</b>.`; }

  $('emailForm').addEventListener('submit', async ev => {
    ev.preventDefault(); email = $('em').value.trim(); msg('Sending…');
    try { const d = await Claims.api({ op: 'code', email }); if (!d.ok) return msg(ERR[d.err] || 'Something went wrong.', true);
      msg('Check your email for a 6-digit code (look in spam too).'); $('codeForm').hidden = false; $('code').focus();
    } catch (e) { msg('The site could not reach the server. Try again in a minute.', true); }
  });
  $('codeForm').addEventListener('submit', async ev => {
    ev.preventDefault(); msg('Checking…');
    try { const d = await Claims.api({ op: 'verify', email, code: $('code').value });
      if (!d.ok) return msg(ERR[d.err] || 'Something went wrong.', true);
      sess = { token: d.token, email: d.email }; localStorage.setItem(LS, JSON.stringify(sess)); msg(''); dash(d.stores);
    } catch (e) { msg('The site could not reach the server. Try again in a minute.', true); }
  });

  async function dash(stores) {
    if (!stores) { try { const d = await Claims.api({ op: 'me', token: sess.token }); if (!d.ok) { localStorage.removeItem(LS); return; } stores = d.stores; } catch (e) { return; } }
    $('signin').hidden = true; const box = $('dash'); box.hidden = false;
    if (want && !stores.some(s => s.key === keyOf(want.store, want.address))) {
      box.innerHTML = `<section class="card"><h2>🏪 ${esc(want.store)}</h2><p class="small muted">${esc(want.address)}</p><p class="small">Is this your bodega? Add it to your account to post your menu, what's in stock, hours, news and today's deal. Free.</p><button class="btn" id="addSt">Yes, I own this bodega</button> <a href="account.html" class="small">Not now</a><div id="addMsg" class="small" aria-live="polite"></div></section>`;
      $('addSt').addEventListener('click', async () => { $('addMsg').textContent = 'Adding…';
        try { const d = await Claims.api({ op: 'add', token: sess.token, store: want.store, address: want.address });
          if (!d.ok) { $('addMsg').textContent = ERR[d.err] || 'Could not add it.'; if (d.err === 'signin') { localStorage.removeItem(LS); setTimeout(() => location.reload(), 1500); } return; }
          history.replaceState(null, '', 'account.html'); want = null; dash(d.stores);
        } catch (e) { $('addMsg').textContent = 'The site could not reach the server. Try again.'; } });
      return;
    }
    if (!stores.length) { box.innerHTML = `<section class="card"><p class="small" style="margin:0">Signed in as <b>${esc(sess.email)}</b> · <a href="#" id="so">Sign out</a></p><h2>Add your bodega</h2><p class="small">Find your store (search by name on the <a href="owners.html#mygrade">For owners</a> page, or from Open Late or Near Me on Home), open its 🏪 Store page and tap <b>I own this bodega</b>.</p></section>`; $('so').addEventListener('click', async e => { e.preventDefault(); try { await Claims.api({ op: 'signout', token: sess.token }); } catch (x) { } localStorage.removeItem(LS); location.reload(); }); return; }
    box.innerHTML = `<section class="card"><p class="small" style="margin:0">Signed in as <b>${esc(sess.email)}</b> · <a href="#" id="so">Sign out</a></p>
      ${stores.length > 1 ? `<label class="small">Store <select id="pick">${stores.map((s, i) => `<option value="${i}">${esc(s.store)}, ${esc(s.address)}${s.verified ? ' ✔' : ''}</option>`).join('')}</select></label>` : ''}</section><div id="ed"></div>`;
    $('so').addEventListener('click', async e => { e.preventDefault(); try { await Claims.api({ op: 'signout', token: sess.token }); } catch (x) { } localStorage.removeItem(LS); location.reload(); });
    const pick = $('pick'); if (pick) pick.addEventListener('change', () => edit(stores[+pick.value]));
    edit(stores[0]);
  }

  const rowsHtml = (list, kind) => list.map(x => rowHtml(kind, x)).join('');
  function rowHtml(kind, x) {
    x = x || {};
    if (kind === 'menu') return `<div class="ed-row"><input data-f="cat" maxlength="40" placeholder="Section, like Sandwiches" value="${esc(x.cat || '')}"><input data-f="name" maxlength="80" placeholder="Item" value="${esc(x.name || '')}"><input data-f="price" maxlength="12" placeholder="$" value="${esc(x.price || '')}" class="ed-price"><button type="button" class="ed-del" aria-label="Remove">✕</button></div>`;
    if (kind === 'inventory') return `<div class="ed-row"><input data-f="name" maxlength="80" placeholder="Item, like Oat milk 64oz" value="${esc(x.name || '')}"><input data-f="price" maxlength="12" placeholder="$" value="${esc(x.price || '')}" class="ed-price"><select data-f="stock">${['in', 'low', 'out'].map(v => `<option value="${v}"${x.stock === v ? ' selected' : ''}>${{ in: 'In stock', low: 'Low', out: 'Out' }[v]}</option>`).join('')}</select><button type="button" class="ed-del" aria-label="Remove">✕</button></div>`;
    return `<div class="ed-row ed-news"><input data-f="title" maxlength="90" placeholder="Headline, like New coffee machine!" value="${esc(x.title || '')}"><textarea data-f="text" maxlength="800" rows="3" placeholder="What's new?">${esc(x.text || '')}</textarea><input type="hidden" data-f="date" value="${esc(x.date || '')}"><button type="button" class="ed-del" aria-label="Remove">✕</button></div>`;
  }
  async function edit(st) {
    const ed = $('ed'); ed.innerHTML = '<p class="notice">Loading your page…</p>';
    let c = {};
    try { const d = await Claims.api({ op: 'load', token: sess.token, key: st.key }); if (!d.ok) { ed.innerHTML = `<p class="notice error">${esc(ERR[d.err] || 'Could not load.')}</p>`; return; } c = d.content || {}; } catch (e) { ed.innerHTML = '<p class="notice error">The site could not reach the server.</p>'; return; }
    const url = Claims.pageUrl(st.store, st.address);
    ed.innerHTML = `<form id="edF" class="owner-editor">
      <section class="card"><h2>🏪 ${esc(st.store)}</h2><p class="small muted">${esc(st.address)} · <a href="${url}" target="_blank" rel="noopener">View your page</a>${st.verified ? ' · <span class="badge verified">✔ Verified</span>' : ' · <a href="' + url + '#spClaim" target="_blank" rel="noopener">Get ✔ Verified ($5/mo)</a>'}</p>
        <label>Store phone<input data-k="phone" maxlength="30" value="${esc(c.phone || '')}" placeholder="(212) 555-0123"></label>
        <label>Hours<input data-k="hours" maxlength="200" value="${esc(c.hours || '')}" placeholder="Open 24/7, or 6am to 1am"></label>
        <label>Today's deal<input data-k="deal" maxlength="160" value="${esc(c.deal || '')}" placeholder="2 coffees for $3"></label>
        <label>About the store<textarea data-k="about" maxlength="600" rows="3" placeholder="Family-run since 1998. Best chopped cheese on the block.">${esc(c.about || '')}</textarea></label></section>
      <section class="card"><h2>📰 News</h2><p class="small muted">Newest first. Up to 20 posts.</p><div data-list="news">${rowsHtml(c.news || [], 'news')}</div><button type="button" class="btn ghost" data-add="news">+ Add a post</button></section>
      <section class="card"><h2>🥪 Menu</h2><div data-list="menu">${rowsHtml(c.menu || [], 'menu')}</div><button type="button" class="btn ghost" data-add="menu">+ Add an item</button></section>
      <section class="card"><h2>🛒 Inventory</h2><p class="small muted">What's on the shelves. Mark items Low or Out so customers know before they walk over.</p><div data-list="inventory">${rowsHtml(c.inventory || [], 'inventory')}</div><button type="button" class="btn ghost" data-add="inventory">+ Add an item</button></section>
      <div class="ed-save"><button class="btn" type="submit">💾 Save my page</button><span id="edMsg" class="small" aria-live="polite"></span></div></form>`;
    const f = $('edF');
    f.addEventListener('click', e => {
      const add = e.target.closest('[data-add]'); if (add) { const k = add.dataset.add, l = f.querySelector(`[data-list="${k}"]`); l.insertAdjacentHTML(k === 'news' ? 'afterbegin' : 'beforeend', rowHtml(k)); (k === 'news' ? l.firstElementChild : l.lastElementChild).querySelector('input').focus(); }
      const del = e.target.closest('.ed-del'); if (del) del.parentNode.remove();
    });
    f.addEventListener('submit', async ev => {
      ev.preventDefault(); const m = $('edMsg'); m.textContent = 'Saving…';
      const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
      const content = {}; f.querySelectorAll('[data-k]').forEach(i => { content[i.dataset.k] = i.value.trim(); });
      ['news', 'menu', 'inventory'].forEach(k => {
        content[k] = [...f.querySelectorAll(`[data-list="${k}"] .ed-row`)].map(r => { const o = {}; r.querySelectorAll('[data-f]').forEach(i => { o[i.dataset.f] = i.value.trim(); }); if (k === 'news' && !o.date) o.date = today; return o; });
      });
      try { const d = await Claims.api({ op: 'save', token: sess.token, key: st.key, content }); m.textContent = d.ok ? '✔ Saved. Your page is updated.' : (ERR[d.err] || 'Could not save.'); if (d.err === 'signin') { localStorage.removeItem(LS); setTimeout(() => location.reload(), 1500); } }
      catch (e) { m.textContent = 'The site could not reach the server. Try again.'; }
    });
  }
  if (sess && sess.token) dash();
})();
