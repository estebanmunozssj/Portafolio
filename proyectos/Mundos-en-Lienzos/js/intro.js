'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Entrada con el logo pintado
   Se carga en el <head>, antes de pintar la página.
   1. Decide si se muestra: solo la primera vez en la visita
      (sessionStorage) y nunca si la persona pidió menos movimiento.
   2. Al final, el logo vuela hasta el logo del menú (css/intro.css).
   3. Tocar, bajar o una tecla la saltan.
   4. window.introLista avisa al pasillo y al título cuándo empezar.
   ========================================================= */

(() => {
  const raiz = document.documentElement;
  const poco = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let vista = false;
  try {
    vista = sessionStorage.getItem('intro-vista') === '1';
  } catch (error) {
    vista = false;
  }

  // sin entrada: todo arranca de una vez y se quita el bloque para no cargar el logo grande
  if (poco || vista) {
    window.introLista = Promise.resolve();
    document.addEventListener('DOMContentLoaded', () => {
      const intro = document.querySelector('.intro');
      if (intro) intro.remove();
    });
    return;
  }

  let avisar;
  window.introLista = new Promise((listo) => { avisar = listo; });
  raiz.classList.add('con-intro');
  try {
    sessionStorage.setItem('intro-vista', '1');
  } catch (error) {
    // sin sessionStorage la entrada sale en cada visita, no pasa nada
  }

  document.addEventListener('DOMContentLoaded', () => {
    const intro = document.querySelector('.intro');
    const cuadro = intro && intro.querySelector('.intro__cuadro');
    const destino = document.querySelector('.navegacion__logo .logo-icono');
    if (!intro || !cuadro) {
      raiz.classList.remove('con-intro');
      avisar();
      return;
    }

    /* ---------- Hacia dónde vuela el logo al final ---------- */
    // se mide justo antes de salir, por si la ventana cambió
    function medirDestino() {
      if (!destino) return;
      const a = cuadro.getBoundingClientRect();
      const b = destino.getBoundingClientRect();
      intro.style.setProperty('--dx', (b.left + b.width / 2 - (a.left + a.width / 2)) + 'px');
      intro.style.setProperty('--dy', (b.top + b.height / 2 - (a.top + a.height / 2)) + 'px');
      intro.style.setProperty('--s', (b.width / a.width).toFixed(3));
    }

    /* ---------- Terminar ---------- */
    let termino = false;
    function terminar() {
      if (termino) return;
      termino = true;
      avisar();
      setTimeout(() => {
        intro.remove();
        raiz.classList.remove('con-intro');
      }, 700);
    }

    // la salida empieza a los 2,6 s (css/intro.css); el pasillo arranca con ella
    const salida = setTimeout(() => {
      medirDestino();
      intro.classList.add('intro--sale');
      terminar();
    }, 2600);

    /* ---------- Saltarla ---------- */
    function saltar() {
      if (termino) return;
      clearTimeout(salida);
      intro.classList.add('intro--saltar');
      terminar();
    }
    ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach((tipo) => {
      addEventListener(tipo, saltar, { once: true, passive: true });
    });
  });
})();
