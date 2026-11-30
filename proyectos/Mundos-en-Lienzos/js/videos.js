'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Videos de los trabajos
   Los videos no traen sonido y solo se reproducen cuando se ven en
   pantalla; al salir se pausan para no gastar datos ni batería.
   Si la persona pidió menos movimiento, se queda la foto de portada.
   ========================================================= */

(() => {
  const videos = document.querySelectorAll('[data-video]');
  if (!videos.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const vigilante = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      const video = entrada.target;
      if (entrada.isIntersecting) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, { threshold: 0.4 });

  videos.forEach((video) => vigilante.observe(video));
})();
