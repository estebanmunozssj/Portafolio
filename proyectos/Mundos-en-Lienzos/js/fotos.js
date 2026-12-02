'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - La foto que hace que se parezca
   Sección "La foto que hace que se parezca": cuando la cámara entra en
   pantalla, las etiquetas de ✓ aparecen una a una y la cámara "toma" la foto
   (el estilo está en css/fotos.css).
   ========================================================= */

(function () {
    const seccion = document.querySelector("[data-fotos]");
    if (!seccion || !("IntersectionObserver" in window)) return;

    seccion.setAttribute("data-fotos-listo", "");

    const observador = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (entrada) {
            if (entrada.isIntersecting) {
                seccion.classList.add("fotos--visible");
                observador.disconnect();
            }
        });
    }, { threshold: 0.35 });

    observador.observe(seccion.querySelector(".camara") || seccion);
})();
