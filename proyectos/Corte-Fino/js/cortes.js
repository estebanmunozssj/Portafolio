'use strict';

/* =========================================================
   CORTES HECHOS EN LA BARBERÍA: prende uno a la vez.
   En celular, el que quede en el centro. En computador, el que toque el mouse.
   Cada video va encima de su foto y solo se ve cuando ya tiene imagen: mientras carga queda la foto.
   Se descargan el que está prendido y el que sigue, y pasan una vez
   ========================================================= */

(() => {
    const fila = document.getElementById('motilados');
    if (!fila) return;

    const piezas = [...fila.querySelectorAll('.motilado')];
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let prendida = null;
    let aLaVista = false;

    function descargar(pieza) {
        const video = pieza && pieza.querySelector('video');
        if (!video || video.src) return;
        video.preload = 'auto';
        video.src = video.dataset.src;
    }

    // Destapa el video cuando ya hay un cuadro pintado. Antes de eso el iPhone muestra negro
    function mostrarConImagen(pieza, video) {
        const mostrar = () => {
            if (pieza === prendida && !video.paused) pieza.classList.add('con-video');
        };
        if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(mostrar);
        else video.addEventListener('timeupdate', mostrar, { once: true });
    }

    function reproducir() {
        const video = prendida && prendida.querySelector('video');
        if (!aLaVista || quieto) return;
        descargar(prendida);
        const ahorraDatos = navigator.connection && navigator.connection.saveData;
        if (!ahorraDatos) descargar(piezas[piezas.indexOf(prendida) + 1]);
        if (!video) return;
        video.currentTime = 0;
        mostrarConImagen(prendida, video);
        video.play().catch(() => { /* El celular ahorra batería: se queda la foto */ });
    }

    function prender(pieza) {
        if (!pieza || pieza === prendida) return;
        if (prendida) {
            prendida.classList.remove('esta-prendido', 'con-video');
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

    // Las fotos bajan todas apenas abre la página, antes de que las pasen con el dedo, y de últimas para que la portada abra rápido
    window.addEventListener('load', () => {
        fila.querySelectorAll('img').forEach((foto) => { foto.loading = 'eager'; });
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
