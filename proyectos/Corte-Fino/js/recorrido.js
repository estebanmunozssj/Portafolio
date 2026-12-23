'use strict';

/* =========================================================
   ASÍ SEPARA SU CUPO: la tijera corta el camino entre los pasos
   - Avanza con el dedo o el mouse: si uno sube, se devuelve
   - Cada paso se prende cuando la tijera llega a él
   - Sin este archivo, o con menos movimiento, todo sale cortado y prendido
   ========================================================= */

(() => {
    const recorrido = document.getElementById('recorrido');
    if (!recorrido || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const pasos = [...recorrido.querySelectorAll('.paso')];
    const acostado = matchMedia('(min-width: 64rem)'); // En computador el camino va de izquierda a derecha
    const TIJERETAZO = 90; // Cada cuántos pixeles de camino abre y cierra

    let avance = 0; // De 0 (nada cortado) a 1 (todo)
    let pedido = null;

    // Hasta dónde debe ir la tijera según lo que se ha bajado
    function meta() {
        const caja = recorrido.getBoundingClientRect();
        const alto = window.innerHeight;
        const parte = acostado.matches
            ? (alto * 0.85 - caja.top) / (alto * 0.5)
            : (alto * 0.62 - caja.top) / caja.height;
        return Math.min(1, Math.max(0, parte));
    }

    function pintar() {
        const caja = recorrido.getBoundingClientRect();
        const largo = acostado.matches ? caja.width : caja.height;
        const vuelta = Math.abs(Math.cos((avance * largo * Math.PI) / TIJERETAZO));
        recorrido.style.setProperty('--avance', avance.toFixed(4));
        recorrido.style.setProperty('--abertura', `${(5 + vuelta * 18).toFixed(1)}deg`);
        pasos.forEach((paso) => {
            const lugar = paso.getBoundingClientRect();
            const inicio = acostado.matches ? lugar.left - caja.left : lugar.top - caja.top;
            paso.classList.toggle('esta-prendido', avance * largo >= inicio + 24);
        });
    }

    // Persigue la meta con suavidad y se detiene cuando llega
    function mover() {
        const falta = meta() - avance;
        avance = Math.abs(falta) < 0.001 ? avance + falta : avance + falta * 0.14;
        pintar();
        pedido = falta === 0 ? null : requestAnimationFrame(mover);
    }

    function pedir() {
        if (pedido === null) pedido = requestAnimationFrame(mover);
    }

    recorrido.classList.add('con-tijera');
    pintar();

    // Solo trabaja cuando la sección está en pantalla
    new IntersectionObserver(([entrada]) => {
        const accion = entrada.isIntersecting ? 'addEventListener' : 'removeEventListener';
        window[accion]('scroll', pedir, { passive: true });
        window[accion]('resize', pedir);
        pedir();
    }).observe(recorrido);
})();
