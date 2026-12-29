/* Store page: one page for every NYC bodega, built on the fly from ?n=name&a=address(&ll=lat,lng).
   Shows the live NY State grade, Cheese-o-Meter, directions, and (for verified owners) their news, menu and inventory. */
(function () {
  'use strict';
  const N = NYCB, esc = N.esc, C = SITE_CONFIG;
  N.renderChrome('bodega');
  const out = document.getElementById('sp');
  const q = new URLSearchParams(location.search);
  const name = (q.get('n') || '').trim().slice(0, 100), address = (q.get('a') || '').trim().slice(0, 160);
  const ll = (q.get('ll') || '').split(',').map(Number);
  const coords = ll.length === 2 && ll.every(isFinite) && ll[0] ? ll : null;
  if (!name) { N.msg(out, 'No bodega picked. Find one from the Home page, then tap 🏪 Store page.'); return; }
  document.title = name + ' · NYC Bodega';
  const store = { name, address };
  const zip = (address.match(/\b(1[01]\d{3})\b/) || [])[1] || '';

  out.innerHTML = `<section class="tpl-hero sp-hero">
      <h1>${esc(name)} <span id="spBadge"></span></h1>
      <p class="sp-addr">${esc(address)}</p>
      <div id="spContact"></div>
      ${CheeseMeter.placeLinks(name, address, coords)}
    </section>
    <div id="spOwner"></div>
    <div class="grid two" style="margin-top:14px">
      <section class="card"><h2>✅ Inspection grade</h2><div id="spGrade"><p class="small muted">Checking NY State records…</p></div>
        <p class="source">NY State Dept. of Agriculture &amp; Markets, loaded live from data.ny.gov.</p></section>
      <section class="card"><h2>🧀 Cheese-o-Meter</h2><div class="cheese-meter" id="spCheese"></div></section>
    </div>
    <div id="spClaim" style="margin-top:14px"></div>`;
  // drop the self-link on its own page
  out.querySelectorAll('.pill-row a[href^="bodega.html"]').forEach(a => a.remove());

  /* grade: same name (+ZIP) and the same street address */
  let grade = null;
  (async () => {
    const g = document.getElementById('spGrade');
    try {
      const area = { name: name.split(/\s+/).slice(0, 3).join(' ') }; if (zip) area.zip = zip;
      const ests = N.groupInspections(await N.fetchInspections(area, 500));
      const street = N.normStreet(address.split(',')[0]);
      grade = ests.find(e => N.normStreet(e.street) === street) || (ests.length === 1 ? ests[0] : null);
      g.innerHTML = grade ? `${N.gradeBadge(grade)}<details class="small"><summary>What the inspector found</summary>${N.deficiencyList(grade)}</details>` : '<p class="small muted">No NY State inspection on file for this address in the last 24 months.</p>';
    } catch (e) { g.innerHTML = '<p class="small muted">The NY State data service is not answering right now.</p>'; }
    try { CheeseMeter.render(document.getElementById('spCheese'), { name, address, coords, grade }); } catch (e) { }
  })();

  /* owner content */
  (async () => {
    let d = null;
    try { d = await Claims.jsonp(C.CHEESE_API_URL + '?page=1&pk=' + encodeURIComponent(Claims.key(store))); } catch (e) { }
    const own = document.getElementById('spOwner'), claim = document.getElementById('spClaim');
    const live = d && d.ok && (d.live || (d.live === undefined && d.verified));
    const mgr = `account.html?n=${encodeURIComponent(name)}&a=${encodeURIComponent(address)}`;
    if (!live) {
      claim.innerHTML = `<section class="card sp-claim"><h2>🏷️ Is this your bodega?</h2>
        <p class="small">This page was made automatically from NY State license and inspection records. Owners run it for free: post news, your menu, what's in stock, your hours and today's deal.</p>
        <p><a class="btn" href="${mgr}">🔑 I own this bodega</a> <a class="btn" href="qr.html?n=${encodeURIComponent(name)}&a=${encodeURIComponent(address)}" target="_blank" rel="noopener">🖨️ QR sign</a></p>${window.Embed ? Embed.html(name, address, coords) : ''}
        <details class="small"><summary>Want the ✔ Verified badge and a gold pin on the map? $5 a month</summary><div id="spClaimUI"></div></details></section>`;
      Claims.claimUI(document.getElementById('spClaimUI'), store);
      if (window.Embed) Embed.wire(claim);
      return;
    }
    if (!d.verified) {
      claim.innerHTML = `<section class="card sp-claim"><p class="small" style="margin:0">Run by the owner, not verified yet. Owner? <a href="account.html">Sign in</a> to edit.</p>
        <details class="small"><summary>Get the ✔ Verified badge and a gold pin: $5 a month</summary><div id="spClaimUI"></div></details></section>`;
      Claims.claimUI(document.getElementById('spClaimUI'), store);
    }
    const c = d.content || {};
    document.getElementById('spBadge').innerHTML = d.verified ? '<span class="badge verified">✔ Verified owner</span>' : '<span class="badge">🏪 Owner page</span>';
    document.getElementById('spContact').innerHTML = c.phone ? `<p><a class="btn" href="tel:${esc(c.phone.replace(/[^\d+]/g, ''))}">📞 ${esc(c.phone)}</a></p>` : '';
    let html = '';
    if (c.deal) html += `<section class="deals"><h2 style="color:#fff">📣 Today's deal</h2><p style="margin:0">${esc(c.deal)}</p></section>`;
    if (c.hours || c.about) html += `<section class="card" style="margin-top:14px">${c.hours ? `<p><b>🕑 Hours:</b> ${esc(c.hours)}</p>` : ''}${c.about ? `<p style="white-space:pre-line">${esc(c.about)}</p>` : ''}</section>`;
    if (c.news && c.news.length) html += `<section class="card" style="margin-top:14px"><h2>📰 News from the store</h2>${c.news.map(x => `<article class="sp-news"><div class="small muted">${esc(x.date)}</div><h3>${esc(x.title)}</h3><p style="white-space:pre-line">${esc(x.text)}</p></article>`).join('')}</section>`;
    if (c.menu && c.menu.length) {
      const cats = {}; c.menu.forEach(m => { (cats[m.cat || 'Menu'] = cats[m.cat || 'Menu'] || []).push(m); });
      html += `<section class="card" style="margin-top:14px"><h2>🥪 Menu</h2>${Object.keys(cats).map(k => `<h3>${esc(k)}</h3><table class="sp-table">${cats[k].map(m => `<tr><td>${esc(m.name)}</td><td class="r">${esc(m.price)}</td></tr>`).join('')}</table>`).join('')}</section>`;
    }
    if (c.inventory && c.inventory.length) {
      const lab = { in: '<span class="badge open">In stock</span>', low: '<span class="badge sp-low">Low</span>', out: '<span class="badge closed">Out</span>' };
      html += `<section class="card" style="margin-top:14px"><h2>🛒 In stock</h2><input id="invQ" class="sp-search" placeholder="Search the shelves" aria-label="Search inventory">
        <table class="sp-table" id="invT">${c.inventory.map(m => `<tr data-n="${esc(m.name.toLowerCase())}"><td>${esc(m.name)}</td><td class="r">${esc(m.price)}</td><td class="r">${lab[m.stock] || lab.in}</td></tr>`).join('')}</table></section>`;
    }
    if (!html) html = '<p class="notice small">The owner hasn\'t posted anything yet.</p>';
    if (d.updated) html += `<p class="small muted">Updated by the owner ${esc(d.updated)}.</p>`;
    if (window.Embed) html += `<section class="card" style="margin-top:14px">${Embed.html(name, address, coords)}</section>`;
    own.innerHTML = html;
    if (window.Embed) Embed.wire(own);
    const iq = document.getElementById('invQ');
    if (iq) iq.addEventListener('input', () => { const v = iq.value.trim().toLowerCase(); document.querySelectorAll('#invT tr').forEach(tr => { tr.hidden = v && !tr.dataset.n.includes(v); }); });
  })();
})();
