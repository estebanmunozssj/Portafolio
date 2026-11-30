'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Así avanza un lienzo
   Cuando el paso 3 se ve en pantalla, las fotos del lienzo pasan del 10 %
   al 100 % y la barra se llena. En el 100 % se queda un rato y vuelve a empezar.
   Si se sale de la pantalla, se pausa. Con "reducir movimiento" no se mueve.
   ========================================================= */

(() => {
  const progreso = document.querySelector('[data-progreso]');
  if (!progreso) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const fotos = [...progreso.querySelectorAll('.progreso__foto')];
  const relleno = progreso.querySelector('.progreso__relleno');
  const texto = progreso.querySelector('.progreso__texto');

  const ENTRE = 1300; // ms en cada foto
  const AL_FINAL = 2600; // ms quieto en el lienzo terminado

  let actual = fotos.length - 1;
  let espera = 0;


  /* ---------- Mostrar una foto ---------- */
  function mostrar(n) {
    actual = n;
    fotos.forEach((foto, i) => foto.classList.toggle('esta-visible', i === n));
    const porcentaje = Number(fotos[n].dataset.porcentaje);
    relleno.style.setProperty('--avance', porcentaje / 100);
    texto.textContent = porcentaje + ' %';
  }


  /* ---------- Pasar a la siguiente ---------- */
  function siguiente() {
    const ultima = actual === fotos.length - 1;
    mostrar(ultima ? 0 : actual + 1);
    espera = setTimeout(siguiente, actual === fotos.length - 1 ? AL_FINAL : ENTRE);
  }


  /* ---------- Solo cuando se ve en pantalla ---------- */
  const vigilante = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      clearTimeout(espera);
      if (entrada.isIntersecting) espera = setTimeout(siguiente, 600);
    });
  }, { threshold: 0.4 });

  vigilante.observe(progreso);
})();
