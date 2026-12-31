// Analytics: cuenta cada clic en un botón de WhatsApp.
// En Google Analytics aparece como el evento "clic_whatsapp".
// "ubicacion" dice qué botón fue: inicio, servicios, cotizador, contacto, pie de página o flotante.
document.addEventListener('click', (evento) => {
  const enlace = evento.target.closest('a[href*="wa.me"]');
  if (!enlace || typeof gtag !== 'function') return;

  let ubicacion = 'otro';
  if (enlace.dataset.ubicacion) ubicacion = enlace.dataset.ubicacion;
  else if (enlace.classList.contains('whatsapp-flotante')) ubicacion = 'flotante';
  else if (enlace.closest('footer')) ubicacion = 'pie-de-pagina';
  else if (enlace.closest('section')) ubicacion = enlace.closest('section').id;

  gtag('event', 'clic_whatsapp', { ubicacion: ubicacion });
});

// Botón flotante: se esconde mientras se ve otro botón grande de WhatsApp (portada, cotizador y contacto), para no taparlo.
(() => {
  const flotante = document.querySelector('.whatsapp-flotante');
  const grandes = document.querySelectorAll('#inicio .acciones .btn:first-child, .cotizar, #contacto .btn');
  if (!flotante || !grandes.length || !('IntersectionObserver' in window)) return;

  const aLaVista = new Set();
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => (e.isIntersecting ? aLaVista.add(e.target) : aLaVista.delete(e.target)));
    flotante.classList.toggle('escondido', aLaVista.size > 0);
  });
  grandes.forEach((boton) => observador.observe(boton));
})();
