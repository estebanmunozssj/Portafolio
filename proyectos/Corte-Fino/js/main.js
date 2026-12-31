'use strict';

/* =========================================================
   PRECIOS: arma la lista con los servicios de datos.js.
   Cada renglón lleva a la página de la cita con ese servicio ya escogido
   ========================================================= */

(() => {
    const lista = document.getElementById('lista-precios');
    if (!lista) return;

    const SVG = 'http://www.w3.org/2000/svg';

    lista.replaceChildren(...SERVICIOS.map((servicio) => {
        const renglon = document.createElement('li');
        const enlace = document.createElement('a');
        const nombre = document.createElement('span');
        const precio = document.createElement('span');
        const dibujo = document.createElementNS(SVG, 'svg');
        const pieza = document.createElementNS(SVG, 'use');

        enlace.className = 'precio';
        enlace.href = `cita.html?servicio=${servicio.id}`;
        nombre.className = 'precio__nombre';
        nombre.textContent = servicio.nombre;
        precio.className = 'precio__valor';
        precio.textContent = enPesos(servicio.precio);

        // El dibujo está en index.html, en "DIBUJOS DE LOS SERVICIOS"
        dibujo.setAttribute('class', 'precio__dibujo');
        dibujo.setAttribute('viewBox', '0 0 96 96');
        dibujo.setAttribute('aria-hidden', 'true');
        pieza.setAttribute('href', `#icono-${servicio.id}`);
        dibujo.append(pieza);

        enlace.append(dibujo, nombre, precio);
        renglon.append(enlace);
        return renglon;
    }));

    const llegada = new IntersectionObserver(([entrada]) => {
        if (!entrada.isIntersecting) return;
        lista.classList.add('llego');
        llegada.disconnect();
    }, { threshold: 0.6 });
    llegada.observe(lista);
})();

/* =========================================================
   EL MAPA: la primera vez que se llega, la luz recorre la calle y cae el pin
   ========================================================= */

(() => {
    const mapa = document.getElementById('mapa');
    if (!mapa || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    mapa.classList.add('espera-mapa');
    const llegada = new IntersectionObserver(([entrada]) => {
        if (!entrada.isIntersecting) return;
        mapa.classList.replace('espera-mapa', 'llego');
        llegada.disconnect();
    }, { threshold: 0.45 });
    llegada.observe(mapa);
})();
