'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - "Cómo se pide un retrato"
   En el computador: la sección se queda quieta mientras bajas y los 4 pasos
   se van encendiendo uno por uno, con su foto al lado.
   En el celular (o con movimiento reducido): los pasos se ven uno debajo del otro.
   El CSS hace el efecto; aquí solo se dice qué paso está encendido.
   ========================================================= */

const seccion = document.querySelector('[data-momento="capitulos"]');
const pasos = [...seccion.querySelectorAll('.cap__paso')];
const fotosPasos = pasos.map((paso) => paso.querySelector('.cap__visual'));
const marcoFotos = seccion.querySelector('.cap__visuales');
const casaDeCadaFoto = fotosPasos.map((foto) => foto.parentElement); // para devolverlas a su paso

// Cada párrafo va dentro de un <span> para que el CSS lo pueda abrir y cerrar suave
pasos.forEach((paso) => {
  const parrafo = paso.querySelector('p');
  const envoltura = document.createElement('span');
  envoltura.className = 'cap__p-dentro';
  while (parrafo.firstChild) envoltura.append(parrafo.firstChild);
  parrafo.append(envoltura);
});

// El efecto solo cabe en pantallas anchas y altas, y sin "reducir movimiento"
const cabeElEfecto = () =>
  matchMedia('(min-width: 1024px)').matches &&
  innerHeight >= 640 &&
  !matchMedia('(prefers-reduced-motion: reduce)').matches;

let activo = false;
let pasoActual = -1;

function encenderPaso(n) {
  if (n === pasoActual) return;
  pasoActual = n;
  pasos.forEach((paso, i) => paso.classList.toggle('esta-encendido', i === n));
  fotosPasos.forEach((foto, i) => {
    foto.classList.toggle('esta-encendido', i === n);
    foto.classList.toggle('ya-paso', i < n);
  });
}

// Cuánto se ha bajado dentro de la sección (0 = arriba, 1 = abajo) → qué paso toca
function alBajar() {
  if (!activo) return;
  const caja = seccion.getBoundingClientRect();
  let avance = -caja.top / Math.max(1, caja.height - innerHeight);
  avance = Math.min(1, Math.max(0, avance));
  encenderPaso(Math.min(pasos.length - 1, Math.floor(avance * pasos.length)));
}

// Se calcula una sola vez por cuadro de pantalla, aunque el scroll avise muchas veces
let cuadroPendiente = 0;
function pedirCuadro() {
  if (cuadroPendiente) return;
  cuadroPendiente = requestAnimationFrame(() => {
    cuadroPendiente = 0;
    alBajar();
  });
}

function activar() {
  if (activo) return;
  activo = true;
  seccion.classList.add('esta-activo');
  fotosPasos.forEach((foto) => marcoFotos.append(foto)); // las 4 fotos van al marco de al lado
  encenderPaso(0);
  addEventListener('scroll', pedirCuadro, { passive: true });
  pedirCuadro();
}

function desactivar() {
  if (!activo) return;
  activo = false;
  seccion.classList.remove('esta-activo');
  removeEventListener('scroll', pedirCuadro);
  fotosPasos.forEach((foto, i) => {
    casaDeCadaFoto[i].append(foto); // cada foto vuelve debajo de su paso
    foto.classList.remove('esta-encendido', 'ya-paso');
  });
  pasos.forEach((paso) => paso.classList.remove('esta-encendido'));
  pasoActual = -1;
}

function revisarTamano() {
  if (cabeElEfecto()) activar();
  else desactivar();
}

// Al cambiar el tamaño de la ventana se revisa otra vez (con 120 ms de espera)
let esperaTamano = 0;
addEventListener('resize', () => {
  clearTimeout(esperaTamano);
  esperaTamano = setTimeout(() => {
    revisarTamano();
    pedirCuadro();
  }, 120);
});
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', revisarTamano);
revisarTamano();
