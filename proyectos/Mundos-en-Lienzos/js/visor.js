'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - El visor de la galería
   Al tocar una foto del muro se abre grande, con su descripción.
   Se pasa a la anterior o la siguiente con las flechas, el teclado o
   deslizando el dedo, y "Cotizar uno así" abre WhatsApp con ese tipo.
   Solo recorre las fotos del grupo que se está viendo (sin las copias del carrusel).
   ========================================================= */

(() => {
  const visor = document.querySelector('.visor');
  if (!visor || typeof visor.showModal !== 'function') return; // sin visor, el enlace va directo a WhatsApp

  const foto = visor.querySelector('.visor__foto');
  const texto = visor.querySelector('.visor__texto');
  const cuenta = visor.querySelector('.visor__cuenta');
  const pedir = visor.querySelector('.visor__pedir');

  let fotos = []; // los enlaces del grupo abierto
  let actual = 0;
  let espera = 0;


  /* ---------- Mostrar una foto ---------- */
  function mostrar(n, conFundido) {
    // hacia qué lado se va: la foto sale por un lado y la nueva entra por el otro
    foto.style.setProperty('--lado', n > actual ? 1 : -1);
    actual = (n + fotos.length) % fotos.length;
    const enlace = fotos[actual];
    const img = enlace.querySelector('img');

    const poner = () => {
      foto.src = img.currentSrc || img.src;
      foto.alt = img.alt;
      texto.textContent = img.alt;
      cuenta.textContent = (actual + 1) + ' de ' + fotos.length;
      pedir.href = enlace.href;
      if (foto.classList.contains('esta-cambiando')) {
        foto.classList.remove('esta-cambiando');
        foto.classList.add('esta-entrando');
        void foto.offsetWidth;
        foto.classList.remove('esta-entrando');
      }
    };

    clearTimeout(espera);
    if (conFundido) {
      foto.classList.add('esta-cambiando');
      espera = setTimeout(poner, 180);
    } else {
      poner();
    }
  }


  /* ---------- Abrir al tocar una foto del muro ---------- */
  document.addEventListener('click', (evento) => {
    const enlace = evento.target.closest('a.muro__item');
    if (!enlace) return;
    evento.preventDefault();
    // Solo las fotos originales del grupo; si tocaron una copia del carrusel, se busca su original
    fotos = [...enlace.closest('.muro').querySelectorAll('a.muro__item:not([data-clon])')];
    const original = fotos.find((foto) => foto.dataset.indice === enlace.dataset.indice) || enlace;
    visor.showModal();
    mostrar(Math.max(0, fotos.indexOf(original)), false);
  });


  /* ---------- Cerrar, anterior y siguiente ---------- */
  // cerrar con un desvanecido corto
  function cerrar() {
    if (visor.classList.contains('esta-cerrando')) return;
    visor.classList.add('esta-cerrando');
    setTimeout(() => {
      visor.classList.remove('esta-cerrando');
      visor.close();
    }, 170);
  }
  visor.querySelector('.visor__boton--cerrar').addEventListener('click', cerrar);
  visor.querySelector('.visor__boton--antes').addEventListener('click', () => mostrar(actual - 1, true));
  visor.querySelector('.visor__boton--despues').addEventListener('click', () => mostrar(actual + 1, true));

  // Tocar el fondo oscuro también cierra
  visor.addEventListener('click', (evento) => {
    if (evento.target === visor) cerrar();
  });

  // Flechas del teclado (Esc ya lo cierra el navegador)
  visor.addEventListener('keydown', (evento) => {
    if (evento.key === 'ArrowLeft') mostrar(actual - 1, true);
    if (evento.key === 'ArrowRight') mostrar(actual + 1, true);
  });


  /* ---------- Deslizar el dedo ---------- */
  // Si el dedo se corre más de 50 px de lado, pasa de foto
  let inicioX = null;
  foto.addEventListener('pointerdown', (evento) => {
    inicioX = evento.clientX;
  });
  foto.addEventListener('pointerup', (evento) => {
    if (inicioX === null) return;
    const corrido = evento.clientX - inicioX;
    inicioX = null;
    if (Math.abs(corrido) < 50) return;
    mostrar(actual + (corrido < 0 ? 1 : -1), true);
  });
})();
