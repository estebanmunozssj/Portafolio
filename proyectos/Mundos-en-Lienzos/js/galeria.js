'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Galería de trabajos por tipo
   Los botones de arriba (Mascotas, Retablos, Adornos...) muestran
   un solo grupo de fotos a la vez. Sin JavaScript se ven todos.
   ========================================================= */

(() => {
  const filtros = document.querySelector('.galeria__filtros');
  if (!filtros) return;

  const botones = [...filtros.querySelectorAll('.galeria__filtro')];
  const grupos = [...document.querySelectorAll('.galeria__grupo')];
  const galeria = filtros.parentElement;


  /* ---------- Mostrar un grupo ---------- */
  // Esconde los demás grupos y marca el botón escogido
  function mostrarGrupo(clave) {
    grupos.forEach((grupo) => {
      grupo.hidden = grupo.dataset.grupo !== clave;
    });
    botones.forEach((boton) => {
      boton.setAttribute('aria-pressed', String(boton.dataset.filtro === clave));
    });

    // En el celular la fila de botones se corre de lado: se centra el botón escogido
    const escogido = botones.find((boton) => boton.dataset.filtro === clave);
    const fila = filtros.getBoundingClientRect();
    const caja = escogido.getBoundingClientRect();
    filtros.scrollTo({ left: filtros.scrollLeft + caja.left - fila.left - (fila.width - caja.width) / 2, behavior: 'smooth' });
  }

  botones.forEach((boton) => {
    boton.addEventListener('click', () => mostrarGrupo(boton.dataset.filtro));
  });


  /* ---------- Enlaces del menú ---------- */
  // Si un enlace lleva a #galeria-macetas, se abre ese grupo y se baja a la galería
  function abrirGrupo(direccion) {
    const grupo = grupos.find((g) => '#' + g.id === direccion);
    if (!grupo) return false;
    mostrarGrupo(grupo.dataset.grupo);
    filtros.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    return true;
  }

  document.addEventListener('click', (evento) => {
    const enlace = evento.target.closest('a[href^="#galeria-"]');
    if (enlace && abrirGrupo(enlace.getAttribute('href'))) evento.preventDefault();
  });

  function abrirDesdeEnlace() {
    abrirGrupo(location.hash);
  }


  /* ---------- Arranque ---------- */
  filtros.hidden = false;
  galeria.classList.add('galeria--filtrada');
  mostrarGrupo(botones[0].dataset.filtro);
  abrirDesdeEnlace();
})();
