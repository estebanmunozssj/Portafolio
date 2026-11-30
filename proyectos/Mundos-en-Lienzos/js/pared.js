'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - La pared de productos
   1. Cada cuadro se cuelga y se mece cuando aparece en pantalla.
   2. Con el mouse, el cuadro se inclina un poquito hacia donde está.
   3. Al tocarlo se voltea y atrás se ven las medidas y los precios.
   El nicho de la maceta solo aparece; su video lo maneja js/videos.js.
   ========================================================= */

(() => {
  const pared = document.querySelector('.pared');
  if (!pared) return;

  const cuadros = [...pared.querySelectorAll('.colgado')];
  const pocoMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


  /* ---------- 1. Colgar cada cuadro al verlo ---------- */
  // "esta-lista" esconde los cuadros; "esta-visible" los cuelga con el balanceo del CSS
  if ('IntersectionObserver' in window && !pocoMovimiento) {
    pared.classList.add('esta-lista');

    const vigilante = new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        entrada.target.classList.add('esta-visible');
        vigilante.unobserve(entrada.target);
      });
    }, { threshold: 0.25 });

    cuadros.forEach((cuadro) => vigilante.observe(cuadro));
  }


  /* ---------- 2. Inclinar con el mouse ---------- */
  // Solo en computador; mueve también el brillo del vidrio
  const conMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  cuadros.forEach((cuadro) => {
    const cuerpo = cuadro.querySelector('.colgado__cuerpo');
    if (!cuerpo) return; // el nicho de la maceta no se inclina ni se voltea

    if (conMouse && !pocoMovimiento) {
      cuerpo.addEventListener('pointermove', (evento) => {
        const caja = cuerpo.getBoundingClientRect();
        const x = (evento.clientX - caja.left) / caja.width - 0.5;
        const y = (evento.clientY - caja.top) / caja.height - 0.5;
        cuerpo.style.setProperty('--ry', (x * 16).toFixed(2) + 'deg');
        cuerpo.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg');
        cuerpo.style.setProperty('--brillo', (28 + (x + 0.5) * 44).toFixed(1) + '%');
      });

      cuerpo.addEventListener('pointerleave', () => {
        cuerpo.style.setProperty('--ry', '0deg');
        cuerpo.style.setProperty('--rx', '0deg');
      });
    }


    /* ---------- 3. Voltear al tocar ---------- */
    // Se voltea uno solo a la vez: al abrir uno, los demás vuelven al frente
    const boton = cuadro.querySelector('.colgado__voltear');

    boton.addEventListener('click', () => {
      const volteado = !cuadro.classList.contains('esta-volteado');
      cuadros.forEach((otro) => {
        const otroBoton = otro.querySelector('.colgado__voltear');
        if (!otroBoton) return;
        otro.classList.remove('esta-volteado');
        otroBoton.setAttribute('aria-pressed', 'false');
      });
      cuadro.classList.toggle('esta-volteado', volteado);
      boton.setAttribute('aria-pressed', String(volteado));
    });
  });
})();
