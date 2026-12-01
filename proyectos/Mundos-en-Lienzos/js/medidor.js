'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - ¿De qué tamaño lo quieres?
   Al escoger material y tamaño:
   1. Se muestran solo los tamaños de ese material.
   2. El cuadro de la escena cambia a la medida real, al material y a una pieza
      de verdad de ese tamaño (data-foto); los retablos chicos son redondos.
   3. Cambian el precio, lo escogido y el mensaje de WhatsApp del botón.
   ========================================================= */

(() => {
  const medidor = document.querySelector('[data-medidor]');
  if (!medidor) return;

  const escena = medidor.querySelector('.medidor__escena');
  const cuadro = medidor.querySelector('.medidor__cuadro');
  const cotaAncho = medidor.querySelector('.medidor__cota--ancho');
  const cotaAlto = medidor.querySelector('.medidor__cota--alto');
  const foto = medidor.querySelector('.medidor__foto');
  const precio = medidor.querySelector('[data-total]');
  const elegido = medidor.querySelector('[data-elegido]');
  const botonPedir = medidor.querySelector('[data-pedir]');
  const materiales = [...medidor.querySelectorAll('input[name="material"]')];
  const tallas = [...medidor.querySelectorAll('input[name="talla"]')];

  // 30,5 se escribe con coma, como en Colombia
  const conComa = (numero) => String(numero).replace('.', ',');

  // la mitad del precio, con puntos de miles: "$70.000" → "$35.000"
  const separas = medidor.querySelector('[data-separas]');
  const mitad = (texto) => '$' + (Number(texto.replace(/\D/g, '')) / 2).toLocaleString('es-CO');


  // Las fotos de todos los tamaños se cargan de una vez, para que el cambio sea inmediato
  tallas.forEach((talla) => {
    const precarga = new Image();
    precarga.src = talla.dataset.foto;
  });


  /* ---------- Cambiar la pieza del cuadro ---------- */
  // Se desvanece, cambia la foto y vuelve a aparecer
  let esperaFoto = 0;
  function cambiarFoto(talla) {
    if (foto.getAttribute('src') === talla.dataset.foto) return;
    clearTimeout(esperaFoto);
    cuadro.classList.add('esta-cambiando');
    esperaFoto = setTimeout(() => {
      foto.src = talla.dataset.foto;
      cuadro.classList.toggle('medidor__cuadro--redondo', 'redondo' in talla.dataset);
      cuadro.classList.remove('esta-cambiando');
    }, 220);
  }


  /* ---------- 2 y 3. Mostrar el tamaño escogido ---------- */
  function mostrarTalla(talla) {
    const caja = talla.closest('.talla');
    const material = caja.dataset.material === 'lienzo' ? 'Lienzo' : 'Retablo';
    const nombre = caja.querySelector('.talla__nombre').textContent.toLowerCase();
    const medida = caja.querySelector('.talla__medida').textContent;
    elegido.textContent = material + ' ' + nombre + ' · ' + medida;
    cambiarFoto(talla);
    escena.style.setProperty('--ancho', talla.dataset.ancho);
    escena.style.setProperty('--alto', talla.dataset.alto);
    cotaAncho.textContent = conComa(talla.dataset.ancho) + ' cm';
    cotaAlto.textContent = conComa(talla.dataset.alto) + ' cm';
    precio.textContent = talla.dataset.precio;
    if (separas) separas.textContent = mitad(talla.dataset.precio);
    botonPedir.href = 'https://wa.me/573157349489?text=' + talla.dataset.mensaje;
  }


  /* ---------- 1. Cambiar de material ---------- */
  // Esconde los tamaños del otro material y deja escogido el mediano
  function mostrarMaterial(material) {
    tallas.forEach((talla) => {
      talla.closest('.talla').hidden = talla.closest('.talla').dataset.material !== material;
    });
    cuadro.classList.toggle('medidor__cuadro--lienzo', material === 'lienzo');
    cuadro.classList.toggle('medidor__cuadro--retablo', material === 'retablo');

    const mediano = tallas.find((talla) => talla.value === material + '-m');
    mediano.checked = true;
    mostrarTalla(mediano);
  }

  materiales.forEach((opcion) => {
    opcion.addEventListener('change', () => mostrarMaterial(opcion.value));
  });

  tallas.forEach((talla) => {
    talla.addEventListener('change', () => mostrarTalla(talla));
  });


  /* ---------- Arranque ---------- */
  mostrarMaterial(materiales.find((opcion) => opcion.checked).value);
})();
