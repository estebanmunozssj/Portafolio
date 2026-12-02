'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Cuadrito del menú
   Le dice al caballete del menú cuánto se ha bajado por la página:
   --p va de 0 (arriba) a 1 (al final). El dibujo lo hace css/cuadrito.css.
   ========================================================= */

(() => {
  const cuadrito = document.querySelector('.cuadrito');
  if (!cuadrito) return;

  let pendiente = 0;
  function pintar() {
    pendiente = 0;
    const recorrido = document.documentElement.scrollHeight - innerHeight;
    const p = recorrido > 0 ? Math.min(1, Math.max(0, scrollY / recorrido)) : 0;
    cuadrito.style.setProperty('--p', p.toFixed(3));
  }

  // un cálculo por cuadro de pantalla, aunque el scroll mande muchos avisos
  function pedirPintar() {
    if (!pendiente) pendiente = requestAnimationFrame(pintar);
  }

  addEventListener('scroll', pedirPintar, { passive: true });
  addEventListener('resize', pedirPintar);
  pintar();
})();
