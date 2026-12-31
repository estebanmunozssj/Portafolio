'use strict';

/* ===== COTIZAR EN 3 TOQUES ===== */
/* Arma el mensaje de WhatsApp con lo que la persona va tocando. No guarda ni envía nada:
   el mensaje solo sale cuando la persona lo manda desde su WhatsApp.
   Sin JavaScript no se ven las opciones y el botón abre WhatsApp con un mensaje normal. */

(() => {
  const caja = document.querySelector('.cotizar');
  if (!caja) return;

  const boton = caja.querySelector('.cotizar-enviar');
  const vista = caja.querySelector('.cotizar-mensaje');
  const base = boton.href.split('?')[0];
  const elegidos = (nombre) => [...caja.querySelectorAll(`[name="${nombre}"]:checked`)].map((c) => c.value);

  const armar = () => {
    const [negocio] = elegidos('negocio');
    const necesita = elegidos('necesita');
    const [presupuesto] = elegidos('presupuesto');

    const renglones = ['Hola Esteban, quiero una página para mi negocio.'];
    if (negocio) renglones.push(`Negocio: ${negocio}`);
    if (necesita.length) renglones.push(`Necesito: ${necesita.join(', ')}`);
    if (presupuesto) renglones.push(`Presupuesto: ${presupuesto}`);
    renglones.push('¿Qué me recomiendas?');

    const mensaje = renglones.join('\n');
    vista.textContent = mensaje;
    boton.href = `${base}?text=${encodeURIComponent(mensaje)}`;
  };

  caja.addEventListener('change', armar);
  caja.querySelectorAll('[hidden]').forEach((parte) => { parte.hidden = false; });
  armar(); // el navegador puede recordar lo que se había tocado antes
})();
