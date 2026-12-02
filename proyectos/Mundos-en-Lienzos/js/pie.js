'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Pie de página
   Pie de página: la fila de "Algunos trabajos" se desliza de lado.
   Con el dedo ya funciona sola; aquí se agregan las flechas (en pantallas
   con mouse) y el arrastre con el mouse.
   ========================================================= */

(function () {
    const caja = document.querySelector("[data-pie-galeria]");
    if (!caja) return;
    const fila = caja.querySelector(".pie2__miniaturas");
    const flechas = caja.querySelector(".pie2__flechas");
    const [antes, despues] = caja.querySelectorAll(".pie2__flecha");

    function revisarFlechas() {
        const max = fila.scrollWidth - fila.clientWidth - 2;
        antes.disabled = fila.scrollLeft <= 2;
        despues.disabled = fila.scrollLeft >= max;
        flechas.hidden = max <= 0;
    }

    caja.querySelectorAll(".pie2__flecha").forEach(function (boton) {
        boton.addEventListener("click", function () {
            fila.scrollBy({ left: Number(boton.dataset.dir) * fila.clientWidth * 0.8, behavior: "smooth" });
        });
    });
    fila.addEventListener("scroll", revisarFlechas, { passive: true });
    addEventListener("resize", revisarFlechas);
    revisarFlechas();

    // arrastrar con el mouse (en celular el dedo ya desliza)
    let inicioX = 0, inicioScroll = 0, arrastrando = false, seMovio = false;
    fila.addEventListener("pointerdown", function (e) {
        if (e.pointerType !== "mouse") return;
        arrastrando = true;
        seMovio = false;
        inicioX = e.clientX;
        inicioScroll = fila.scrollLeft;
        fila.classList.add("esta-arrastrando");
    });
    addEventListener("pointermove", function (e) {
        if (!arrastrando) return;
        const dx = e.clientX - inicioX;
        if (Math.abs(dx) > 4) seMovio = true;
        fila.scrollLeft = inicioScroll - dx;
    });
    addEventListener("pointerup", function () {
        if (!arrastrando) return;
        arrastrando = false;
        fila.classList.remove("esta-arrastrando");
    });
    // si arrastró, el clic no lleva a la galería
    fila.addEventListener("click", function (e) {
        if (seMovio) {
            e.preventDefault();
            seMovio = false;
        }
    }, true);
})();
