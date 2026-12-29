/* "For bodega owners" demo: sample single-store site (Esquina Deli, fictional), English/Spanish. */
(function () {
  'use strict';
  const N = NYCB, esc = N.esc, OH = window.OpeningHours;

  N.addStrings({ es: {
    'o.demoTag': 'DEMO', 'o.demoText': 'Este es un sitio web de muestra para una tienda ficticia, “Esquina Deli (muestra)”. El menú, los precios, los teléfonos y las reseñas son inventados para mostrar lo que podría tener el sitio de una bodega. Use el botón de idioma arriba para cambiar entre English / Español.',
    'o.kicker': 'Su tienda de la esquina desde 1998 · muestra', 'o.tagline': 'Sándwiches calientes, bebidas frías, café todo el día. 123 Sample Ave, Nueva York, NY.',
    'o.call': '📞 Llamar', 'o.whatsapp': '💬 WhatsApp', 'o.doordash': 'DoorDash (de muestra)', 'o.ubereats': 'Uber Eats (de muestra)',
    'o.orderNote': 'Los números de teléfono y WhatsApp son ficticios (555). Los botones de entrega enlazan a las páginas de DoorDash / Uber Eats de la tienda cuando el dueño las agregue.',
    'o.nMenu': 'Menú', 'o.nDeals': 'Ofertas', 'o.nHours': 'Horario', 'o.nGrade': 'Inspección', 'o.nServices': 'Servicios', 'o.nBoard': 'Tablón',
    'o.nCat': 'Gato', 'o.nLoyalty': 'Tarjeta', 'o.nCatering': 'Catering', 'o.nHiring': 'Empleos', 'o.nReviews': 'Reseñas',
    'o.menuTitle': '🥪 Menú del deli', 'o.menuNote': 'Precios de muestra. Cada dueño edita su propio menú.',
    'o.dealsTitle': '📣 Ofertas de hoy', 'o.hoursTitle': '🕑 Horario', 'o.holidayTitle': 'Horario de días festivos',
    'o.gradeTitle': '✅ Nuestra calificación de inspección',
    'o.gradeDemo': 'Esta insignia en vivo muestra la última calificación estatal de una tienda real de NYC (Gourmet Ave X Deli & Grill, Brooklyn) para mostrar cómo funciona. En un sitio real muestra la tienda del dueño.',
    'o.gradeSrc': 'Fuente: Departamento de Agricultura y Mercados del Estado de NY, inspecciones de seguridad alimentaria, cargadas en vivo de data.ny.gov.',
    'o.servicesTitle': '🧾 Servicios', 'o.boardTitle': '📌 Tablón del barrio', 'o.boardNote': 'Avisos de muestra. Los dueños publican y quitan avisos de su cuadra.',
    'o.catTitle': '🐈 Conozca a Mango, jefe de seguridad',
    'o.catText': 'Mango cuida el turno de noche desde 2021. Le gusta: el estante del pan, que le rasquen la barbilla, el lugar tibio encima de la nevera. No le gusta: los perros, los lunes. Por favor no le den papitas a Mango.',
    'o.catNote': 'Gato de muestra. El gato de su tienda tendrá una página así.',
    'o.loyaltyTitle': '☕ Tarjeta de café', 'o.loyaltyText': 'Compre 9 cafés y el 10.º es gratis. En esta demostración los sellos se guardan solo en este navegador.',
    'o.punchBtn': 'Agregar sello (demo)', 'o.punchReset': 'Reiniciar',
    'o.cateringTitle': '🎉 Catering y bandejas para fiestas',
    'o.cateringNote': 'Envía una solicitud por correo a la tienda. En esta muestra va a la dirección de ejemplo your-email@example.com; cada dueño pone la suya.',
    'o.fName': 'Nombre', 'o.fPhone': 'Teléfono', 'o.fDate': 'Fecha', 'o.fPeople': 'Cuántas personas', 'o.fTray': 'Bandeja', 'o.fNotes': 'Notas', 'o.fSend': 'Enviar solicitud',
    'o.hiringTitle': '🙋 Estamos contratando', 'o.hiringApply': 'Solicite en persona en el mostrador, o por correo a your-email@example.com (de ejemplo).',
    'o.reviewsTitle': '⭐ Reseñas', 'o.reviewsNote': 'Reseñas de muestra. Un sitio real puede mostrar aquí las reseñas de Google de la tienda.',
    'o.reviewBtn': 'Déjenos una reseña en Google (de muestra)',
    'o.ctaTitle': '¿Quiere esto para su bodega?',
    'o.ctaText': 'Menú, tablero de ofertas, horario, insignia de inspección, tarjeta de lealtad, en inglés y español, en su propia dirección web. Los datos de contacto para inscribirse se publicarán aquí pronto.',
    'o.ctaPh': '[Espacio reservado: aquí va el formulario o correo de contacto]',
    'o.stockTitle': '📦 ¿Qué debería vender?', 'o.stockText': 'Nuestra guía gratuita muestra qué tienen las bodegas de NYC, qué compran más los clientes, qué no encuentran y una lista con las reglas de surtido de SNAP y WIC.', 'o.stockBtn': 'Leer la guía Qué vender',
    // dynamic
    'd.openNow': 'Abierto ahora', 'd.closedNow': 'Cerrado ahora', 'd.until': 'hasta', 'd.opens': 'abre a las', 'd.holidayToday': 'Hoy rige el horario festivo',
    'd.closed': 'Cerrado', 'd.punchFree': '¡Tarjeta llena! Su próximo café es gratis (demo).', 'd.punchCount': 'sellos de 10',
    'd.gradeErr': 'No se pudo cargar la calificación ahora. Intente más tarde.', 'd.mailOpen': 'Se abrió su aplicación de correo con la solicitud.'
  }, en: {
    'd.openNow': 'Open now', 'd.closedNow': 'Closed now', 'd.until': 'until', 'd.opens': 'opens at', 'd.holidayToday': 'Holiday hours today',
    'd.closed': 'Closed', 'd.punchFree': 'Card full! Your next coffee is free (demo).', 'd.punchCount': 'of 10 punches',
    'd.gradeErr': 'The grade could not load right now. Try again later.', 'd.mailOpen': 'Your email app opened with the request.'
  } });
  N.renderChrome('owners');
  const $ = id => document.getElementById(id);
  const L2 = o => o[N.getLang()] || o.en;
  const money = n => '$' + n.toFixed(2);

  const MENU = [
    { cat: { en: 'Breakfast', es: 'Desayuno' }, items: [
      [{ en: 'Bacon, egg & cheese on a roll', es: 'Tocino, huevo y queso en pan' }, 5.50],
      [{ en: 'Sausage, egg & cheese', es: 'Salchicha, huevo y queso' }, 5.75],
      [{ en: 'Buttered roll + small coffee', es: 'Pan con mantequilla + café pequeño' }, 3.25]] },
    { cat: { en: 'Hero & sandwiches', es: 'Sándwiches' }, items: [
      [{ en: 'Chopped cheese', es: 'Chopped cheese' }, 8.99],
      [{ en: 'Chicken cutlet, mozz & pesto', es: 'Pechuga empanizada, mozzarella y pesto' }, 11.50],
      [{ en: 'Turkey club', es: 'Club de pavo' }, 10.25],
      [{ en: 'Cubano', es: 'Cubano' }, 10.99]] },
    { cat: { en: 'Drinks', es: 'Bebidas' }, items: [
      [{ en: 'Coffee (small / large)', es: 'Café (pequeño / grande)' }, 1.75],
      [{ en: 'Café con leche', es: 'Café con leche' }, 2.50],
      [{ en: 'Fresh orange juice', es: 'Jugo de naranja natural' }, 4.50]] }
  ];
  const DEALS = [
    { en: 'BEC + coffee: $6.50 before 10 am', es: 'Tocino, huevo y queso + café: $6.50 antes de las 10 am' },
    { en: '2 Arizona cans for $2', es: '2 latas Arizona por $2' },
    { en: 'Chopped cheese + chips + soda: $11', es: 'Chopped cheese + papitas + refresco: $11' },
    { en: 'Fresh pan dulce, today only', es: 'Pan dulce fresco, solo hoy' }
  ];
  const DAY_NAMES = { en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], es: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] };
  const WEEK_HOURS = 'Mo-Th 06:00-01:00; Fr,Sa 06:00-03:00; Su 07:00-01:00';
  const HOLIDAYS = [ // MM-DD, OSM-style time range or 'off'
    { md: '12-24', name: { en: 'Christmas Eve', es: 'Nochebuena' }, hours: '06:00-22:00' },
    { md: '12-25', name: { en: 'Christmas Day', es: 'Navidad' }, hours: '08:00-18:00' },
    { md: '12-31', name: { en: "New Year's Eve", es: 'Nochevieja' }, hours: '06:00-03:00' },
    { md: '01-01', name: { en: "New Year's Day", es: 'Año Nuevo' }, hours: '10:00-24:00' }
  ];
  const SERVICES = [
    ['🎟️', { en: 'Lottery', es: 'Lotería' }, { en: 'NY Lottery tickets and scratch-offs.', es: 'Boletos y raspaditos de la Lotería de NY.' }],
    ['💡', { en: 'Bill pay', es: 'Pago de facturas' }, { en: 'Pay Con Ed, phone and more at the counter.', es: 'Pague Con Ed, teléfono y más en el mostrador.' }],
    ['💸', { en: 'Money transfer', es: 'Envío de dinero' }, { en: 'Send money home, fast.', es: 'Envíe dinero a su país, rápido.' }],
    ['📱', { en: 'Phone top-up', es: 'Recargas' }, { en: 'Prepaid minutes and data, all carriers.', es: 'Minutos y datos prepagados, todas las compañías.' }],
    ['🛒', { en: 'EBT / SNAP', es: 'EBT / SNAP' }, { en: 'We accept EBT for eligible groceries.', es: 'Aceptamos EBT para productos elegibles.' }],
    ['🏧', { en: 'ATM', es: 'Cajero automático' }, { en: 'ATM inside the store.', es: 'Cajero dentro de la tienda.' }]
  ];
  const BOARD = [
    { en: 'Block party on Saturday, 12-6 pm. Bring a dish!', es: 'Fiesta de cuadra el sábado, de 12 a 6 pm. ¡Traiga un plato!' },
    { en: 'Free ESL classes at the library, Tuesdays 6 pm.', es: 'Clases gratis de inglés en la biblioteca, los martes a las 6 pm.' },
    { en: 'Lost: grey bike helmet. Ask at the counter.', es: 'Perdido: casco de bici gris. Pregunte en el mostrador.' }
  ];
  const JOBS = [
    { en: 'Counter / cashier, mornings', es: 'Cajero/a, turno de mañana' },
    { en: 'Grill cook, overnight', es: 'Cocinero/a de plancha, turno de noche' }
  ];
  const REVIEWS = [
    ['★★★★★', { en: 'Best chopped cheese on the block, and Mango is a legend.', es: 'El mejor chopped cheese de la cuadra, y Mango es una leyenda.' }, 'Sample A.'],
    ['★★★★★', { en: 'Open when everything else is closed. Always friendly.', es: 'Abierto cuando todo lo demás está cerrado. Siempre amables.' }, 'Sample B.'],
    ['★★★★☆', { en: 'Great coffee deal in the morning.', es: 'Buena oferta de café en la mañana.' }, 'Sample C.']
  ];

  function render() {
    $('menuList').innerHTML = MENU.map(c => `<div class="menu-cat"><h3>${esc(L2(c.cat))}</h3>` +
      c.items.map(([n, p]) => `<div class="menu-item"><span>${esc(L2(n))}</span><span class="price">${money(p)}</span></div>`).join('') + '</div>').join('');
    $('dealsList').innerHTML = DEALS.map(d => `<li>★ ${esc(L2(d))}</li>`).join('');
    $('servicesList').innerHTML = SERVICES.map(([e, n, d]) => `<div class="card"><div class="emoji" aria-hidden="true">${e}</div><h3>${esc(L2(n))}</h3><p class="small muted">${esc(L2(d))}</p></div>`).join('');
    $('boardList').innerHTML = BOARD.map(b => `<li>${esc(L2(b))}</li>`).join('');
    $('jobsList').innerHTML = JOBS.map(j => `<li>${esc(L2(j))}</li>`).join('');
    $('reviewsList').innerHTML = REVIEWS.map(([s, txt, who]) => `<blockquote class="small"><b>${s}</b> ${esc(L2(txt))} <span class="muted">— ${esc(who)}</span></blockquote>`).join('');
    const trays = { en: ['Hero platter', 'Breakfast tray', 'Wraps tray', 'Fruit platter'], es: ['Bandeja de sándwiches', 'Bandeja de desayuno', 'Bandeja de wraps', 'Bandeja de frutas'] };
    const sel = $('traySelect');
    if (sel) { const cur = sel.selectedIndex; sel.innerHTML = trays[N.getLang()].map(t => `<option>${esc(t)}</option>`).join(''); if (cur >= 0) sel.selectedIndex = cur; }
    renderHours(); renderPunch();
  }

  function renderHours() {
    const lang = N.getLang(), now = N.nyNow(), week = OH.parse(WEEK_HOURS);
    $('hoursTable').innerHTML = week.map((ranges, d) => `<tr class="${d === now.dow ? 'today' : ''}"><td>${DAY_NAMES[lang][d]}</td><td>${
      ranges.length ? ranges.map(([a, b]) => OH.fmtMin(a) + ' – ' + OH.fmtMin(b)).join(', ') : esc(N.t('d.closed'))}</td></tr>`).join('');
    const md = now.dateStr.slice(5);
    $('holidayTable').innerHTML = HOLIDAYS.map(h => {
      return `<tr class="${h.md === md ? 'today' : ''}"><td>${esc(L2(h.name))}</td><td>${h.hours === 'off' ? esc(N.t('d.closed')) : esc(OH.fmtMin(OH.parse(h.hours)[0][0][0]) + ' – ' + OH.fmtMin(OH.parse(h.hours)[0][0][1]))}</td></tr>`;
    }).join('');
    const hol = HOLIDAYS.find(h => h.md === md);
    const st = OH.status(hol ? (hol.hours === 'off' ? 'off' : hol.hours) : WEEK_HOURS, now.dow, now.minutes);
    let h = '';
    if (st && st.open) h = `<span class="badge open">${esc(N.t('d.openNow'))}</span> <span class="small">${esc(N.t('d.until'))} ${esc(OH.fmtMin(st.closesAt))}</span>`;
    else if (st) h = `<span class="badge closed">${esc(N.t('d.closedNow'))}</span>${st.opensAt != null ? ` <span class="small">${esc(N.t('d.opens'))} ${esc(OH.fmtMin(st.opensAt))}</span>` : ''}`;
    if (hol) h += ` <span class="small">· ${esc(N.t('d.holidayToday'))}: ${esc(L2(hol.name))}</span>`;
    $('openNow').innerHTML = h;
  }

  // Loyalty punch card (localStorage demo)
  const PKEY = 'nycb.demo.punches';
  function renderPunch() {
    const n = Math.min(10, parseInt(localStorage.getItem(PKEY) || '0', 10));
    $('punch').innerHTML = Array.from({ length: 10 }, (_, i) => `<span class="${i < n ? 'on' : ''}" aria-hidden="true">${i < n ? '☕' : (i === 9 ? '🎁' : '')}</span>`).join('');
    $('punchMsg').textContent = n >= 10 ? N.t('d.punchFree') : `${n} ${N.t('d.punchCount')}`;
  }
  $('punchBtn').addEventListener('click', () => { const n = parseInt(localStorage.getItem(PKEY) || '0', 10); localStorage.setItem(PKEY, String(Math.min(10, n + 1))); renderPunch(); });
  $('punchReset').addEventListener('click', () => { localStorage.removeItem(PKEY); renderPunch(); });

  // Catering form -> mailto placeholder
  if ($('cateringForm')) $('cateringForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const body = `Name: ${f.get('name')}\nPhone: ${f.get('phone')}\nDate: ${f.get('date')}\nPeople: ${f.get('people')}\nTray: ${f.get('tray')}\nNotes: ${f.get('notes')}`;
    location.href = 'mailto:your-email@example.com?subject=' + encodeURIComponent('Catering request (Esquina Deli sample)') + '&body=' + encodeURIComponent(body);
  });
  document.querySelectorAll('a.placeholder').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    a.title = 'Placeholder: the owner adds their own link';
    a.textContent = a.textContent.replace(/\s*\(.*\)$/, '') + ' · ' + (N.getLang() === 'es' ? 'enlace pendiente' : 'link coming');
  }));

  // Live grade badge demo, real store
  let gradeEst; // undefined = not loaded, null = no inspection on file
  function showGrade() { if (gradeEst !== undefined) $('gradeBadge').innerHTML = `<div class="name">Gourmet Ave X Deli &amp; Grill · 237 Ave X, Brooklyn</div>` + N.gradeBadge(gradeEst); }
  async function loadGrade() {
    try {
      const rows = await N.fetchInspections({ owner: 'GOURMET AVE X DELI & GRILL INC', street: '237 AVE X' }, 100);
      gradeEst = N.groupInspections(rows)[0] || null;
      showGrade();
    } catch (e) { $('gradeBadge').textContent = N.t('d.gradeErr'); }
  }

  document.addEventListener('langchange', () => { render(); showGrade(); });
  render(); loadGrade();
  setInterval(renderHours, 60000);
})();
