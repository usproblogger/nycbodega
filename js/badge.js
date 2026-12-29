/* Embeddable badge (badge.html?n=name&a=address&ll=lat,lng), shown in an iframe on a bodega's own website.
   Good rating (Cheese-o-Meter 3.0+ and grade A or B) = shows the score and grade.
   Weak or unknown rating = shows only a friendly "Find us on NYC Bodega" link, never a bad score. */
(function () {
  'use strict';
  const N = NYCB, esc = N.esc;
  const q = new URLSearchParams(location.search);
  const name = (q.get('n') || '').trim().slice(0, 100), address = (q.get('a') || '').trim().slice(0, 160);
  const ll = (q.get('ll') || '').split(',').map(Number);
  const coords = ll.length === 2 && ll.every(isFinite) && ll[0] ? ll : null;
  const a = document.getElementById('bb');
  const CM = !!q.get('cm');   // Cheese-o-Meter only: cheese scale icon, score, no grade
  if (CM) { a.querySelector('img.q').src = 'images/cheese/scale.png?v=1'; a.querySelector('.n').textContent = 'Cheese-o-Meter'; a.querySelector('.m').textContent = 'on NYC Bodega'; }
  const scoreHtml = (nm, sc, gr) => CM
    ? `<span class="n">${esc(nm)}</span><span class="s">${sc}<small>/5</small> 🧀</span><span class="m">Cheese-o-Meter · NYC Bodega</span>`
    : `<span class="n">${esc(nm)}</span><span class="s">${sc}<small>/5</small> <span class="g">Grade ${esc(gr)}</span></span><span class="m">🧀 Cheese-o-Meter · NYC Bodega</span>`;
  if (q.get('demo')) {   // sample for the owners' preview: what a good store's badge looks like
    a.href = 'https://nycbodega.com/owners.html#mygrade';
    a.querySelector('.t').innerHTML = scoreHtml('Your Bodega', '4.5', 'A');
    return;
  }
  if (!name) return;
  const page = 'https://nycbodega.com/' + Claims.pageUrl(name, address, coords);
  a.href = page;
  a.title = name + ' on NYC Bodega';
  a.querySelector('.n').textContent = name;
  a.querySelector('.m').textContent = 'See our page on NYC Bodega';
  (async () => {
    try {
      const zip = (address.match(/\b(1[01]\d{3})\b/) || [])[1] || '';
      const area = { name: name.split(/\s+/).slice(0, 3).join(' ') }; if (zip) area.zip = zip;
      const ests = N.groupInspections(await N.fetchInspections(area, 500));
      const street = N.normStreet(address.split(',')[0]);
      const grade = ests.find(e => N.normStreet(e.street) === street) || (ests.length === 1 ? ests[0] : null);
      const gr = grade && grade.latest && grade.latest.grade;
      if (gr !== 'A' && gr !== 'B') return;           // no grade or a failing one: keep the plain link
      const store = { name, address, coords, grade };
      await Promise.all([CheeseMeter.googleFor(store), CheeseMeter.votesFor(store), CheeseMeter.complaintsFor(store)]);
      const sc = CheeseMeter.score(store);
      if (!(sc.total >= 3)) return;                    // weak score: keep the plain link
      a.querySelector('.t').innerHTML = scoreHtml(name, sc.total.toFixed(1), gr);
    } catch (e) { /* keep the plain link */ }
  })();
})();
