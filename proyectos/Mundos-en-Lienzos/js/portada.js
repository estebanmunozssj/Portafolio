'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Entrada de la portada
   Al abrir la página: el título sube suave, después el texto y los botones,
   uno detrás de otro. Dura poco más de un segundo.
   Mientras entra, la portada tiene la clase "esta-entrando"; al terminar, "ya-entro".
   Si la persona pidió "reducir movimiento", aparece quieta ("esta-quieto").
   ========================================================= */

const portada = document.querySelector('.portada[data-entrada]');
const raiz = document.documentElement;
const CURVA = 'cubic-bezier(.22, 1, .36, 1)'; // arranca rápido y frena suave

function terminar(quieta) {
  if (quieta) portada.classList.add('esta-quieto');
  portada.classList.remove('esta-entrando');
  portada.classList.add('ya-entro');
}

function entrar() {
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // sin la marca de entrada.js, con movimiento reducido o si ya bajaron: sin animación
  if (!raiz.classList.contains('mov-entrada') || reducir || portada.getBoundingClientRect().bottom < 0) {
    terminar(true);
    return;
  }
  // si la página tardó (entrada.js ya puso "mov-entrada-lista"), solo se espera a que termine el CSS
  if (raiz.classList.contains('mov-entrada-lista')) {
    setTimeout(() => terminar(false), 1150);
    return;
  }

  const titulo = portada.querySelector('h1');
  // lo que entra después del título: el texto y cada botón por separado
  const despues = [portada.querySelector('.portada__resumen'), ...portada.querySelectorAll('.boton-fila > *')].filter(Boolean);
  const animaciones = [];

  portada.classList.add('esta-entrando');

  // 1. El título: sube 0,35 letras y aparece
  animaciones.push(titulo.animate(
    [{ transform: 'translateY(.35em)', opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: 700, delay: 80, easing: CURVA, fill: 'both' }
  ));

  // 2. El texto y los botones: cada uno 60 ms después del anterior
  despues.forEach((el, n) => {
    const tiempo = { duration: 520, delay: 300 + n * 60, easing: CURVA, fill: 'both' };
    animaciones.push(el.animate([{ opacity: 0 }, { opacity: 1 }], tiempo));
    animaciones.push(el.animate([{ transform: 'translateY(12px)' }, { transform: 'none' }], { ...tiempo, composite: 'add' }));
  });

  // Al terminar (mínimo 1,15 s, máximo 2,4 s por si algo se traba) se quitan las animaciones
  let listo = false;
  const finalizar = () => {
    if (listo) return;
    listo = true;
    animaciones.forEach((a) => a.cancel());
    terminar(false);
  };
  const minimo = new Promise((ok) => setTimeout(ok, 1150));
  Promise.all([minimo, ...animaciones.map((a) => a.finished)]).then(finalizar, finalizar);
  setTimeout(finalizar, 2400);
}

// Se espera la fuente del título (máximo 250 ms) para que no cambie de forma mientras entra
const fuenteLista = Promise.race([document.fonts.ready, new Promise((ok) => setTimeout(ok, 250))]);
if (portada) fuenteLista.then(entrar);
