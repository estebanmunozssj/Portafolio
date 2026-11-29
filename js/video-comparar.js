'use strict';

/* ===== VIDEO DEL COMPARATIVO (sección Servicios) =====
   El video arranca solo cuando aparece en pantalla y se pausa cuando la persona sigue bajando.
   Primero intenta sonar. Los navegadores no dejan que una página suene sola hasta que la persona
   toca algo en ella: si no lo deja, el video sigue en silencio y sale el botón "Toque para escuchar".
   Además, el primer toque en cualquier parte de la página le pone el sonido. */
(() => {
  const video = document.querySelector('.comparar-video');
  const boton = document.querySelector('.boton-sonido');
  if (!video || !boton) return;

  // Con "reducir movimiento" el video no arranca solo: espera a que toquen el botón
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = false;
  // true solo cuando lo silenció el navegador (no la persona con los controles del video)
  let silenciadoPorNavegador = false;

  // El botón se ve mientras el video está sin sonido (o quieto, si reduce movimiento)
  function actualizarBoton() {
    boton.hidden = !(video.muted || (reducir && video.paused));
  }

  // Intenta reproducir con sonido; si el navegador no deja, sigue en silencio
  async function reproducir() {
    video.muted = false;
    try {
      await video.play();
      silenciadoPorNavegador = false;
    } catch (error) {
      video.muted = true;
      silenciadoPorNavegador = true;
      video.play().catch(() => {});
    }
    actualizarBoton();
  }

  // Pone el sonido (botón o primer toque en la página)
  function activarSonido() {
    silenciadoPorNavegador = false;
    video.muted = false;
    if (video.paused) video.play().catch(() => {});
    actualizarBoton();
  }

  boton.addEventListener('click', activarSonido);

  // Primer toque en cualquier parte: si el video se ve en silencio porque el navegador lo frenó, le pone sonido
  document.addEventListener('pointerdown', (evento) => {
    if (evento.target.closest('.boton-sonido')) return; // el botón ya lo hace solo
    if (visible && silenciadoPorNavegador) activarSonido();
  });

  // Arranca al verse (más de la mitad en pantalla) y se pausa al salir
  const observador = new IntersectionObserver(([entrada]) => {
    visible = entrada.isIntersecting;
    if (visible && !reducir && video.paused && !video.ended) reproducir();
    if (!visible && !video.paused) video.pause();
  }, { threshold: 0.6 });
  observador.observe(video);

  video.addEventListener('volumechange', actualizarBoton);
  video.addEventListener('play', actualizarBoton);
  video.addEventListener('pause', actualizarBoton);
  actualizarBoton();
})();
