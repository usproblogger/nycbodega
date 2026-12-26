/* Home: brand voice lines, My Bodega (saved on this device), late-night banner. */
(function () {
  'use strict';
  const N = NYCB, esc = N.esc, $ = id => document.getElementById(id);
  N.addStrings({ en: { 'home.say1': 'Yo, who’s got the best chop cheese around here?', 'home.say2': 'Seen the cat? The cat has definitely seen you.', 'home.say3': 'Let fate pick. New York never misses.',
    'my.save': '🤍 Make it My Bodega', 'my.saved': '❤️ My Bodega', 'my.clear': 'Forget it' },
    es: { 'my.save': '🤍 Hacerla Mi Bodega', 'my.saved': '❤️ Mi Bodega', 'my.clear': 'Olvidarla' } });
  const KEY = 'nycb.mybodega';
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  const same = (a, b) => a && b && a.name === b.name && a.address === b.address;
  function drawMine() {
    const m = get(), card = $('myCard');
    if (!m) { card.hidden = true; return; }
    card.hidden = false;
    $('myBody').innerHTML = `<h3>${esc(m.name)}</h3><p class="muted">${esc(m.address)}</p>${CheeseMeter.placeLinks(m.name, m.address, m.coords || null)}
      <p><button type="button" class="secondary small" id="myClear">${esc(N.t('my.clear'))}</button></p>`;
    $('myClear').addEventListener('click', () => { localStorage.removeItem(KEY); drawMine(); syncHearts(); });
  }
  function heart(store) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'heart-btn secondary';
    b._store = store;
    b.addEventListener('click', () => {
      if (same(get(), store)) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(store));
      drawMine(); syncHearts();
    });
    return b;
  }
  function syncHearts() { const m = get(); document.querySelectorAll('.heart-btn').forEach(b => { b.textContent = N.t(same(m, b._store) ? 'my.saved' : 'my.save'); b.classList.toggle('on', same(m, b._store)); }); }
  window.MyBodega = { heart, syncHearts };

  // Random bodega card: add a heart after each pick.
  const fName = $('fName');
  new MutationObserver(() => {
    const name = fName.textContent.trim(); if (!name) return;
    const old = $('fHeart'); if (old) old.remove();
    const b = heart({ name, address: $('fAddr').textContent.trim() }); b.id = 'fHeart';
    $('fAddr').after(b); syncHearts();
  }).observe(fName, { childList: true, characterData: true, subtree: true });

  // Lights speak.
  const say = $('say');
  [['lampBest', 'home.say1'], ['lampCat', 'home.say2'], ['lampSpin', 'home.say3']].forEach(([id, k]) => $(id).addEventListener('click', () => { say.textContent = N.t(k); }));

  // Late-night mode: 11 PM to 5 AM New York time.
  const mins = N.nyNow().minutes;
  if (mins >= 23 * 60 || mins < 5 * 60) $('lateBanner').hidden = false;

  drawMine();
})();
