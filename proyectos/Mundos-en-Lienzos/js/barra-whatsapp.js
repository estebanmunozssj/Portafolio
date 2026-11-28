'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Barra de WhatsApp en el celular
   La barra de abajo ("Pedir por WhatsApp") aparece cuando la persona ya pasó
   el botón de la portada (con el pasillo de museo, desde el inicio), y se esconde si en pantalla hay otro botón igual
   (para no repetir el mismo botón dos veces). En el computador el CSS la oculta.
   ========================================================= */

const barra = document.querySelector('body > .barra-acciones');
// con el pasillo de museo como portada no hay botón que esperar: la barra se ve desde el inicio
// (en el pasillo el botón del título se esconde en el celular y la ficha queda encima de la barra)
const botonPortada = document.querySelector('.portada .boton--principal');

// data-bar lo lee el CSS: "shown" la muestra, "hidden" la esconde.
// "inert" evita que se pueda tocar o enfocar mientras está escondida.
function mostrarBarra(mostrar) {
  const estado = mostrar ? 'shown' : 'hidden';
  if (barra.dataset.bar === estado) return;
  barra.dataset.bar = estado;
  barra.inert = !mostrar;
}

// Botones de la página que hacen lo mismo que los de la barra (mismo enlace o mismo texto)
const texto = (el) => el.textContent.replace(/\s+/g, ' ').trim().toLowerCase();
const enlacesBarra = [...barra.querySelectorAll('a[href]')];
const destinos = new Set(enlacesBarra.map((a) => a.href));
const textos = new Set(enlacesBarra.map(texto));
const gemelos = [...document.querySelectorAll('a[href], button')]
  .filter((el) => !barra.contains(el) && (destinos.has(el.href) || textos.has(texto(el))));

let yaPasoPortada = !botonPortada;
const gemelosEnPantalla = new Set();

function actualizar() {
  const mostrar = yaPasoPortada && gemelosEnPantalla.size === 0;
  // si alguien está usando la barra con el teclado, no se la quitamos de las manos
  if (!mostrar && barra.contains(document.activeElement)) return;
  mostrarBarra(mostrar);
}

// ¿El botón de la portada ya quedó arriba, fuera de la pantalla?
const vigilarPortada = new IntersectionObserver((entradas) => {
  for (const e of entradas) yaPasoPortada = !e.isIntersecting && e.boundingClientRect.top < 0;
  actualizar();
});
if (botonPortada) vigilarPortada.observe(botonPortada);

// ¿Hay un botón gemelo visible? (64 px de margen abajo, lo que ocupa la barra)
const vigilarGemelos = new IntersectionObserver((entradas) => {
  for (const e of entradas) {
    if (e.isIntersecting) gemelosEnPantalla.add(e.target);
    else gemelosEnPantalla.delete(e.target);
  }
  actualizar();
}, { rootMargin: '0px 0px -64px 0px' });
gemelos.forEach((boton) => vigilarGemelos.observe(boton));

barra.addEventListener('focusout', () => setTimeout(actualizar));
mostrarBarra(false);
