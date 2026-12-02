'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Sección de Instagram
   Sección de Instagram: cuando el celular entra en pantalla, las fotos de la
   cuadrícula aparecen una a una (el estilo está en css/instagram.css).
   ========================================================= */

(function () {
    const ig = document.querySelector("[data-ig]");
    if (!ig || !("IntersectionObserver" in window)) return;

    ig.querySelectorAll(".ig__post").forEach(function (post, i) {
        post.style.setProperty("--i", i);
    });
    ig.setAttribute("data-ig-listo", "");

    const observador = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (entrada) {
            if (entrada.isIntersecting) {
                ig.classList.add("ig--visible");
                observador.disconnect();
            }
        });
    }, { threshold: 0.25 });

    observador.observe(ig.querySelector(".ig__telefono") || ig);
})();
