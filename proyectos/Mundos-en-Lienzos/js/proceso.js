'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Cómo se pide un retrato
   "Cómo se pide un retrato": en celular y tableta (donde los pasos van uno
   debajo del otro) cada escena se anima cuando entra en pantalla.
   En computador la enciende js/capitulos.js con .esta-encendido.
   ========================================================= */

(function () {
    const escenas = document.querySelectorAll("#proceso .escena");
    if (!escenas.length || !("IntersectionObserver" in window)) {
        escenas.forEach(function (e) { e.classList.add("se-ve"); });
        return;
    }

    const observador = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (entrada) {
            // en computador manda capitulos.js: no se marca aquí
            if (entrada.target.closest(".esta-activo")) return;
            if (entrada.isIntersecting) {
                entrada.target.classList.add("se-ve");
                observador.unobserve(entrada.target);
            }
        });
    }, { threshold: 0.4 });

    escenas.forEach(function (escena) { observador.observe(escena); });
})();
