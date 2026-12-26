(function () {
  'use strict';
  NYCB.renderChrome('cheese');
  const $ = id => document.getElementById(id);
  const v = [0, 0, 0];
  /* Combination comes from the Knicks' last game: opponent's last digit, then the Knicks' last two digits
     (Dec 25, 2026: Knicks 91, Spurs 93 -> 391). Falls back to a 4-day rotation if the score feed is down. */
  function fnv(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; }
  function fallback() {
    const d = Date.parse(NYCB.nyNow().dateStr + 'T00:00:00Z'), p = Math.floor((d - Date.UTC(2026, 11, 25)) / (4 * 864e5));
    return p <= 0 ? 391 : fnv('nycb-safe:' + p) % 1000;
  }
  let combo = null;
  const pts = t => Number(t && t.score && typeof t.score === 'object' ? t.score.value || t.score.displayValue : t && t.score);
  (async () => {
    try { const c = sessionStorage.getItem('nycb.kx'); if (c) { combo = +c; return; } } catch (e) { /* ignore */ }
    try {
      const r = await fetch('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/nyk/schedule');
      const d = await r.json();
      const done = (d.events || []).filter(e => e.competitions && e.competitions[0].status && e.competitions[0].status.type.completed);
      const last = done[done.length - 1].competitions[0].competitors;
      const ny = last.find(t => t.team && t.team.abbreviation === 'NY'), op = last.find(t => t !== ny);
      const k = pts(ny), o = pts(op);
      if (isFinite(k) && isFinite(o)) { combo = (o % 10) * 100 + (k % 100); try { sessionStorage.setItem('nycb.kx', String(combo)); } catch (e) { /* ignore */ } }
    } catch (e) { /* fall back */ }
  })();
  function code() { return combo == null ? fallback() : combo; }
  function show() { v.forEach((n, i) => { $('d' + i).textContent = n; }); $('safeMsg').textContent = '';  if (v[0] * 100 + v[1] * 10 + v[2] === code()) setTimeout(open, 250); }
  document.querySelectorAll('.dup,.ddn').forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.i; v[i] = (v[i] + (b.classList.contains('dup') ? 1 : 9)) % 10; show();
  }));
  function open() { $('safeDoor').classList.add('opening'); setTimeout(() => { $('safeDoor').hidden = true; $('recipe').hidden = false; }, 450); }
  $('safeClose').addEventListener('click', () => { $('recipe').hidden = true; $('safeDoor').hidden = false; $('safeDoor').classList.remove('opening'); v.fill(0); show(); });
})();
