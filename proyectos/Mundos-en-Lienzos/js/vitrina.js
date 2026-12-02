'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Macetas y fundas
   En cada tarjeta, al escoger una opción:
   - Maceta: la maceta dibujada crece o se encoge (data-escala).
   - Funda: el celular muestra otra funda pintada (data-foto) o "Tu idea aquí".
   - En las dos cambian el precio y el mensaje de WhatsApp del botón.
   - Las opciones "Te la cotizo" cambian también la etiqueta del precio (data-etiqueta).
   ========================================================= */

(() => {
  document.querySelectorAll('[data-vitrina]').forEach((tarjeta) => {
    const escena = tarjeta.querySelector('.vitrina__escena');
    const crece = tarjeta.querySelector('.vitrina__crece');
    const arte = tarjeta.querySelector('.vitrina__arte');
    const total = tarjeta.querySelector('[data-total]');
    const etiqueta = tarjeta.querySelector('.vitrina__total span');
    const etiquetaNormal = etiqueta.textContent;
    const botonPedir = tarjeta.querySelector('[data-pedir]');
    const opciones = [...tarjeta.querySelectorAll('input[type="radio"]')];
    let esperaFoto = 0;


    /* ---------- Mostrar la opción escogida ---------- */
    function mostrar(opcion) {
      total.textContent = opcion.dataset.precio;
      etiqueta.textContent = opcion.dataset.etiqueta ?? etiquetaNormal;
      botonPedir.href = 'https://wa.me/573157349489?text=' + opcion.dataset.mensaje;

      // Maceta: tamaño
      if (crece) crece.style.setProperty('--escala', opcion.dataset.escala);

      // Funda: foto de la funda, o el dibujo de "tu idea"
      if (arte) {
        const esIdea = !opcion.dataset.foto;
        escena.classList.toggle('es-idea', esIdea);
        if (esIdea || arte.getAttribute('href') === opcion.dataset.foto) return;
        clearTimeout(esperaFoto);
        escena.classList.add('esta-cambiando');
        esperaFoto = setTimeout(() => {
          arte.setAttribute('href', opcion.dataset.foto);
          escena.classList.remove('esta-cambiando');
        }, 220);
      }
    }

    opciones.forEach((opcion) => {
      opcion.addEventListener('change', () => mostrar(opcion));
    });

    // Las fotos de las fundas se cargan de una vez para que el cambio sea inmediato
    opciones.forEach((opcion) => {
      if (!opcion.dataset.foto) return;
      const precarga = new Image();
      precarga.src = opcion.dataset.foto;
    });

    mostrar(opciones.find((opcion) => opcion.checked));
  });
})();
