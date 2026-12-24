'use strict';

/* =========================================================
   ASÍ SEPARA SU CUPO: la tijera corta el camino entre los pasos a medida que se baja.
   Sin este archivo, o con menos movimiento, todo sale cortado y prendido
   ========================================================= */

(() => {
    const recorrido = document.getElementById('recorrido');
    if (!recorrido || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const cortado = recorrido.querySelector('.camino__cortado');
    const tijera = recorrido.querySelector('.camino__tijera');
    const pasos = [...recorrido.querySelectorAll('.paso')];
    const acostado = matchMedia('(min-width: 64rem)'); // En computador el camino va de izquierda a derecha
    const TIJERETAZO = 90; // Cada cuántos pixeles de camino abre y cierra

    let avance = 0; // De 0 (nada cortado) a 1 (todo)
    let pedido = null;
    let largo = 1;
    let inicios = []; // Dónde empieza cada paso en el camino

    // Se mide una sola vez y no en cada cuadro, que es lo que traba el celular
    function medir() {
        const caja = recorrido.getBoundingClientRect();
        largo = acostado.matches ? caja.width : caja.height;
        inicios = pasos.map((paso) => {
            const lugar = paso.getBoundingClientRect();
            return acostado.matches ? lugar.left - caja.left : lugar.top - caja.top;
        });
    }

    // Hasta dónde debe ir la tijera según lo que se ha bajado
    function meta() {
        const { top } = recorrido.getBoundingClientRect();
        const alto = window.innerHeight;
        const parte = acostado.matches ? (alto * 0.85 - top) / (alto * 0.5) : (alto * 0.62 - top) / largo;
        return Math.min(1, Math.max(0, parte));
    }

    function pintar() {
        const vuelta = Math.abs(Math.cos((avance * largo * Math.PI) / TIJERETAZO));
        const eje = acostado.matches ? 'X' : 'Y';
        cortado.style.transform = `scale${eje}(${avance.toFixed(4)})`;
        tijera.style.transform = `translate${eje}(${(avance * 100).toFixed(2)}%)`;
        tijera.style.setProperty('--abertura', `${(5 + vuelta * 18).toFixed(1)}deg`);
        pasos.forEach((paso, i) => paso.classList.toggle('esta-prendido', avance * largo >= inicios[i] + 24));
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
    new ResizeObserver(() => {
        medir();
        pintar();
        pedir();
    }).observe(recorrido);

    // Solo trabaja cuando la sección está en pantalla
    new IntersectionObserver(([entrada]) => {
        window[entrada.isIntersecting ? 'addEventListener' : 'removeEventListener']('scroll', pedir, { passive: true });
        pedir();
    }).observe(recorrido);
})();
