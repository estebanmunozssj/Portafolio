'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Invitación a "Prueba con tu foto"
   La tarjeta que está debajo de la pared lleva a "Arma tu pedido"
   y abre de una vez la galería del celular para escoger la foto.
   Si esa parte no está lista (pedido.js la deja escondida), solo baja.
   ========================================================= */

(() => {
  const invitacion = document.querySelector('[data-probar-foto]');
  const subir = document.querySelector('.pedido__subir');
  const archivo = document.querySelector('.pedido__archivo');
  if (!invitacion || !subir || !archivo) return;

  invitacion.addEventListener('click', (evento) => {
    if (subir.hidden) return;
    evento.preventDefault();
    subir.scrollIntoView({ behavior: 'smooth', block: 'center' });
    // se abre en el mismo toque: los navegadores solo dejan abrir la galería así
    archivo.click();
  });
})();
