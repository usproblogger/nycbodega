/* For owners: look up your own bodega by name (plus optional ZIP): latest NY State grade + Cheese-o-Meter. */
(function () {
  'use strict';
  const N = NYCB, esc = N.esc, $ = id => document.getElementById(id);
  const form = $('ogForm'); if (!form) return;
  const out = $('ogOut');
  async function run(name, zip) {
    out.innerHTML = `<p class="notice">Looking up “${esc(name)}”${zip ? ' in ZIP ' + esc(zip) : ''}…</p>`;
    try {
      const area = { name }; if (zip) area.zip = zip;
      const ests = N.groupInspections(await N.fetchInspections(area, 2000));
      if (!ests.length) { N.msg(out, `No NY State inspections in the last 24 months match “${name}”${zip ? ' in ZIP ' + zip : ''}. Try the name on your license or awning, or a shorter part of it.`); return; }
      ests.sort((a, b) => b.latest.date.localeCompare(a.latest.date));
      const top = ests.slice(0, 8);
      out.innerHTML = (ests.length > 8 ? `<p class="notice small">${ests.length} stores match. Showing 8. Add your ZIP to narrow it down.</p>` : '') +
        '<ol class="best-list og-list">' + top.map((e, i) => {
          const nm = N.titleCase(e.trade || e.owner), addr = `${N.titleCase(e.street)}, ${N.titleCase(e.city)}, NY ${e.zip}`;
          return `<li><div class="name">${esc(nm)}</div><div class="small muted">${esc(addr)}</div>
            <div>${N.gradeBadge(e)}</div>
            <details class="small"><summary>What the inspector found</summary>${N.deficiencyList(e)}<p class="muted">Operator: ${esc(N.titleCase(e.owner))}</p></details>
            <div data-claim-slot="${i}"></div><div class="cheese-meter og-cheese" data-i="${i}"></div>${CheeseMeter.placeLinks(nm, addr, e.coords)}<div class="og-claim" data-i="${i}"></div><p><a class="btn" href="qr.html?n=${encodeURIComponent(nm)}&a=${encodeURIComponent(addr)}" target="_blank" rel="noopener">🖨️ QR sign for your register</a></p>${window.Embed ? Embed.html(nm, addr, e.coords) : ''}</li>`;
        }).join('') + '</ol>';
      if (window.Embed) Embed.wire(out);
      out.querySelectorAll('.og-cheese').forEach(el => {
        const e = top[+el.dataset.i];
        CheeseMeter.render(el, { name: N.titleCase(e.trade || e.owner), address: `${N.titleCase(e.street)}, ${N.titleCase(e.city)}, NY ${e.zip}`, coords: e.coords, grade: e });
      });
      if (window.Claims) {
        const items = top.map(e => ({ name: N.titleCase(e.trade || e.owner), address: `${N.titleCase(e.street)}, ${N.titleCase(e.city)}, NY ${e.zip}` }));
        Claims.decorate(out, items).then(() => out.querySelectorAll('.og-claim').forEach(el => { const st = items[+el.dataset.i]; if (Claims.get(st)) el.innerHTML = '<p class="small muted">This store is verified. The owner updates it from <a href="account.html">Owner sign-in</a>.</p>'; else Claims.claimUI(el, st); }));
      }
    } catch (err) { N.msg(out, 'The NY State data service is not answering. Try again in a minute.', 'error'); }
  }
  if (/[?&]claimed=1/.test(location.search)) out.innerHTML = '<p class="notice">✔ Thanks! Your PayPal payment went through. Your Verified owner badge goes live within a day, once we confirm it.</p>';
  form.addEventListener('submit', ev => {
    ev.preventDefault();
    const name = $('ogName').value.trim(), zip = ($('ogZip').value.match(/\d{5}/) || [''])[0];
    if (name.length < 2) { $('ogName').focus(); return; }
    run(name, zip);
  });
})();
