(function () {
  'use strict';
  NYCB.renderChrome('cheese');
  const $ = id => document.getElementById(id);
  const v = [0, 0, 0];
  const K = 0x3A7; // combination check, lightly hidden
  function show() { v.forEach((n, i) => { $('d' + i).textContent = n; }); $('safeMsg').textContent = ''; }
  document.querySelectorAll('.dup,.ddn').forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.i; v[i] = (v[i] + (b.classList.contains('dup') ? 1 : 9)) % 10; show();
  }));
  $('safeTry').addEventListener('click', () => {
    if ((v[0] * 100 + v[1] * 10 + v[2]) === (K ^ 0x11)) open();
    else { const s = $('safe'); s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake'); $('safeMsg').textContent = 'Nope. The guy at the grill shakes his head.'; }
  });
  function open() { $('safeDoor').classList.add('opening'); setTimeout(() => { $('safeDoor').hidden = true; $('recipe').hidden = false; }, 450); }
  $('safeClose').addEventListener('click', () => { $('recipe').hidden = true; $('safeDoor').hidden = false; $('safeDoor').classList.remove('opening'); v.fill(0); show(); });
})();
