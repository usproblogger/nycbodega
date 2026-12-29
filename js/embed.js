/* Copy-paste website code for owners: a link back to NYC Bodega and the Cheese-o-Meter badge. */
(function () {
  'use strict';
  const esc = s => NYCB.esc(s);
  const SITE = 'https://nycbodega.com/';
  function codes(name, address, coords) {
    const page = SITE + Claims.pageUrl(name, address, coords);
    const badge = SITE + 'badge.html?' + Claims.pageUrl(name, address, coords).split('?')[1];
    return {
      badge: `<iframe src="${badge}" title="${name.replace(/"/g, '')} on NYC Bodega" width="300" height="100" style="border:0;overflow:hidden" scrolling="no" loading="lazy"></iframe>`,
      link: `<a href="${page}" target="_blank" rel="noopener">Find ${name.replace(/[<>"]/g, '')} on NYC Bodega</a>`,
      badgeUrl: badge
    };
  }
  function box(label, code) {
    return `<div class="embed-box"><div class="small"><b>${label}</b></div>
      <textarea readonly rows="3" class="embed-code" onclick="this.select()">${esc(code)}</textarea>
      <button type="button" class="btn embed-copy">Copy</button></div>`;
  }
  function wire(el) { NYCB.wireCopy(el); }
  /* Store-specific code (owner lookup, store page): tiny tiles in one row, each with a Copy button. */
  function html(name, address, coords) {
    const qs = Claims.pageUrl(name, address, coords).split('?')[1], page = SITE + 'bodega.html?' + qs, nm = name.replace(/[<>"]/g, '');
    const ifr = (q, t) => `<iframe src="${SITE}badge.html?${qs}${q}" title="${t}" width="172" height="46" style="border:0;overflow:hidden" scrolling="no" loading="lazy"></iframe>`;
    const tiles = [
      ['🧀 Cheese-o-Meter', ifr('&cm=1&mini=1', nm + ' Cheese-o-Meter')],
      ['Score + grade', ifr('&mini=1', nm + ' on NYC Bodega')],
      ['Text link', `<a href="${page}" target="_blank" rel="noopener">Find ${nm} on NYC Bodega</a>`]
    ];
    return `<details class="small embed"><summary>🔗 Put this on your own website (free, copy and paste)</summary>
      <p class="muted">Shows your score only while it's good (3.0+ and grade A or B). If it dips, it turns into a plain "See our page" link by itself.</p>
      <div class="embed-row">${tiles.map(([l, code]) => `<div class="embed-tile"><div class="embed-prev">${code}</div><div class="embed-lbl">${esc(l)}</div><textarea class="embed-code" hidden readonly>${esc(code)}</textarea><button type="button" class="embed-copy">Copy</button></div>`).join('')}
        <div class="embed-tile"><div class="embed-prev" style="font-size:30px">🖨️</div><div class="embed-lbl">QR sign for your register</div><a class="embed-copy" style="text-decoration:none" href="qr.html?${qs.replace(/&ll=[^&]*/, '')}" target="_blank" rel="noopener">Open</a></div></div>
      <p class="muted">🎁 Put the QR sign by your register: once customers scan it, your store joins the 🎲 Random Bodega spin on our Home page, free.</p></details>`;
  }
  /* Generic link back (any page). */
  function generic() {
    return box('Link to NYC Bodega', `<a href="${SITE}" target="_blank" rel="noopener">NYC Bodega: grades, prices and late-night spots for every NYC bodega</a>`);
  }
  window.Embed = { html, generic, wire, codes };
})();
