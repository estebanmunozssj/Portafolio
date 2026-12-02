'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Recorrido al bajar
   Bajar por la página se siente como caminar por la exposición:
   1. Los enlaces del menú bajan suave hasta su sección.
   2. Los títulos de cada sección suben uno tras otro al llegar.
   3. Las tarjetas (preguntas, consejos, reseñas, precios…) aparecen en tandas.
   4. Las filas de la galería se destapan como cuando se quita la tela de un cuadro.
   5. Las fotos de Dahiana se "pegan" como polaroids, y algunas piezas flotan
      a otra velocidad para dar profundidad.
   6. Las cintas corren más rápido y las tiras de fotos se ladean según
      qué tan rápido se baje.
   Todo usa GSAP + ScrollTrigger (js/vendor). Con "reducir movimiento" no se
   mueve nada: solo queda el salto normal de los enlaces.
   ========================================================= */

(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const todos = (selector) => gsap.utils.toArray(selector);


  /* ---------- 1. Enlaces del menú: bajan suave ---------- */
  // Los de la galería (#galeria-…) los maneja js/galeria.js porque abren un grupo.
  // No se usa el "smooth" del navegador porque mientras baja cargan fotos, la página
  // cambia de alto y se quedaba a mitad de camino: aquí el destino se mide en cada cuadro.
  let viaje = null;
  const pararViaje = () => viaje && viaje.kill();
  ['wheel', 'touchstart', 'keydown'].forEach((tipo) => addEventListener(tipo, pararViaje, { passive: true }));

  function viajarA(seccion, esInicio) {
    pararViaje();
    const desde = scrollY;
    const hasta = () => esInicio ? 0 : seccion.getBoundingClientRect().top + scrollY;
    const distancia = Math.abs(hasta() - desde);
    const avance = { p: 0 };
    viaje = gsap.to(avance, {
      p: 1,
      duration: gsap.utils.clamp(.7, 1.6, distancia / 4000),   // más lejos, un poco más de tiempo
      ease: 'power3.inOut',
      onUpdate: () => scrollTo(0, desde + (hasta() - desde) * avance.p),
    });
  }

  document.addEventListener('click', (evento) => {
    const enlace = evento.target.closest('a[href^="#"]');
    if (!enlace || quieto || evento.defaultPrevented) return;
    const destino = enlace.getAttribute('href');
    if (destino.length < 2 || destino.startsWith('#galeria-')) return;
    const seccion = document.querySelector(destino);
    if (!seccion) return;
    evento.preventDefault();
    viajarA(seccion, destino === '#inicio');
    history.pushState(null, '', destino);
    // el foco va a la sección para que el teclado y el lector de pantalla sigan ahí
    if (!seccion.hasAttribute('tabindex')) seccion.setAttribute('tabindex', '-1');
    seccion.focus({ preventScroll: true });
  });

  if (quieto) return;


  /* ---------- Ritmo general ---------- */
  // Cambie estos números para que todo sea más lento o más rápido
  // Lo que espera su turno se esconde solo con opacity (no con visibility): así el lector de
  // pantalla sigue encontrando los títulos y textos aunque la persona no haya bajado hasta ahí.
  const RITMO = {
    subir: 36,          // px que sube cada cosa al aparecer
    duracion: .9,       // segundos que tarda en aparecer
    entre: .09,         // segundos entre una y la siguiente
    curva: 'power3.out',
  };

  // "top 85%": empieza cuando la parte de arriba asoma por el último 15 % de la pantalla
  const alLlegar = (extra) => Object.assign({ start: 'top 85%', once: true }, extra);


  /* ---------- 2. Títulos de sección ---------- */
  // Etiqueta, título y bajada entran juntos, de una sola vez, apenas asoman
  // (sin escalonar: si una parte llega después, el título se ve como cortado)
  // Se toma cada <h2> (menos el de la portada) con lo que tiene al lado: etiqueta,
  // bajada, enlace y botón. Las listas y tarjetas de al lado van en el punto 3.
  const TEXTOS = 'p, h2, .enlace, .boton, .artista__datos, .artista__firma';
  todos('main h2, footer .pedido-zona h2').forEach((titulo) => {
    if (titulo.closest('.pasillo')) return;
    const bloque = titulo.parentElement;
    const partes = [...bloque.children].filter((parte) => parte.matches(TEXTOS));
    // en "Reseñas" el enlace va al otro lado del título
    const fila = bloque.closest('.seccion-titulo--fila');
    if (fila) partes.push(...fila.querySelectorAll(':scope > .enlace'));
    partes.forEach((parte) => parte.classList.add('r-aparece'));
    gsap.fromTo(partes,
      { opacity: 0, '--r-y': '20px' },
      {
        opacity: 1, '--r-y': '0px',
        duration: .7, ease: 'power2.out',
        scrollTrigger: alLlegar({ trigger: titulo, start: 'top 92%' }),
      });
  });


  /* ---------- 3. Tarjetas en tandas ---------- */
  // Las que llegan juntas a la pantalla aparecen una tras otra
  const tarjetas = todos([
    '.pruebas__frase', '.probar',
    '.talla', '.material', '.extra', '.mini-resena',
    '.vitrina__tarjeta',
    '.galeria__filtros',
    '.opinion',
    '.consejos > li',
    '.preguntas-filtro', '.pregunta',
    '.pedido__grupo',
    '.pie2__columna', '.pie2__contacto > *',
  ].join(','));
  tarjetas.forEach((tarjeta) => tarjeta.classList.add('r-aparece'));
  gsap.set(tarjetas, { opacity: 0, '--r-y': RITMO.subir + 'px' });
  ScrollTrigger.batch(tarjetas, {
    start: 'top 90%',
    once: true,
    interval: .12,
    batchMax: 6,
    onEnter: (tanda) => gsap.to(tanda, {
      opacity: 1, '--r-y': '0px',
      duration: RITMO.duracion, stagger: RITMO.entre, ease: RITMO.curva, overwrite: true,
    }),
  });


  /* ---------- 4. Galería: cada fila se destapa ---------- */
  // Como quitar la tela de un cuadro: se descubre de abajo hacia arriba
  todos('#trabajos .muro').forEach((fila) => {
    fila.classList.add('r-destapa');
    gsap.fromTo(fila,
      { '--r-tapa': '100%' },
      {
        '--r-tapa': '0%', duration: 1.3, ease: 'power2.inOut',
        scrollTrigger: alLlegar({ trigger: fila, start: 'top 80%' }),
        // al terminar se quita el recorte para no cortar sombras ni flechas
        onComplete: () => fila.classList.remove('r-destapa'),
      });
  });

  // Las fotos de "Y también pinto…" igual, cada una en su marco
  todos('.extra__foto').forEach((foto) => {
    foto.classList.add('r-destapa');
    foto.style.setProperty('--r-radio', getComputedStyle(foto).borderRadius.split(' ')[0] || '0px');
    gsap.fromTo(foto,
      { '--r-tapa': '100%' },
      {
        '--r-tapa': '0%', duration: 1.1, ease: 'power2.inOut',
        scrollTrigger: alLlegar({ trigger: foto }),
        onComplete: () => foto.classList.remove('r-destapa'),
      });
  });


  /* ---------- 5. Polaroids de la artista y profundidad ---------- */
  const collage = document.querySelector('.artista__collage');
  if (collage) {
    // la grande primero y las pequeñas después, como si las fueran pegando
    const fotos = todos('.artista__foto');
    fotos.forEach((foto) => foto.classList.add('r-pega'));
    gsap.fromTo(fotos,
      { opacity: 0, '--r-escala': 1.18, '--r-giro': (i) => (i % 2 ? 7 : -7) + 'deg' },
      {
        opacity: 1, '--r-escala': 1, '--r-giro': '0deg',
        duration: .8, stagger: .14, ease: 'back.out(1.6)',
        scrollTrigger: alLlegar({ trigger: collage, start: 'top 75%' }),
      });
  }

  // Cada pieza flota a su velocidad mientras se baja (número = px que se mueve en todo el tramo;
  // negativo = sube más rápido que la página, positivo = se queda atrás)
  const PROFUNDIDAD = [
    ['.artista__foto--2', -70],
    ['.artista__foto--3', 50],
    ['.artista__foto--4', -40],
    ['.artista__mancha--1', 90],
    ['.artista__mancha--2', -90],
    ['.artista__garabato', -60],
    ['.opinion__frase', -26],
    ['.temporada__bokeh', 80],
    ['.temporada__adornos', -30],
    ['.vitrina__polaroid', -40],
  ];
  const celular = matchMedia('(max-width: 767px)').matches;
  PROFUNDIDAD.forEach(([selector, px]) => {
    todos(selector).forEach((pieza) => {
      pieza.classList.add('r-flota');
      const recorrido = celular ? px * .5 : px;   // en el celular la mitad, para no marear
      gsap.fromTo(pieza,
        { '--r-sube': -recorrido / 2 + 'px' },
        {
          '--r-sube': recorrido / 2 + 'px', ease: 'none',
          scrollTrigger: { trigger: pieza.closest('section, .tira') || pieza, start: 'top bottom', end: 'bottom top', scrub: .6 },
        });
    });
  });


  /* ---------- 6. Cintas y tiras según la velocidad ---------- */
  // Las cintas son animaciones del CSS (css/cintas.css): aquí solo se les sube el ritmo.
  const cintas = todos('.cinta__recorrido, .cinta-pintada__recorrido, .tira__recorrido')
    .map((cinta) => cinta.getAnimations()[0])
    .filter(Boolean);
  const tiras = todos('.tira');
  const empuje = { ritmo: 1, ladeo: 0 };
  const aplicar = () => {
    cintas.forEach((animacion) => { animacion.playbackRate = empuje.ritmo; });
    tiras.forEach((tira) => tira.style.setProperty('--r-ladeo', empuje.ladeo + 'deg'));
  };
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (st) => {
      const velocidad = st.getVelocity();               // px por segundo, negativo al subir
      const fuerza = gsap.utils.clamp(0, 1, Math.abs(velocidad) / 3000);
      // hasta 14 veces más rápido; al subir, las cintas corren al revés
      empuje.ritmo = Math.sign(velocidad || 1) * (1 + fuerza * 13);
      empuje.ladeo = gsap.utils.clamp(-1.2, 1.2, -velocidad / 2500);
      aplicar();
      // cuando se deja de bajar, todo vuelve despacio a su ritmo normal
      gsap.to(empuje, { ritmo: 1, ladeo: 0, duration: 1.2, ease: 'power2.out', overwrite: true, onUpdate: aplicar });
    },
  });


  /* ---------- Volver a medir ---------- */
  // Cuando algo cambia de alto (fotos que cargan, filtros de la galería, preguntas
  // abiertas, letras), las posiciones de arriba se vuelven a calcular
  let espera = 0;
  const remedir = () => {
    clearTimeout(espera);
    espera = setTimeout(() => ScrollTrigger.refresh(), 250);
  };
  addEventListener('load', remedir);
  document.fonts?.ready.then(remedir);
  document.addEventListener('toggle', remedir, true);
  document.addEventListener('click', (evento) => {
    if (evento.target.closest('.galeria__filtro, .preguntas-filtro, .medidor, .vitrina')) remedir();
  });
})();
