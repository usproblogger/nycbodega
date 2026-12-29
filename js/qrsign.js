/* Printable register sign with a dynamic, trackable QR code (qr.html?n=&a=).
   The code points to q.html, which counts each scan and forwards to the store page. */
(function () {
  'use strict';
  const N = NYCB, esc = N.esc, C = SITE_CONFIG, $ = id => document.getElementById(id);
  N.renderChrome('qr');
  const q = new URLSearchParams(location.search);
  const name = (q.get('n') || '').trim().slice(0, 100), address = (q.get('a') || '').trim().slice(0, 160);
  const out = $('qrOut');
  if (!name) { out.innerHTML = '<p class="notice">Look up your bodega on the <a href="owners.html#mygrade">For owners</a> page, then tap 🖨️ QR sign.</p>'; return; }
  const target = 'https://nycbodega.com/q.html?' + new URLSearchParams({ n: name, a: address }).toString();
  const qr = qrcode(0, 'M'); qr.addData(target); qr.make();
  const img = qr.createDataURL(10, 2);
  out.innerHTML = `<div class="qr-sign" id="qrSign">
      <img class="qs-queso" src="images/brand/queso-128.png?v=2" alt="">
      <h2>Scan me!</h2>
      <p class="qs-store">${esc(name)}</p>
      <div class="qs-code"><img id="qrImg" src="${img}" alt="QR code to ${esc(name)} on NYC Bodega"></div>
      <p class="qs-sub">Our menu, today's deal &amp; our 🧀 Cheese-o-Meter</p>
      <p class="qs-url">nycbodega.com</p>
    </div>
    <p class="no-print"><button type="button" class="btn" id="qrPrint">🖨️ Print</button> <a class="btn" id="qrDl" download="nycbodega-qr.png" href="${img}">⬇️ Download QR</a></p>
    <div class="qr-perk no-print"><b>🎁 Free perk:</b> put this sign by your register. Once customers start scanning it, your store joins the 🎲 Random Bodega spin on our Home page at no cost, so more New Yorkers find you.</div>
    <p class="small no-print" id="qrStats">Counting scans…</p>
    <p class="small muted no-print">This code is dynamic: it always points to nycbodega.com, which counts each scan and sends people to your store page. If anything about your page changes, the printed sign keeps working.</p>`;
  $('qrPrint').addEventListener('click', () => window.print());
  const key = (name + ' ' + address).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 120);
  const cb = 'nycbQS' + Date.now(), s = document.createElement('script');
  window[cb] = d => { $('qrStats').textContent = d && d.ok ? `📈 Scans so far: ${d.total} (last 30 days: ${d.last30})` : ''; };
  s.onerror = () => { $('qrStats').textContent = ''; };
  s.src = C.CHEESE_API_URL + '?scans=1&skey=' + encodeURIComponent(key) + '&callback=' + cb;
  document.head.appendChild(s);
})();
