'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Menú de arriba
   En el celular: el botón de las dos rayitas abre y cierra el menú.
   En el computador: "Productos" muestra su menú al pasar el mouse.
   ========================================================= */

const navegacion = document.querySelector('.navegacion');
const botonMenu = navegacion.querySelector('.navegacion__boton');

// Los dos dibujos del botón: rayitas (cerrado) y X (abierto)
const ICONO_RAYITAS = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const ICONO_CERRAR = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4l10 10M14 4L4 14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';


/* ---------- Abrir y cerrar el menú del celular ---------- */
// "navegacion-fija" en el <body> evita que la página se mueva detrás del menú abierto
function abrirMenu(abierto) {
  navegacion.classList.toggle('esta-abierto', abierto);
  document.body.classList.toggle('navegacion-fija', abierto);
  botonMenu.setAttribute('aria-expanded', String(abierto));
  botonMenu.innerHTML = abierto ? ICONO_CERRAR : ICONO_RAYITAS;
}

botonMenu.addEventListener('click', () => {
  abrirMenu(!navegacion.classList.contains('esta-abierto'));
});

// Al tocar un enlace del menú, se cierra para que se vea la sección
navegacion.addEventListener('click', (evento) => {
  if (navegacion.classList.contains('esta-abierto') && evento.target.closest('a[href]')) abrirMenu(false);
});

// La tecla Esc también lo cierra
document.addEventListener('keydown', (evento) => {
  if (evento.key !== 'Escape') return;
  if (navegacion.classList.contains('esta-abierto')) {
    abrirMenu(false);
    botonMenu.focus();
  } else if (navegacion.contains(document.activeElement)) {
    document.activeElement.blur();
  }
});

// Si la pantalla se agranda (girar la tablet, por ejemplo), el menú del celular se cierra
matchMedia('(min-width: 1024px)').addEventListener('change', (evento) => {
  if (evento.matches) abrirMenu(false);
});


/* ---------- Submenú de "Productos" en el celular ---------- */
// Al lado de "Productos" va una flechita que despliega sus enlaces
navegacion.querySelectorAll('.navegacion__item').forEach((item) => {
  if (!item.querySelector('.navegacion__menu')) return;

  const enlace = item.querySelector('.navegacion__enlace');
  const flechita = document.createElement('button');
  flechita.className = 'navegacion__expandir';
  flechita.type = 'button';
  flechita.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  flechita.setAttribute('aria-label', `Mostrar los enlaces de ${enlace.textContent.trim()}`);
  flechita.setAttribute('aria-expanded', 'false');
  enlace.after(flechita);

  flechita.addEventListener('click', () => {
    const abierto = !item.classList.contains('esta-expandido');
    item.classList.toggle('esta-expandido', abierto);
    flechita.setAttribute('aria-expanded', String(abierto));
  });
});


/* ---------- Menú de "Productos" en el computador ---------- */
// Se abre con una pequeña espera (150 ms) para que no salte si el mouse solo pasa por encima
let esperaMenu = 0;

navegacion.querySelectorAll('.navegacion__item').forEach((item) => {
  const tieneMenu = !!item.querySelector('.navegacion__menu');
  item.addEventListener('pointerenter', () => {
    clearTimeout(esperaMenu);
    if (tieneMenu) esperaMenu = setTimeout(() => navegacion.classList.add('mov-menu-abierto'), 150);
    else navegacion.classList.remove('mov-menu-abierto');
  });
});

navegacion.addEventListener('pointerleave', () => {
  clearTimeout(esperaMenu);
  navegacion.classList.remove('mov-menu-abierto');
});
