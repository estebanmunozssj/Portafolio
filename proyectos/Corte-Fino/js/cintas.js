'use strict';

/* =========================================================
   LAS CINTAS (marquesinas)
   Los mensajes se escriben una sola vez en index.html. Aquí se repiten hasta
   llenar la pantalla, y el movimiento está en css/cintas.css.
   Se detienen al tocarlas o al ponerles el mouse encima
   ========================================================= */

(() => {
    const cintas = [...document.querySelectorAll('.cinta')];
    if (!cintas.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const VELOCIDAD = 55; // Pixeles por segundo

    function llenar(cinta) {
        const [primera, ...copias] = cinta.children;
        copias.forEach((copia) => copia.remove());
        const largo = primera.getBoundingClientRect().width;
        if (!largo) return;
        const cuantas = Math.ceil(cinta.clientWidth / largo) + 1; // Una de más, para que no se vea el hueco
        for (let i = 1; i < cuantas; i += 1) {
            const copia = primera.cloneNode(true);
            copia.setAttribute('aria-hidden', 'true'); // El lector de pantalla la lee una sola vez
            cinta.append(copia);
        }
        cinta.style.setProperty('--vuelta', `${Math.round(primera.offsetWidth / VELOCIDAD)}s`);
    }

    // Solo se mueven cuando están en pantalla
    const vista = new IntersectionObserver((entradas) => {
        entradas.forEach(({ target, isIntersecting }) => target.classList.toggle('esta-andando', isIntersecting));
    }, { rootMargin: '10% 0px' });

    let ancho = 0;
    function preparar() {
        if (window.innerWidth === ancho) return;
        ancho = window.innerWidth;
        cintas.forEach(llenar);
    }

    document.fonts.ready.then(() => {
        preparar();
        window.addEventListener('resize', preparar);
        cintas.forEach((cinta) => {
            vista.observe(cinta);
            cinta.addEventListener('click', () => cinta.classList.toggle('esta-quieta'));
        });
    });
})();
