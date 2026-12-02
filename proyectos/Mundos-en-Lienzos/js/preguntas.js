'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Preguntas
   Preguntas: botones para ver solo las de un tema (precios, diseño, tiempo y
   pago). Sin JavaScript los botones no aparecen y se ven todas las preguntas.
   ========================================================= */

(function () {
    const filtros = document.querySelector("[data-filtros-preguntas]");
    if (!filtros) return;
    const botones = filtros.querySelectorAll(".preguntas-filtro");
    const preguntas = document.querySelectorAll(".pregunta[data-tema]");

    filtros.hidden = false;

    botones.forEach(function (boton) {
        boton.addEventListener("click", function () {
            const tema = boton.dataset.tema;
            botones.forEach(function (b) {
                b.setAttribute("aria-pressed", String(b === boton));
            });
            let primera = true;
            preguntas.forEach(function (pregunta) {
                const se_ve = tema === "todas" || pregunta.dataset.tema === tema;
                pregunta.hidden = !se_ve;
                // al cambiar de tema, se abre la primera pregunta de ese tema
                if (tema !== "todas") {
                    pregunta.open = se_ve && primera;
                    if (se_ve) primera = false;
                }
            });
        });
    });
})();
