/* "What to Stock" guide for bodega owners: headings in English/Spanish + checklist saved in this browser. */
(function () {
  'use strict';
  const N = NYCB;
  N.addStrings({ es: {
    's.title': 'Qué vender', 's.tag': 'Una guía para dueños de bodegas en NYC: qué tienen las tiendas, qué compran los clientes, qué les gustaría encontrar y una lista de control.',
    's.howTitle': 'Cómo leer esto:',
    's.howText': 'Las cifras de NYC vienen de auditorías del Departamento de Salud y de estudios de clientes en el Bronx. Las cifras nacionales vienen de NACS, la asociación de tiendas de conveniencia de EE. UU., y son promedios de todas esas tiendas (muchas venden gasolina), no de bodegas de NYC. Están marcadas “US AVERAGE”. Cada cifra enlaza a su fuente al final (fuentes en inglés).',
    's.nCommon': 'Lo más común', 's.nTop': 'Más vendidos', 's.nMissing': 'Lo que falta', 's.nCheck': 'Lista', 's.nSources': 'Fuentes',
    's.commonTitle': '🛒 Lo más común: qué tienen las bodegas de NYC',
    's.commonIntro': 'De auditorías del Departamento de Salud de NYC en el sur del Bronx (2012 y 2019–2024) y East New York, Brooklyn (2014).',
    's.topTitle': '🔥 Más vendidos: lo que los clientes compran de verdad',
    's.missingTitle': '🔎 Lo que más buscan y no encuentran',
    's.checkTitle': '✅ Lista para surtir su bodega', 's.checkNote': 'Marque lo que vaya haciendo. Las marcas se guardan solo en este navegador.',
    's.ctaTitle': 'Póngalo en su propio sitio web', 's.ctaText': 'Copie y pegue un enlace a NYC Bodega o su propia insignia del Cheese-o-Meter. Es gratis. La insignia muestra su puntaje solo mientras sea bueno; si baja, se convierte en un simple botón "Vea nuestra página".',
    's.ctaBtn': 'Obtener el código de su tienda',
    's.sourcesTitle': '📚 Fuentes',
    's.disclaimer': 'Esta guía es información general, no asesoría legal ni de negocios. Las reglas de SNAP y WIC cambian; revise las páginas oficiales antes de solicitar. Revisado en diciembre de 2026.'
  } });
  N.renderChrome('stock');

  const KEY = 'nycb.stockChecklist';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }
  document.querySelectorAll('#checklistEl input[type=checkbox]').forEach(box => {
    const k = box.dataset.k;
    box.checked = !!saved[k];
    box.closest('li').classList.toggle('done', box.checked);
    box.addEventListener('change', () => {
      saved[k] = box.checked;
      box.closest('li').classList.toggle('done', box.checked);
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* storage full or blocked */ }
    });
  });
})();
