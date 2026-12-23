/* Simple OpenStreetMap opening_hours parser.
 * Supports: "24/7"; "Mo-Su 06:00-02:00"; "Mo-Fr 07:00-19:00; Sa,Su 08:00-18:00";
 * multiple ranges "08:00-12:00,13:00-17:00"; "Su off"/"closed"; rules without days
 * ("06:00-23:00" = every day); times past midnight; "24:00"; "+" open-ended (treated as unknown end).
 * Later rules override earlier ones for the days they name (OSM semantics).
 * Unsupported syntax (months, weeks, PH/SH dates, sunrise, comments) -> unknown, never guessed. */
(function (root) {
  'use strict';
  const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

  function parseDays(sel) {
    const set = new Set();
    for (const part of sel.split(',')) {
      const p = part.trim();
      if (!p) continue;
      const m = p.match(/^(Mo|Tu|We|Th|Fr|Sa|Su)(?:-(Mo|Tu|We|Th|Fr|Sa|Su))?$/);
      if (!m) return null;
      const a = DAYS.indexOf(m[1]), b = m[2] ? DAYS.indexOf(m[2]) : a;
      for (let i = a; ; i = (i + 1) % 7) { set.add(i); if (i === b) break; }
    }
    return set;
  }
  function toMin(hhmm) { const m = hhmm.match(/^(\d{1,2}):(\d{2})$/); if (!m) return null; const h = +m[1], mi = +m[2]; if (h > 48 || mi > 59) return null; return h * 60 + mi; }
  function parseTimes(s) {
    const out = [];
    for (const part of s.split(',')) {
      const m = part.trim().match(/^(\d{1,2}:\d{2})-(\d{1,2}:\d{2})$/);
      if (!m) return null;
      let a = toMin(m[1]), b = toMin(m[2]);
      if (a == null || b == null) return null;
      if (b <= a) b += 1440; // past midnight
      out.push([a, b]);
    }
    return out;
  }

  /* Returns array[7] of ranges (Mon=0), or null when unparseable. */
  function parse(oh) {
    if (!oh || typeof oh !== 'string') return null;
    const s = oh.trim();
    if (/^24\/7$/.test(s) || /^Mo-Su 00:00-24:00$/.test(s)) return Array.from({ length: 7 }, () => [[0, 1440]]);
    const week = Array.from({ length: 7 }, () => []);
    const rules = s.split(';').map(r => r.trim()).filter(Boolean);
    if (!rules.length) return null;
    for (const rule of rules) {
      if (/^(PH|SH)\b/.test(rule)) continue; // holiday rules: ignore (cannot know holidays)
      const m = rule.match(/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?)(?:\s*,\s*(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?)*)?(?:\s*,\s*PH)?\s*(.*)$/);
      if (!m) return null;
      const days = m[1] ? parseDays(m[1].replace(/\s/g, '')) : new Set([0, 1, 2, 3, 4, 5, 6]);
      if (!days) return null;
      const rest = m[2].trim();
      let ranges;
      if (/^(off|closed)$/i.test(rest)) ranges = [];
      else if (rest === '24/7') ranges = [[0, 1440]];
      else { ranges = parseTimes(rest); if (!ranges) return null; }
      days.forEach(d => { week[d] = ranges.slice(); });
    }
    return week;
  }

  /* dow: 0=Mon, minutes since midnight (local NYC). Returns {open, closesAt(min, may be >1440), opensAt} or null if unknown. */
  function status(oh, dow, minutes) {
    const week = parse(oh);
    if (!week) return null;
    const prev = (dow + 6) % 7;
    for (const [a, b] of week[dow]) if (minutes >= a && minutes < b) return { open: true, closesAt: b, allDay: a === 0 && b >= 1440 && is247(week) };
    for (const [a, b] of week[prev]) if (b > 1440 && minutes < b - 1440) return { open: true, closesAt: b - 1440 };
    let opensAt = null;
    for (const [a] of week[dow]) if (a > minutes && (opensAt == null || a < opensAt)) opensAt = a;
    return { open: false, opensAt };
  }
  function is247(week) { return week.every(d => d.some(([a, b]) => a === 0 && b >= 1440)); }
  function fmtMin(m) {
    m = ((m % 1440) + 1440) % 1440;
    if (m === 0) return 'midnight';
    const h = Math.floor(m / 60), mi = m % 60, ap = h < 12 ? 'am' : 'pm', h12 = h % 12 || 12;
    return h12 + (mi ? ':' + String(mi).padStart(2, '0') : '') + ' ' + ap;
  }

  root.OpeningHours = { parse, status, fmtMin };
  if (typeof module !== 'undefined') module.exports = root.OpeningHours;
})(typeof window !== 'undefined' ? window : globalThis);
