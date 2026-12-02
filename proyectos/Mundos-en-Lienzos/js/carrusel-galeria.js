'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Carrusel de la galería
   Cada fila de fotos (.muro) se mueve sola y despacio hacia la izquierda,
   y al llegar al final vuelve a empezar sin que se note (las fotos se
   repiten con copias que el lector de pantalla no lee).
   Se detiene mientras alguien la toca, pasa el mouse, la arrastra,
   cuando el visor está abierto o cuando la fila no se ve en pantalla.
   Con "reducir movimiento" no se mueve sola, pero se puede deslizar.
   ========================================================= */

(() => {
  const filas = [...document.querySelectorAll('.galeria__grupo .muro')];
  if (!filas.length) return;

  const pocoMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const VELOCIDAD = window.innerWidth < 640 ? 22 : 32; // píxeles por segundo
  const ESPERA_AL_SOLTAR = 2500; // ms quieto después de que alguien la mueve
  const visor = document.querySelector('.visor');

  const FLECHA_ANTES = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M11 3L5 9l6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const FLECHA_DESPUES = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M7 3l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';


  filas.forEach((fila) => {
    const originales = [...fila.children];
    originales.forEach((item, i) => { item.dataset.indice = i; });


    /* ---------- Copias para que la vuelta no se note ---------- */
    // Se repite la fila hasta que sea más ancha que la pantalla, y después una vez más.
    // Así siempre hay fotos a la derecha mientras se mueve.
    // Las copias se preparan dentro de un <template> (ahí no se descarga nada) y se
    // pegan como texto: con cloneNode el navegador bajaba de una vez todas las fotos
    // copiadas, sin esperar a que se vieran, y la página cargaba unos 3 MB de más.
    const plantilla = document.createElement('template');
    plantilla.innerHTML = originales.map((item) => item.outerHTML).join('');
    [...plantilla.content.children].forEach((clon) => {
      clon.dataset.clon = '';
      clon.setAttribute('aria-hidden', 'true');
      if (clon.matches('a')) clon.tabIndex = -1;
      clon.querySelectorAll('video').forEach((video) => video.removeAttribute('data-video'));
    });
    const copiaHTML = plantilla.innerHTML;
    function copiar() {
      fila.insertAdjacentHTML('beforeend', copiaHTML);
    }

    // Ancho aproximado de una vuelta, con la altura de la fila y la forma de cada foto
    const alto = parseFloat(getComputedStyle(fila).getPropertyValue('--alto-fila')) || 300;
    const anchoVuelta = originales.reduce((suma, item) => {
      const img = item.querySelector('img');
      const forma = img ? img.getAttribute('width') / img.getAttribute('height') : 9 / 16;
      return suma + alto * forma + 14;
    }, 0);
    const vueltasBase = Math.max(1, Math.ceil(window.innerWidth / anchoVuelta));
    for (let i = 1; i < vueltasBase * 2; i++) copiar();

    // Dónde empieza la segunda vuelta: al llegar ahí se regresa al principio
    const primeraCopia = () => fila.children[originales.length * vueltasBase];
    const vuelta = () => primeraCopia().offsetLeft - fila.children[0].offsetLeft;


    /* ---------- Moverse sola ---------- */
    let quietoHasta = 0;
    let encima = false;
    let enPantalla = false;
    let posicion = 0; // con decimales, porque scrollLeft solo guarda enteros
    let anterior = 0;

    function cuadro(ahora) {
      const pasado = anterior ? Math.min(64, ahora - anterior) : 0;
      anterior = ahora;
      const sePuedeMover = !pocoMovimiento && enPantalla && !encima && ahora > quietoHasta
        && fila.offsetParent !== null && !(visor && visor.open);
      if (sePuedeMover) {
        posicion += VELOCIDAD * pasado / 1000;
        if (posicion >= vuelta()) posicion -= vuelta();
        fila.scrollLeft = posicion;
      } else {
        posicion = fila.scrollLeft;
      }
      requestAnimationFrame(cuadro);
    }
    requestAnimationFrame(cuadro);

    function quedarseQuieto() {
      quietoHasta = performance.now() + ESPERA_AL_SOLTAR;
    }

    // Si alguien la corre a mano hasta un borde, también da la vuelta
    fila.addEventListener('scroll', () => {
      if (fila.scrollLeft <= 0) fila.scrollLeft += vuelta();
      else if (fila.scrollLeft >= vuelta() * 2) fila.scrollLeft -= vuelta();
    }, { passive: true });

    fila.addEventListener('pointerenter', (evento) => { if (evento.pointerType === 'mouse') encima = true; });
    fila.addEventListener('pointerleave', () => { encima = false; quedarseQuieto(); });
    fila.addEventListener('touchstart', quedarseQuieto, { passive: true });
    fila.addEventListener('wheel', quedarseQuieto, { passive: true });

    new IntersectionObserver((entradas) => {
      enPantalla = entradas[0].isIntersecting;
    }).observe(fila);


    /* ---------- Arrastrar con el mouse ---------- */
    // Si se arrastró más de 6 px, el clic de soltar no abre la foto
    let inicioX = null;
    let inicioScroll = 0;
    let arrastro = false;

    fila.addEventListener('pointerdown', (evento) => {
      if (evento.pointerType !== 'mouse' || evento.button !== 0) return;
      inicioX = evento.clientX;
      inicioScroll = fila.scrollLeft;
      arrastro = false;
    });

    window.addEventListener('pointermove', (evento) => {
      if (inicioX === null) return;
      const corrido = evento.clientX - inicioX;
      if (Math.abs(corrido) > 6) {
        arrastro = true;
        fila.classList.add('esta-arrastrando');
      }
      if (arrastro) fila.scrollLeft = inicioScroll - corrido;
    });

    window.addEventListener('pointerup', () => {
      if (inicioX === null) return;
      inicioX = null;
      fila.classList.remove('esta-arrastrando');
      quedarseQuieto();
    });

    fila.addEventListener('click', (evento) => {
      if (!arrastro) return;
      evento.preventDefault();
      evento.stopPropagation();
      arrastro = false;
    }, true);


    /* ---------- Flechas (en computador) ---------- */
    function crearFlecha(clase, etiqueta, dibujo, sentido) {
      const flecha = document.createElement('button');
      flecha.type = 'button';
      flecha.className = 'carrusel__flecha ' + clase;
      flecha.setAttribute('aria-label', etiqueta);
      flecha.innerHTML = dibujo;
      flecha.addEventListener('click', () => {
        quedarseQuieto();
        fila.scrollBy({ left: sentido * fila.clientWidth * 0.6, behavior: 'smooth' });
      });
      fila.parentElement.append(flecha);
    }

    crearFlecha('carrusel__flecha--antes', 'Ver fotos anteriores', FLECHA_ANTES, -1);
    crearFlecha('carrusel__flecha--despues', 'Ver más fotos', FLECHA_DESPUES, 1);
  });
})();
