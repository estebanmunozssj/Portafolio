'use strict';

/* =========================================================
   LA PERSIANA: así se abre la barbería al entrar a la página.
   Corre antes de que se dibuje la página (por eso va en el <head>) y solo decide si sale:
   una vez por visita, y nunca a quien pidió menos movimiento o viene a una sección.
   El movimiento está en css/entrada.css. Si algo falla, la página se ve sin persiana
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
    raiz.classList.add('con-persiana', 'persiana-cerrada');

    const abrir = () => raiz.classList.remove('persiana-cerrada');
    const quitar = () => {
        raiz.classList.remove('con-persiana', 'persiana-cerrada');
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
        persiana.addEventListener('click', quitar); // Un toque o una tecla la salta
        document.addEventListener('keydown', quitar);
        setTimeout(quitar, 6000); // Por si acaso: nunca deja la página tapada
    });
})();
