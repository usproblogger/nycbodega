(function () {
  'use strict';
  NYCB.renderChrome('cheese');
  const $ = id => document.getElementById(id);
  const v = [0, 0, 0];
  /* Combination changes every 4 days (New York date). Dec 25-28, 2026 = 950. */
  function fnv(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; }
  function code() {
    const d = Date.parse(NYCB.nyNow().dateStr + 'T00:00:00Z'), p = Math.floor((d - Date.UTC(2026, 11, 25)) / (4 * 864e5));
    return p <= 0 ? 950 : fnv('nycb-safe:' + p) % 1000;
  }
  function show() { v.forEach((n, i) => { $('d' + i).textContent = n; }); $('safeMsg').textContent = ''; }
  document.querySelectorAll('.dup,.ddn').forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.i; v[i] = (v[i] + (b.classList.contains('dup') ? 1 : 9)) % 10; show();
  }));
  $('safeTry').addEventListener('click', () => {
    if ((v[0] * 100 + v[1] * 10 + v[2]) === code()) open();
    else { const s = $('safe'); s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake'); $('safeMsg').textContent = 'Nope. The guy at the grill shakes his head.'; }
  });
  function open() { $('safeDoor').classList.add('opening'); setTimeout(() => { $('safeDoor').hidden = true; $('recipe').hidden = false; }, 450); }
  $('safeClose').addEventListener('click', () => { $('recipe').hidden = true; $('safeDoor').hidden = false; $('safeDoor').classList.remove('opening'); v.fill(0); show(); });
})();
