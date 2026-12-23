'use strict';

/* =========================================================
   DESTELLOS DE DIAMANTE EN BOTONES Y TÍTULOS
   - Nunca brillan dos cosas a la vez: la luz va pasando de una pieza a otra
   - En los títulos sale justo en la punta de una letra (la busca js/relieve.js)
   - En los botones sale en el filo de arriba o en una letra, y también al pasar el mouse
   - Al llegar a un título, la luz lo recorre una sola vez de izquierda a derecha
   ========================================================= */

(() => {
    const PIEZAS = 'h1, h2, .tecla, .precio, .boton:not(.boton--borde), .letrero strong';
    const DESCANSO = [1500, 2900]; // Milisegundos entre un destello y otro
    const NITIDEZ = 2;             // Para encontrar bien las puntas, la letra se dibuja al doble

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const papel = document.createElement('canvas');
    const pincel = papel.getContext('2d', { willReadFrequently: true });
    const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];
    const puntasDe = new Map(); // Lo ya calculado: palabra + letra -> puntas

    /* ===== DÓNDE ===== */

    // Las puntas de una palabra, medidas desde su esquina de arriba a la izquierda
    function puntasDePalabra(palabra, estilo) {
        const letra = `${estilo.fontWeight} ${parseFloat(estilo.fontSize) * NITIDEZ}px ${estilo.fontFamily}`;
        const clave = palabra + letra;
        if (puntasDe.has(clave)) return puntasDe.get(clave);

        pincel.font = letra;
        const medida = pincel.measureText(palabra);
        papel.width = Math.ceil(medida.width) + 8;
        papel.height = Math.ceil(medida.fontBoundingBoxAscent + medida.fontBoundingBoxDescent);
        pincel.font = letra; // Al cambiar el tamaño del papel se borra
        pincel.fillText(palabra, 0, medida.fontBoundingBoxAscent);

        const pixeles = pincel.getImageData(0, 0, papel.width, papel.height).data;
        const silueta = new Float32Array(papel.width * papel.height);
        for (let i = 0; i < silueta.length; i += 1) silueta[i] = pixeles[i * 4 + 3] / 255;
        const puntas = buscarPuntas(silueta, papel.width, papel.height, 5)
            .map(({ x, y }) => ({ x: x / NITIDEZ, y: y / NITIDEZ }));
        puntasDe.set(clave, puntas);
        return puntas;
    }

    // Todas las puntas de un título, en pixeles de la pantalla
    function puntasDeTexto(elemento) {
        const estilo = getComputedStyle(elemento);
        const textos = document.createTreeWalker(elemento, NodeFilter.SHOW_TEXT);
        const puntas = [];
        while (textos.nextNode()) {
            const nodo = textos.currentNode;
            for (const { 0: palabra, index } of nodo.data.matchAll(/\p{L}{2,}/gu)) {
                const rango = document.createRange();
                rango.setStart(nodo, index);
                rango.setEnd(nodo, index + palabra.length);
                const caja = rango.getBoundingClientRect();
                puntasDePalabra(palabra, estilo).forEach((p) => puntas.push({ x: caja.left + p.x, y: caja.top + p.y }));
            }
        }
        return puntas;
    }

    function puntoDe(pieza) {
        const esBoton = pieza.matches('.tecla, .precio, .boton');
        const nombre = pieza.querySelector('.tecla__nombre, .precio__nombre');
        if (esBoton && (!nombre || Math.random() < 0.55)) {
            // En el filo de luz del borde de arriba, cerca de una esquina
            const caja = pieza.getBoundingClientRect();
            return { x: caja.left + caja.width * azar([0, 0.08, 0.9, 1]), y: caja.top };
        }
        return azar(puntasDeTexto(nombre || pieza));
    }

    /* ===== PRENDER ===== */

    // ¿La letra es oscura? Entonces el fondo es claro, y ahí un diamante no brilla: parece una mancha
    function fondoClaro(pieza) {
        if (pieza.matches('.tecla, .precio, .boton')) return false;
        const [r, g, b] = getComputedStyle(pieza).color.match(/[\d.]+/g).map(Number);
        return r + g + b < 300;
    }

    function prender(pieza, punto, tamano) {
        if (!punto) return;
        if (getComputedStyle(pieza).position === 'static') pieza.classList.add('lleva-destello');
        const caja = pieza.getBoundingClientRect();
        const estrella = document.createElement('i');
        estrella.className = 'destello';
        estrella.setAttribute('aria-hidden', 'true');
        estrella.style.left = `${punto.x - caja.left - pieza.clientLeft}px`;
        estrella.style.top = `${punto.y - caja.top - pieza.clientTop}px`;
        estrella.style.setProperty('--tamano', `${tamano}rem`);
        estrella.addEventListener('animationend', () => estrella.remove());
        pieza.append(estrella);
    }

    /* ===== CUÁNDO ===== */

    function seVe(pieza) {
        if (pieza.closest('[inert]')) return false;
        if (document.documentElement.classList.contains('menu-abierto') && !pieza.closest('.menu')) return false;
        const caja = pieza.getBoundingClientRect();
        return caja.width > 0 && caja.top > 70 && caja.bottom < window.innerHeight
            && getComputedStyle(pieza).visibility === 'visible' && !fondoClaro(pieza);
    }

    let anterior = null;
    let ocupadoHasta = 0;

    function turno() {
        setTimeout(turno, DESCANSO[0] + Math.random() * (DESCANSO[1] - DESCANSO[0]));
        if (document.hidden || performance.now() < ocupadoHasta) return;
        const visibles = [...document.querySelectorAll(PIEZAS)].filter(seVe);
        const pieza = azar(visibles.length > 1 ? visibles.filter((p) => p !== anterior) : visibles);
        if (!pieza) return;
        anterior = pieza;
        prender(pieza, puntoDe(pieza), 2.2 + Math.random() * 1.1);
    }

    // La primera vez que se llega a un título, la luz lo recorre
    const llegadas = new IntersectionObserver((entradas) => {
        entradas.forEach(({ isIntersecting, target }) => {
            if (!isIntersecting) return;
            llegadas.unobserve(target);
            if (fondoClaro(target)) return;
            const puntas = puntasDeTexto(target).sort((a, b) => a.x - b.x);
            const tres = [0.1, 0.5, 0.9].map((parte) => puntas[Math.floor(parte * puntas.length)]);
            const inicio = target.getBoundingClientRect();
            ocupadoHasta = performance.now() + 1500;
            tres.forEach((punto, i) => setTimeout(() => {
                if (!punto) return;
                const ahora = target.getBoundingClientRect(); // La página pudo seguir bajando
                prender(target, { x: punto.x + ahora.left - inicio.left, y: punto.y + ahora.top - inicio.top }, 2.4 + i * 0.4);
            }, 150 + i * 230));
        });
    }, { threshold: 1, rootMargin: '0px 0px -12% 0px' });

    // Con mouse: el botón responde con un destello en la esquina
    document.addEventListener('pointerover', (evento) => {
        if (evento.pointerType !== 'mouse') return;
        const boton = evento.target.closest('.tecla, .precio, .boton:not(.boton--borde)');
        if (!boton || boton.contains(evento.relatedTarget)) return;
        const caja = boton.getBoundingClientRect();
        ocupadoHasta = performance.now() + 1200;
        prender(boton, { x: caja.right, y: caja.top }, 3);
    });

    document.fonts.ready.then(() => {
        document.querySelectorAll('h2').forEach((titulo) => llegadas.observe(titulo));
        setTimeout(turno, 2600); // Primero termina la entrada de la portada
    });
})();
