'use strict';

/* =========================================================
   LA PERSIANA de la entrada (el movimiento está en css/entrada.css)
   Va en el <head> para decidir antes de que se vea la página. Sale una vez por visita,
   y no sale si la persona pidió menos movimiento o viene directo a una sección
   ========================================================= */

(() => {
    const raiz = document.documentElement;
    const VISTA = 'corte-fino-persiana';
    const GESTOS = ['keydown', 'wheel', 'touchmove']; // Con cualquiera de estos la persiana sube de una vez
    const TIEMPO_GRAFITI = 2600; // Lo que se ve el grafiti antes de subir, en milisegundos
    const TOPE = 4500;          // Lo máximo que espera la persiana cuando la señal o el celular son lentos

    try {
        if (sessionStorage.getItem(VISTA)) return;
        sessionStorage.setItem(VISTA, 'si');
    } catch {
        return; // Sin permiso para recordar, saldría cada vez
    }
    if (location.hash || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // con-persiana: está en pantalla. persiana-cerrada: todavía no sube, y la portada la espera
    raiz.classList.add('con-persiana', 'persiana-cerrada');
    const esperar = (tiempo) => new Promise((seguir) => { setTimeout(seguir, tiempo); });

    const tope = esperar(TOPE); // Cuenta desde que abre la página

    // La persiana se ve de una, y el grafiti se pinta apenas baja la imagen
    const pintada = new Image();
    pintada.src = `img/pintada-${matchMedia('(orientation: landscape)').matches ? 'compu' : 'movil'}.webp`;
    const grafiti = pintada.decode().then(() => {
        raiz.classList.add('con-pintada');
        return esperar(TIEMPO_GRAFITI);
    }).catch(() => { /* Sin imagen sube la lata sola */ });

    // js/pelo.js avisa cuando la portada ya está dibujada: así la persiana no destapa una página a medias
    const portada = new Promise((lista) => { document.addEventListener('portada-lista', lista, { once: true }); });

    const subir = () => {
        if (!raiz.classList.contains('con-persiana')) return; // Ya la saltaron
        raiz.classList.remove('persiana-cerrada');
        raiz.classList.add('persiana-sube');
    };
    const quitar = () => {
        raiz.classList.remove('con-persiana', 'persiana-cerrada', 'persiana-sube', 'con-pintada');
        GESTOS.forEach((gesto) => document.removeEventListener(gesto, subir));
    };

    // Sube cuando el grafiti ya se vio y la portada está lista. Con mala señal no espera más del tope.
    // No aguarda a que bajen los demás archivos de la página
    Promise.race([Promise.all([grafiti, portada]), tope]).then(subir);

    document.addEventListener('animationend', (evento) => {
        if (evento.animationName === 'subir-persiana') quitar();
    });
    document.addEventListener('click', (evento) => {
        if (evento.target.closest('.persiana')) subir();
    });
    GESTOS.forEach((gesto) => document.addEventListener(gesto, subir, { passive: true }));
    setTimeout(quitar, 8000); // Por si algo falla, no deja la página tapada
})();
