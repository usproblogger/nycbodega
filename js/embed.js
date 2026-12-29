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
  function wire(el) {
    el.querySelectorAll('.embed-copy').forEach(b => b.addEventListener('click', async () => {
      const t = b.previousElementSibling; t.select();
      try { await navigator.clipboard.writeText(t.value); } catch (e) { try { document.execCommand('copy'); } catch (e2) { } }
      b.textContent = 'Copied ✓'; setTimeout(() => { b.textContent = 'Copy'; }, 1800);
    }));
  }
  /* Store-specific code (owner lookup, store page). */
  function html(name, address, coords) {
    const c = codes(name, address, coords);
    return `<details class="small embed"><summary>🔗 Put this on your own website (free, copy and paste)</summary>
      <p class="muted">Paste into your site's HTML, Blogger/Wix/Squarespace "Embed" or "HTML" block. The badge shows your Cheese-o-Meter score and grade while they're good (3.0+ and grade A or B). If your rating dips, it switches by itself to a plain "See our page on NYC Bodega" button, so it never shows a bad score.</p>
      <iframe src="${esc(c.badgeUrl)}" title="Badge preview" width="300" height="100" style="border:0;overflow:hidden" scrolling="no" loading="lazy"></iframe>
      ${box('Cheese-o-Meter badge', c.badge)}${box('Simple text link', c.link)}</details>`;
  }
  /* Generic link back (any page). */
  function generic() {
    return box('Link to NYC Bodega', `<a href="${SITE}" target="_blank" rel="noopener">NYC Bodega: grades, prices and late-night spots for every NYC bodega</a>`);
  }
  window.Embed = { html, generic, wire, codes };
})();
