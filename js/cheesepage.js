(function () {
  'use strict';
  NYCB.renderChrome('cheese');
  const $ = id => document.getElementById(id);
  const v = [0, 0, 0];
  /* Combination comes from the Knicks' last game: Knicks score then opponent score written together, last three digits
     (Knicks 115, Nets 106 -> 115106 -> 106; 77-89 -> 789). Falls back to a 4-day rotation if the score feed is down. */
  function fnv(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; }
  function fallback() {
    const d = Date.parse(NYCB.nyNow().dateStr + 'T00:00:00Z'), p = Math.floor((d - Date.UTC(2026, 11, 25)) / (4 * 864e5));
    return p <= 0 ? 391 : fnv('nycb-safe:' + p) % 1000;
  }
  let combo = null;
  const pts = t => Number(t && t.score && typeof t.score === 'object' ? t.score.value || t.score.displayValue : t && t.score);
  (async () => {
    try { const c = sessionStorage.getItem('nycb.kx2'); if (c) { combo = +c; return; } } catch (e) { /* ignore */ }
    try {
      const r = await fetch('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/nyk/schedule');
      const d = await r.json();
      const done = (d.events || []).filter(e => e.competitions && e.competitions[0].status && e.competitions[0].status.type.completed);
      const last = done[done.length - 1].competitions[0].competitors;
      const ny = last.find(t => t.team && t.team.abbreviation === 'NY'), op = last.find(t => t !== ny);
      const k = pts(ny), o = pts(op);
      if (isFinite(k) && isFinite(o)) { combo = +(String(k) + String(o)).slice(-3); try { sessionStorage.setItem('nycb.kx2', String(combo)); } catch (e) { /* ignore */ } }
    } catch (e) { /* fall back */ }
  })();
  function code() { return combo == null ? fallback() : combo; }
  /* Night (8 PM to 6 AM NYC): unlimited pulls. Day: 3 wrong pulls, then alarm + locked out for 24 hours (this device). */
  const LK = 'nycb.safe.lock', TK = 'nycb.safe.tries';
  const isNight = () => { const m = NYCB.nyNow().minutes; return m >= 20 * 60 || m < 6 * 60; };
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };
  function tries() { const t = JSON.parse(ls(TK) || 'null'); return t && t.d === NYCB.nyNow().dateStr ? t.n : 0; }
  function locked() { const u = +(ls(LK) || 0); if (u && Date.now() < u) return u; if (u) ls(LK, null); return 0; }
  function shift() {
    const el = $('safeShift'), pull = $('safePull'), u = locked();
    if (u) { const h = Math.max(1, Math.ceil((u - Date.now()) / 36e5)); el.innerHTML = `🚨 <b>Flagged.</b> The block's got your number. Come back in about ${h} hour${h === 1 ? '' : 's'}.`; pull.disabled = true; return; }
    pull.disabled = false;
    el.innerHTML = isNight() ? '🌙 <b>Night shift:</b> the block is asleep. Unlimited tries.' : `☀️ <b>Day shift:</b> ${3 - tries()} wrong pull${3 - tries() === 1 ? '' : 's'} left before the alarm.`;
  }
  function alarm() {
    try {
      const A = new (window.AudioContext || window.webkitAudioContext)(), o = A.createOscillator(), g = A.createGain();
      o.type = 'sawtooth'; o.connect(g); g.connect(A.destination); g.gain.value = 0.12;
      const t0 = A.currentTime; for (let i = 0; i < 6; i++) { o.frequency.setValueAtTime(660, t0 + i * 0.5); o.frequency.linearRampToValueAtTime(1100, t0 + i * 0.5 + 0.25); o.frequency.linearRampToValueAtTime(660, t0 + i * 0.5 + 0.5); }
      o.start(t0); o.stop(t0 + 3);
    } catch (e) { /* no audio */ }
    const s = $('safe'); s.classList.add('alarm'); setTimeout(() => s.classList.remove('alarm'), 3000);
  }
  function show() { v.forEach((n, i) => { $('d' + i).textContent = n; }); $('safeMsg').textContent = ''; }
  $('safePull').addEventListener('click', () => {
    if (locked()) { shift(); return; }
    if (v[0] * 100 + v[1] * 10 + v[2] === code()) { ls(TK, null); setTimeout(open, 150); return; }
    const s = $('safe'); s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake');
    if (isNight()) { $('safeMsg').textContent = 'Click. Nothing. The block is asleep, try again.'; return; }
    const n = tries() + 1; ls(TK, JSON.stringify({ d: NYCB.nyNow().dateStr, n }));
    if (n >= 3) { ls(LK, String(Date.now() + 24 * 36e5)); ls(TK, null); alarm(); $('safeMsg').textContent = '🚨 WEE-OOO! Alarm tripped. Your IP just got flagged.'; }
    else $('safeMsg').textContent = `Wrong. ${3 - n} more and the alarm goes off.`;
    shift();
  });
  shift(); setInterval(shift, 60000);
  document.querySelectorAll('.dup,.ddn').forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.i; v[i] = (v[i] + (b.classList.contains('dup') ? 1 : 9)) % 10; show();
  }));
  function open() { $('safeDoor').classList.add('opening'); setTimeout(() => { $('safeDoor').hidden = true; $('recipe').hidden = false; }, 450); }
  $('safeClose').addEventListener('click', () => { $('recipe').hidden = true; $('safeDoor').hidden = false; $('safeDoor').classList.remove('opening'); v.fill(0); show(); });
})();
