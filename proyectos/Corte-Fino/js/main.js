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

    // Al llegar a la lista, las tijeras dan un tijeretazo
    const llegada = new IntersectionObserver(([entrada]) => {
        if (!entrada.isIntersecting) return;
        lista.classList.add('llego');
        llegada.disconnect();
    }, { threshold: 0.6 });
    llegada.observe(lista);
})();

/* =========================================================
   ABIERTO O CERRADO: compara la hora de Buga con el horario
   ========================================================= */

(() => {
    const letreros = document.querySelectorAll('[data-estado]'); // En "Dónde estamos"
    const letrero = document.getElementById('letrero'); // El del menú, con su luz
    if (!letreros.length && !letrero) return;

    function escribir(abierto, detalle) {
        const estado = abierto ? 'Abierto' : 'Cerrado';
        letreros.forEach((texto) => { texto.textContent = abierto ? `${estado} ${detalle}` : `${estado}. ${mayuscula(detalle)}`; });
        if (!letrero) return;
        letrero.classList.toggle('esta-prendido', abierto);
        letrero.querySelector('strong').textContent = estado;
        letrero.querySelector('span').textContent = mayuscula(detalle.replace(/ \d+ de \p{L}+/u, '')); // Solo el día: "Abre el viernes a las…"
    }

    const mayuscula = (texto) => texto[0].toUpperCase() + texto.slice(1);

    function revisar() {
        const { dia, minutos } = ahoraEnBuga();
        const hoy = horarioDe(dia);

        if (hoy && minutos >= hoy.abre * 60 && minutos < hoy.cierra * 60) {
            escribir(true, `hasta las ${comoHora(hoy.cierra * 60)}`);
            return;
        }
        if (hoy && minutos < hoy.abre * 60) {
            escribir(false, `abre hoy a las ${comoHora(hoy.abre * 60)}`);
            return;
        }

        // Busca el próximo día que abre
        let proximo = sumarDias(dia, 1);
        while (!horarioDe(proximo)) proximo = sumarDias(proximo, 1);
        const cuando = proximo === sumarDias(dia, 1) ? 'mañana' : `el ${comoFecha(proximo)}`;
        escribir(false, `abre ${cuando} a las ${comoHora(horarioDe(proximo).abre * 60)}`);
    }

    revisar();
    setInterval(revisar, 60 * 1000);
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
