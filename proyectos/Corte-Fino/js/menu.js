'use strict';

/* =========================================================
   BARRA DE NAVEGACIÓN Y MENÚ
   Aquí solo se ponen y se quitan clases; el movimiento está en css/menu.css
   ========================================================= */

(() => {
    const barra = document.getElementById('encabezado');
    const boton = document.getElementById('boton-menu');
    const menu = document.getElementById('menu');
    const portada = document.querySelector('.portada');
    if (!barra || !boton || !menu || !portada) return;

    /* ===== ABRIR Y CERRAR ===== */

    const detras = document.querySelectorAll('main, .pie'); // Lo que queda tapado por el menú

    function cambiar(abrir) {
        boton.setAttribute('aria-expanded', String(abrir));
        boton.setAttribute('aria-label', abrir ? 'Cerrar menú' : 'Abrir menú');
        document.documentElement.classList.toggle('menu-abierto', abrir);
        menu.inert = !abrir; // "inert": ni el teclado ni el lector de pantalla entran ahí
        detras.forEach((parte) => { parte.inert = abrir; });
    }

    const estaAbierto = () => boton.getAttribute('aria-expanded') === 'true';

    boton.addEventListener('click', () => cambiar(!estaAbierto()));

    // Al escoger una sección se cierra y la página baja hasta allá
    menu.addEventListener('click', (evento) => {
        const enlace = evento.target.closest('a');
        if (!enlace) return;
        // La tecla se queda prendida mientras el menú se cierra: la persona ve qué tocó
        enlace.classList.add('esta-tocada');
        setTimeout(() => enlace.classList.remove('esta-tocada'), 600);
        cambiar(false);
    });

    document.addEventListener('keydown', (evento) => {
        if (evento.key !== 'Escape' || !estaAbierto()) return;
        cambiar(false);
        boton.focus();
    });

    // Si gira el celular o agranda la ventana, los enlaces ya caben en la barra
    matchMedia('(min-width: 64rem)').addEventListener('change', (pantalla) => {
        if (pantalla.matches) cambiar(false);
    });

    /* ===== LA BARRA CAMBIA AL BAJAR ===== */

    // Arriba es transparente y deja ver el pelo; apenas se baja se vuelve negra
    const revisar = () => barra.classList.toggle('esta-abajo', window.scrollY > 24);
    window.addEventListener('scroll', revisar, { passive: true });
    revisar();

    // "Separar cita" entra a la barra cuando el botón grande de la portada ya no se ve
    new IntersectionObserver(([entrada]) => {
        barra.classList.toggle('con-cita', !entrada.isIntersecting && entrada.boundingClientRect.top < 200);
    }, { rootMargin: '-64px 0px 0px 0px' }).observe(portada.querySelector('.portada__botones'));

    /* ===== POSTE DE BARBERÍA =====
       Las rayas siguen lo que baja la página, con un poquito de inercia: al parar, terminan de girar */

    const rayas = document.getElementById('poste-rayas');
    const VUELTA = 20; // Alto de un ciclo de rayas en el dibujo; al repetirse no se nota el salto
    let giro = 0;
    let girando = false;

    function girar() {
        const meta = window.scrollY * 0.16 + VUELTA * 2; // Las dos vueltas de más son el giro de entrada
        giro += (meta - giro) * 0.09;
        rayas.setAttribute('transform', `translate(0 ${(-(giro % VUELTA)).toFixed(2)})`);
        girando = Math.abs(meta - giro) > 0.05;
        if (girando) requestAnimationFrame(girar);
    }

    function empujar() {
        if (girando) return;
        girando = true;
        requestAnimationFrame(girar);
    }

    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.addEventListener('scroll', empujar, { passive: true });
        empujar();
    }

    /* ===== EN QUÉ SECCIÓN VA ===== */

    const enlaces = [...document.querySelectorAll('.nav a')];
    const vigia = new IntersectionObserver((entradas) => {
        entradas.forEach((entrada) => {
            const enlace = enlaces.find((a) => a.hash === `#${entrada.target.id}`);
            if (entrada.isIntersecting) enlace.setAttribute('aria-current', 'true');
            else enlace.removeAttribute('aria-current');
        });
    }, { rootMargin: '-45% 0px -54% 0px' }); // La que cruza la mitad de la pantalla
    enlaces.forEach((enlace) => vigia.observe(document.querySelector(enlace.hash)));
})();
