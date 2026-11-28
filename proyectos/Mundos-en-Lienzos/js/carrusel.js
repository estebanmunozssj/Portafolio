'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Carrusel de fotos de la portada
   Las fotos se cruzan cada 4,5 s. Con el botón de pausa se detiene,
   y con los puntos se escoge una foto.
   La foto que se ve tiene la clase "esta-encendido"; el cruce lo hace el CSS.
   ========================================================= */

(() => {
  const carrusel = document.querySelector('[data-carrusel]');
  if (!carrusel) return;

  const fotosCarrusel = [...carrusel.querySelectorAll('.carrusel__img')];
  const puntos = [...carrusel.querySelectorAll('.carrusel__punto')];
  const botonPausa = carrusel.querySelector('.carrusel__pausa');
  const CADA = 4500; // ms entre una foto y la siguiente

  /* ---------- Cargar las demás fotos cuando la página ya abrió ---------- */
  // Solo la primera foto se descarga de entrada; las otras traen su dirección en
  // data-src y data-srcset, y se pasan a src y srcset cuando la página terminó de cargar
  function cargarLasDemas() {
    fotosCarrusel.forEach((foto) => {
      if (foto.dataset.srcset) {
        foto.srcset = foto.dataset.srcset;
        delete foto.dataset.srcset;
      }
      if (foto.dataset.src) {
        foto.src = foto.dataset.src;
        delete foto.dataset.src;
      }
    });
  }
  if (document.readyState === 'complete') cargarLasDemas();
  else addEventListener('load', cargarLasDemas, { once: true });

  /* ---------- Mostrar una foto ---------- */
  let actual = 0;
  let reloj = null;
  // con "reducir movimiento" el carrusel empieza en pausa
  let pausado = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function mostrar(n) {
    actual = (n + fotosCarrusel.length) % fotosCarrusel.length; // después de la última vuelve a la primera
    if (fotosCarrusel[actual].dataset.src) cargarLasDemas();
    fotosCarrusel.forEach((foto, i) => {
      foto.classList.toggle('esta-encendido', i === actual);
      // las fotos escondidas no se leen en voz alta
      if (i === actual) foto.removeAttribute('aria-hidden');
      else foto.setAttribute('aria-hidden', 'true');
    });
    puntos.forEach((punto, i) => {
      if (i === actual) punto.setAttribute('aria-current', 'true');
      else punto.removeAttribute('aria-current');
    });
  }

  /* ---------- Reloj, pausa y puntos ---------- */
  function arrancar() {
    clearInterval(reloj);
    reloj = null;
    // si la pestaña no se está viendo, no gasta batería
    if (!pausado && !document.hidden) reloj = setInterval(() => mostrar(actual + 1), CADA);
  }

  function pintarBotonPausa() {
    botonPausa.setAttribute('aria-pressed', String(pausado));
    botonPausa.setAttribute('aria-label', pausado ? 'Reanudar el carrusel' : 'Pausar el carrusel');
  }

  botonPausa.addEventListener('click', () => {
    pausado = !pausado;
    pintarBotonPausa();
    arrancar();
  });

  puntos.forEach((punto, i) => punto.addEventListener('click', () => {
    mostrar(i);
    arrancar(); // el tiempo vuelve a empezar desde la foto escogida
  }));

  document.addEventListener('visibilitychange', arrancar);
  pintarBotonPausa();
  arrancar();
})();
