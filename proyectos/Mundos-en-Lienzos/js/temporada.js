'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Temporada de Navidad
   1. La sección se muestra solo entre las fechas de data-desde y data-hasta
      (mes-día). Así el próximo año vuelve a salir sola.
   2. Cuenta cuántos días faltan para Navidad.
   ========================================================= */

(() => {
  const hoy = new Date();


  /* ---------- 1. Mostrar solo en temporada ---------- */
  // "11-01" a "01-06" cruza el año: cuenta si es después del 1 de nov o antes del 6 de ene
  function numeroDelDia(mes, dia) {
    return mes * 100 + dia;
  }

  document.querySelectorAll('[data-temporada]').forEach((seccion) => {
    const [mesDesde, diaDesde] = seccion.dataset.desde.split('-').map(Number);
    const [mesHasta, diaHasta] = seccion.dataset.hasta.split('-').map(Number);
    const desde = numeroDelDia(mesDesde, diaDesde);
    const hasta = numeroDelDia(mesHasta, diaHasta);
    const ahora = numeroDelDia(hoy.getMonth() + 1, hoy.getDate());

    const enTemporada = desde <= hasta
      ? ahora >= desde && ahora <= hasta
      : ahora >= desde || ahora <= hasta;

    seccion.hidden = !enTemporada;
  });


  /* ---------- 2. Días que faltan para Navidad ---------- */
  /* ---------- 3. Calendario de diciembre ----------
     Los días que ya pasaron quedan tachados, el de hoy brilla y el 24 es la estrella. */
  const adviento = document.querySelector('[data-adviento]');
  if (adviento) {
    const esDiciembre = hoy.getMonth() === 11;
    const diaHoy = hoy.getDate();
    adviento.querySelectorAll('li').forEach((li) => {
      const dia = Number(li.dataset.dia);
      if (!esDiciembre) return; // en noviembre todos los días están por venir
      li.classList.toggle('ya-paso', dia < diaHoy);
      li.classList.toggle('es-hoy', dia === diaHoy);
    });
  }

  const cuenta = document.querySelector('[data-cuenta-navidad]');
  if (!cuenta) return;

  const navidad = new Date(hoy.getFullYear(), 11, 25);
  const inicioDeHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const faltan = Math.round((navidad - inicioDeHoy) / 86400000);

  if (faltan > 1) {
    cuenta.innerHTML = 'Faltan <b>' + faltan + '</b> días para Navidad.';
  } else if (faltan === 1) {
    cuenta.innerHTML = '¡Mañana es Navidad!';
  }
  // después del 25 no se muestra la cuenta, solo el aviso
})();
