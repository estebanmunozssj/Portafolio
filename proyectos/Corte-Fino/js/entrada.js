'use strict';

/* =========================================================
   LA PERSIANA de la entrada (el movimiento está en css/entrada.css)
   Va en el <head> para decidir antes de que se vea la página. Sale una vez por visita,
   y no sale si la persona pidió menos movimiento o viene directo a una sección
   ========================================================= */

(() => {
    const raiz = document.documentElement;
    const VISTA = 'corte-fino-persiana';

    try {
        if (sessionStorage.getItem(VISTA)) return;
        sessionStorage.setItem(VISTA, 'si');
    } catch {
        return; // Sin permiso para recordar, saldría cada vez
    }
    if (location.hash || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // con-persiana: está en pantalla. persiana-cerrada: todavía no sube, y la portada la espera
    raiz.classList.add('con-persiana', 'persiana-cerrada', 'espera-pintada');

    // El farol prende cuando ya bajó el grafiti. Con mala señal espera máximo segundo y medio
    const prender = () => raiz.classList.remove('espera-pintada');
    const pintada = new Image();
    pintada.src = `img/pintada-${matchMedia('(min-aspect-ratio: 1 / 1)').matches ? 'compu' : 'movil'}.webp`;
    pintada.decode().then(prender, prender);
    setTimeout(prender, 1500);

    const abrir = () => raiz.classList.remove('persiana-cerrada');
    const quitar = () => {
        raiz.classList.remove('con-persiana', 'persiana-cerrada', 'espera-pintada');
        document.removeEventListener('keydown', quitar);
    };

    document.addEventListener('DOMContentLoaded', () => {
        const persiana = document.querySelector('.persiana');
        const lata = document.querySelector('.persiana__lata');
        if (!persiana || !lata) {
            quitar();
            return;
        }
        lata.addEventListener('animationstart', abrir);
        lata.addEventListener('animationend', quitar);
        persiana.addEventListener('click', quitar);
        document.addEventListener('keydown', quitar);
        setTimeout(quitar, 6000); // Por si algo falla, no deja la página tapada
    });
})();
