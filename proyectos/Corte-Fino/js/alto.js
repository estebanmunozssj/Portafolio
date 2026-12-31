'use strict';

/* =========================================================
   ALTO DE LA PORTADA
   Dentro de Instagram o Facebook, esconder las barras cambia el alto de la página (también el svh),
   y el logo y el título crecían al bajar. Aquí el alto queda fijo desde que se empieza a bajar.
   Solo se vuelve a medir si cambia el ancho: al girar el celular
   ========================================================= */

(() => {
    const portada = document.querySelector('.portada');
    if (!portada || !matchMedia('(pointer: coarse)').matches) return; // En computador no hay barras que se escondan

    let ancho = 0;
    let yaBajo = false;

    function fijar() {
        portada.style.height = ''; // Vuelve al del CSS para medirlo
        portada.style.height = `${portada.getBoundingClientRect().height}px`;
        ancho = window.innerWidth;
    }

    fijar();
    ['touchmove', 'scroll'].forEach((gesto) => {
        window.addEventListener(gesto, () => { yaBajo = true; }, { once: true, passive: true });
    });
    window.addEventListener('resize', () => {
        if (!yaBajo || window.innerWidth !== ancho) fijar();
    });
})();
