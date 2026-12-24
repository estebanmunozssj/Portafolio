'use strict';

/* =========================================================
   CORTES HECHOS EN LA BARBERÍA: prende uno a la vez.
   En celular, el que quede en el centro. En computador, el que toque el mouse.
   Los videos se descargan solo cuando les llega el turno, y pasan una vez
   ========================================================= */

(() => {
    const fila = document.getElementById('motilados');
    if (!fila) return;

    const piezas = [...fila.querySelectorAll('.motilado')];
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let prendida = null;
    let aLaVista = false;

    function reproducir() {
        const video = prendida && prendida.querySelector('video');
        if (!video || !aLaVista || quieto) return;
        if (!video.src) video.src = video.dataset.src;
        video.currentTime = 0;
        video.play().catch(() => { /* El celular ahorra batería: se queda la foto */ });
    }

    function prender(pieza) {
        if (!pieza || pieza === prendida) return;
        if (prendida) {
            prendida.classList.remove('esta-prendido');
            const video = prendida.querySelector('video');
            if (video) video.pause();
        }
        prendida = pieza;
        pieza.classList.add('esta-prendido');
        reproducir();
    }

    // ¿Las tiras no caben? Entonces se pasan con el dedo
    const seDesliza = () => fila.scrollWidth > fila.clientWidth + 4;

    function prenderLaDelCentro() {
        if (!seDesliza()) return;
        const { left, width } = fila.getBoundingClientRect();
        const centro = left + width / 2;
        const lejos = (pieza) => {
            const caja = pieza.getBoundingClientRect();
            return Math.abs(caja.left + caja.width / 2 - centro);
        };
        prender(piezas.reduce((mejor, pieza) => (lejos(pieza) < lejos(mejor) ? pieza : mejor)));
    }

    fila.addEventListener('scroll', prenderLaDelCentro, { passive: true });
    fila.addEventListener('pointerover', (evento) => {
        if (evento.pointerType === 'mouse' && !seDesliza()) prender(evento.target.closest('.motilado'));
    });

    // Con el teclado: flechas a los lados
    fila.addEventListener('keydown', (evento) => {
        const paso = { ArrowRight: 1, ArrowLeft: -1 }[evento.key];
        if (!paso || seDesliza()) return;
        evento.preventDefault();
        prender(piezas[piezas.indexOf(prendida) + paso]);
    });

    // Las fotos de los videos bajan de últimas, para que la portada abra rápido
    window.addEventListener('load', () => {
        fila.querySelectorAll('video').forEach((video) => { video.poster = video.dataset.poster; });
    });

    prender(piezas[1]);
    prenderLaDelCentro();

    new IntersectionObserver(([entrada]) => {
        aLaVista = entrada.isIntersecting;
        const video = prendida.querySelector('video');
        if (aLaVista) reproducir();
        else if (video) video.pause();
    }, { threshold: 0.4 }).observe(fila);
})();
