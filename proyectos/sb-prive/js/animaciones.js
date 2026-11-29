'use strict';

/* =========================================================
   ANIMACIONES CON GSAP + ScrollTrigger (el inicio y la página de cada perfume)
   Igual que en Piamonte: si GSAP no carga, la página se ve normal, solo que sin efectos.
   Se cargan después de main.js, cuando "Elige por tipo" ya tiene sus precios.

   Un solo lenguaje para todo el inicio: "las luces de la vitrina se encienden".
   Pasa UNA sola vez por sección, cuando llega a la pantalla, y después todo queda quieto.
   ========================================================= */

(function () {
  if (!window.gsap || !window.ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- La animación, escrita una vez y usada en varias secciones ---------- */
  // Por cada elemento de la lista, en orden:
  //   1. se dibuja la línea de arriba, de izquierda a derecha (como una luz que se prende)
  //   2. el título sube un poco y aparece
  //   3. el texto aparece (desde abajo, o desde la izquierda si desdeIzquierda es true)
  //   4. si tiene ícono, el ícono se dibuja solo, trazo por trazo, al mismo tiempo que la línea
  // Devuelve la línea de tiempo, para poder terminarla de golpe si la persona pausa el movimiento
  function encenderLuces(opciones) {
    const elementos = gsap.utils.toArray(opciones.elementos);
    if (!elementos.length) return null;

    const titulos = elementos.map(function (el) { return el.querySelector(opciones.titulo); }).filter(Boolean);
    const textos = elementos.map(function (el) { return el.querySelector(opciones.texto); }).filter(Boolean);
    const iconos = opciones.icono
      ? elementos.map(function (el) { return el.querySelector(opciones.icono); }).filter(Boolean)
      : [];
    iconos.forEach(prepararTrazo);
    const desplazamiento = opciones.desdeIzquierda ? { x: -10 } : { y: 12 };

    // Estado inicial (solo con GSAP: sin él, todo se ve completo desde el principio)
    gsap.set(elementos, { '--trazo': 0 });
    gsap.set(titulos, { autoAlpha: 0, y: 18 });
    gsap.set(textos, Object.assign({ autoAlpha: 0 }, desplazamiento));

    const luces = gsap.timeline({
      scrollTrigger: { trigger: opciones.contenedor, start: 'top 80%', once: true },
      defaults: { ease: 'power3.out' }
    });

    elementos.forEach(function (el, i) {
      const empieza = i * 0.18; // cada elemento arranca un poco después del anterior
      luces.to(el, { '--trazo': 1, duration: 0.6, ease: 'power2.inOut' }, empieza);
      const titulo = el.querySelector(opciones.titulo);
      const texto = el.querySelector(opciones.texto);
      if (titulo) luces.to(titulo, { autoAlpha: 1, y: 0, duration: 0.6 }, empieza + 0.2);
      if (texto) luces.to(texto, { autoAlpha: 1, x: 0, y: 0, duration: 0.5 }, empieza + 0.35);
      const icono = opciones.icono && el.querySelector(opciones.icono);
      if (icono) luces.to(icono.querySelectorAll('[data-largo]'), { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut', stagger: 0.08, clearProps: 'strokeDasharray,strokeDashoffset' }, empieza + 0.1);
    });
    return luces;
  }

  /* ---------- Íconos que se dibujan solos ----------
     Truco clásico de SVG: la línea de cada trazo se vuelve un "guion" tan largo como el trazo entero,
     y se corre hasta esconderlo (strokeDashoffset). Al devolverlo a 0, el trazo se va dibujando */
  function prepararTrazo(icono) {
    icono.querySelectorAll('path, rect, circle').forEach(function (trazo) {
      const largo = Math.ceil(trazo.getTotalLength());
      trazo.dataset.largo = largo;
      gsap.set(trazo, { strokeDasharray: largo, strokeDashoffset: largo });
    });
  }

  /* ---------- El kit que se abre ----------
     Los tres decants suben uno tras otro, como si salieran del estuche, y aparecen con un fundido.
     GSAP respeta la inclinación que les da el CSS a los de los lados */
  function abrirKit() {
    const decants = gsap.utils.toArray('.kit__trio img');
    if (!decants.length) return null;
    gsap.set(decants, { y: 28, autoAlpha: 0 });
    return gsap.timeline({ scrollTrigger: { trigger: '.kit__trio', start: 'top 80%', once: true } })
      .to(decants, { y: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.out', stagger: 0.16 });
  }

  /* ---------- La evolución del aroma (página del perfume) ----------
     Un perfume cambia en la piel: primero se sienten las notas de salida, después las de corazón
     y al final las de fondo. Una línea dorada baja por la pirámide y cada nota se enciende
     cuando la línea llega a ella */
  function evolucionDelAroma() {
    const piramide = document.querySelector('.ficha__piramide');
    if (!piramide) return null;
    const notas = gsap.utils.toArray(piramide.children);
    gsap.set(piramide, { '--recorrido': 0 });
    gsap.set(notas, { autoAlpha: 0.25 });
    const evolucion = gsap.timeline({ scrollTrigger: { trigger: piramide, start: 'top 75%', once: true } })
      .to(piramide, { '--recorrido': 1, duration: 1.8, ease: 'none' }, 0);
    notas.forEach(function (nota, i) {
      // cada nota se enciende cuando la línea pasa por su punto
      evolucion.to(nota, { autoAlpha: 1, duration: 0.5, ease: 'power2.out' }, (i / notas.length) * 1.8 + 0.1);
    });
    return evolucion;
  }

  /* ---------- Las fichas de envíos y pagos (dentro de "Lo que te prometemos") ----------
     Idea de AnimatedContent y ShinyText de React Bits, escrita aquí con GSAP:
     1. las fichas suben un poco y pasan de borrosas a nítidas, una detrás de otra
     2. al quedar quietas, una luz champaña cruza cada una (el --brillo de estilos.css)
     Empiezan cuando su promesa ya encendió el título y el texto */
  function encenderFichas() {
    const listas = gsap.utils.toArray('.medios--claro');
    if (!listas.length) return null;
    const animaciones = listas.map(function (lista) {
      const fichas = gsap.utils.toArray(lista.children);
      gsap.set(fichas, { autoAlpha: 0, y: 14, filter: 'blur(6px)', '--brillo': 0 });
      return gsap.timeline({
        scrollTrigger: { trigger: lista, start: 'top 88%', once: true },
        delay: 0.45,
        defaults: { ease: 'power3.out' }
      })
        .to(fichas, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.7, stagger: 0.09, clearProps: 'filter' })
        .to(fichas, { '--brillo': 1, duration: 0.9, ease: 'power2.inOut', stagger: 0.09 }, '-=0.35');
    });
    // Se devuelve como una sola, para que "Pausar movimiento" las termine todas
    return { progress: function (valor) { animaciones.forEach(function (a) { a.progress(valor); }); } };
  }

  /* =========================================================
     LAS SECCIONES QUE NO TENÍAN ANIMACIÓN
     Ideas de React Bits (reactbits.dev, licencia MIT + Commons Clause, © David Haz)
     escritas aquí con GSAP, sin React. Todas pasan UNA vez y quedan quietas
     ========================================================= */

  /* ---------- Revelar en fila (idea de AnimatedContent) ----------
     Los elementos entran uno detrás de otro desde "desde" (ej: { y: 24 } o { x: -16 }),
     pasando de borrosos a nítidos. Sirve para tarjetas, fotos, preguntas... */
  function revelarEnFila(opciones) {
    const contenedor = document.querySelector(opciones.contenedor);
    if (!contenedor) return null;
    const elementos = gsap.utils.toArray(opciones.elementos, contenedor);
    if (!elementos.length) return null;
    gsap.set(elementos, Object.assign({ autoAlpha: 0, filter: 'blur(' + (opciones.desenfoque || 6) + 'px)' }, opciones.desde));
    return gsap.timeline({
      scrollTrigger: { trigger: contenedor, start: opciones.inicio || 'top 82%', once: true },
      delay: opciones.espera || 0
    }).to(elementos, {
      autoAlpha: 1, x: 0, y: 0, scale: 1, filter: 'blur(0px)',
      duration: opciones.duracion || 0.7, ease: 'power3.out', stagger: opciones.separacion || 0.1,
      clearProps: 'filter,transform' // al terminar, que no quede nada encima (el carrusel mueve sus tarjetas)
    });
  }

  /* ---------- Títulos que se enfocan palabra por palabra (idea de BlurText) ----------
     Cada palabra del título va en su propio <span class="palabra"> y pasa de borrosa a nítida.
     El texto sigue siendo el mismo: el lector de pantalla lo lee igual */
  function enfocarTitulos(selector) {
    const titulos = gsap.utils.toArray(selector);
    if (!titulos.length) return null;
    const animaciones = titulos.map(function (titulo) {
      const palabras = titulo.textContent.trim().split(/\s+/);
      titulo.textContent = '';
      palabras.forEach(function (palabra, i) {
        const span = document.createElement('span');
        span.className = 'palabra';
        span.textContent = palabra;
        titulo.appendChild(span);
        if (i < palabras.length - 1) titulo.appendChild(document.createTextNode(' '));
      });
      const spans = titulo.querySelectorAll('.palabra');
      gsap.set(spans, { autoAlpha: 0, y: 10, filter: 'blur(8px)' });
      return gsap.timeline({ scrollTrigger: { trigger: titulo, start: 'top 88%', once: true } })
        .to(spans, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.8, ease: 'power3.out', stagger: 0.08, clearProps: 'filter,transform' });
    });
    return { progress: function (valor) { animaciones.forEach(function (a) { a.progress(valor); }); } };
  }

  /* ---------- Fotos de Síguenos que se destapan de abajo hacia arriba (wipe de AnimatedContent) ----------
     Un recorte (clip-path) que se abre como una cortina que sube */
  function destaparRedes() {
    const publicaciones = gsap.utils.toArray('.redes__lista > li');
    if (!publicaciones.length) return null;
    gsap.set(publicaciones, { clipPath: 'inset(100% 0 0 0)', y: 16 });
    return gsap.timeline({ scrollTrigger: { trigger: '.redes__lista', start: 'top 82%', once: true } })
      .to(publicaciones, { clipPath: 'inset(0% 0 0 0)', y: 0, duration: 0.9, ease: 'power3.inOut', stagger: 0.08, clearProps: 'clipPath,transform' });
  }

  /* ---------- El patrón de logos de "Llega como un regalo" sale de la bruma (idea de FadeContent) ----------
     Mueve --bruma de 0 a 1 (estilos.css: el patrón pasa de borroso y transparente a nítido) */
  function aclararBruma(selector) {
    const elemento = document.querySelector(selector);
    if (!elemento) return null;
    gsap.set(elemento, { '--bruma': 0 });
    return gsap.timeline({ scrollTrigger: { trigger: elemento, start: 'top 85%', once: true } })
      .to(elemento, { '--bruma': 1, duration: 1.6, ease: 'power2.out' });
  }

  // Solo si la persona NO pidió "menos movimiento" en su teléfono
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', function () {
    // Si tocó "Pausar movimiento" en la franja, tampoco se anima nada
    if (document.documentElement.classList.contains('sin-movimiento')) return;

    const animaciones = [
      // Lo que te prometemos
      encenderLuces({ contenedor: '.promesas__lista', elementos: '.promesa', titulo: '.promesa__nombre', texto: '.promesa__texto', icono: '.promesa__icono' }),
      // Las fichas de transportadoras y medios de pago de esas promesas
      encenderFichas(),
      // Los títulos de las secciones que no tenían animación
      enfocarTitulos('.pedidos__titulo, .kit__titulo, .regalos__titulo, .capturas__titulo, .redes__titulo, .preguntas__titulo, .ayuda__titulo, .promesas__titulo, .tipos__titulo, .pasos__titulo'),
      // Los más pedidos: las tarjetas entran desde la derecha, como el carrusel
      revelarEnFila({ contenedor: '.pedidos__pista', elementos: ':scope > *', desde: { x: 40 }, separacion: 0.12 }),
      // Llega como un regalo: el patrón sale de la bruma y los pasos del ritual entran desde la izquierda
      aclararBruma('.regalos__patron'),
      revelarEnFila({ contenedor: '.ritual', elementos: '.ritual__paso', desde: { x: -16 }, separacion: 0.14 }),
      revelarEnFila({ contenedor: '.regalos__contenido', elementos: '.regalos__nota', desde: { y: 12 }, espera: 0.6 }),
      // Ya les llegó: las capturas se acomodan una tras otra, como fotos sobre la mesa
      revelarEnFila({ contenedor: '.capturas__lista', elementos: ':scope > li', desde: { y: 24, scale: 0.96 } }),
      // Síguenos: el texto sube y las publicaciones se destapan
      revelarEnFila({ contenedor: '.redes__arriba', elementos: '.redes__antetitulo, .redes__texto, .redes__usuario', desde: { y: 12 }, separacion: 0.12 }),
      destaparRedes(),
      // Preguntas: caen una tras otra, como una lista que se llena (idea de AnimatedList)
      revelarEnFila({ contenedor: '.preguntas__lista', elementos: '.pregunta', desde: { y: 16 }, separacion: 0.07, duracion: 0.6, desenfoque: 3 }),
      // ¿No sabes cuál elegir?: el logo dorado sale de la bruma y el texto sube
      revelarEnFila({ contenedor: '#ayuda', elementos: '.ayuda__imagen img', desde: { scale: 1.06 }, desenfoque: 14, duracion: 1.4 }),
      revelarEnFila({ contenedor: '.ayuda__contenido', elementos: '.ayuda__texto', desde: { y: 12 }, espera: 0.3 }),
      // Elige por tipo (el precio "Desde" entra desde la izquierda, hacia el nombre)
      encenderLuces({ contenedor: '.tipos__lista', elementos: '.tipo', titulo: '.tipo__nombre', texto: '.tipo__desde', desdeIzquierda: true }),
      // Así pides: en computador los 4 pasos en fila parecen una sola línea que recorre el camino
      encenderLuces({ contenedor: '.pasos__lista', elementos: '.paso', titulo: '.paso__verbo', texto: '.paso__texto', icono: '.paso__icono' }),
      // El kit de decants
      abrirKit(),
      // Página del perfume: cómo cambia el aroma en la piel
      evolucionDelAroma()
    ].filter(Boolean);

    // Si la persona toca "Pausar movimiento" a mitad de una animación, todas saltan al final
    const pausa = document.querySelector('.franja__pausa');
    if (pausa) {
      pausa.addEventListener('click', function () {
        if (!document.documentElement.classList.contains('sin-movimiento')) return;
        animaciones.forEach(function (luces) { luces.progress(1); });
      });
    }
  });
})();
