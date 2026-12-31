'use strict';

/* ===== PORTADA: la iguana cuenta la historia en 4 escenas ===== */
/* El movimiento está en estilos.css. Este archivo solo dice cuál escena va.
   La rayita activa se llena con una animación de CSS: cuando termina, entra la escena que sigue.
   Para cambiar cuánto dura cada escena: --dura en .ganchos-control (estilos.css). */

(() => {
  const portada = document.getElementById('inicio');
  const control = portada && portada.querySelector('.ganchos-control');
  if (!control) return;

  const rayitas = [...control.querySelectorAll('.gancho-ir')];
  const pausa = control.querySelector('.gancho-pausa');
  const caminante = control.querySelector('.caminante'); // la iguanita que recorre la barra
  // Lo que cambia en cada escena: la frase, el párrafo, las fichas, la rayita y el fondo
  const grupos = ['.gancho', '.beneficio', '.fichas', '.gancho-ir', '.fondo'].map((clase) => [...document.querySelectorAll(clase)]);
  const total = rayitas.length;
  let actual = 0;
  let giro = 0;

  // Los dos botones ofrecen lo que muestra la escena: página, menú QR, reels o precio
  const parrafos = portada.querySelectorAll('.beneficio');
  const [principal, segundo] = portada.querySelectorAll('.acciones .btn');
  const whatsapp = principal.href.split('?')[0];
  const remate = portada.querySelector('.nota-cta strong'); // la frase en negrilla debajo de los botones
  const cambiarBotones = ({ boton, mensaje, segundo: texto, enlace, remate: frase }) => {
    remate.textContent = frase;
    principal.textContent = boton;
    principal.href = `${whatsapp}?text=${encodeURIComponent(mensaje)}`;
    segundo.textContent = texto;
    segundo.setAttribute('href', enlace);
  };

  const mostrar = (n) => {
    if (n === actual) return;
    const izquierda = n % 2 === 1; // Escenas 2 y 4: la iguana queda a la izquierda
    const cambiaDeLado = izquierda !== (actual % 2 === 1);

    // Primero se avisa hacia dónde va el texto; offsetWidth obliga al navegador a tenerlo en cuenta ya
    portada.style.setProperty('--lado', izquierda ? 1 : -1);
    portada.classList.toggle('va-izquierda', !izquierda);
    void portada.offsetWidth;

    grupos.forEach((grupo) => grupo.forEach((pieza, i) => {
      pieza.classList.toggle('se-va', i === actual);
      pieza.classList.toggle('esta-activo', i === n);
    }));
    rayitas.forEach((rayita, i) => {
      rayita.classList.toggle('recorrida', i < n); // el camino que ya pasó queda pintado
      if (i === n) rayita.setAttribute('aria-current', 'true');
      else rayita.removeAttribute('aria-current');
    });

    rayitas[n].append(caminante); // se pasa a la rayita nueva y empieza a caminar otra vez

    // Media vuelta si cruza la pantalla; la vuelta entera si se queda del mismo lado
    giro += cambiaDeLado ? 180 : 360;
    portada.style.setProperty('--giro', `${giro}deg`);
    portada.classList.toggle('iguana-izquierda', izquierda);
    portada.dataset.salto = portada.dataset.salto === 'a' ? 'b' : 'a';
    portada.dataset.escena = n + 1;
    cambiarBotones(parrafos[n].dataset);
    actual = n;
  };

  const pausar = (si) => {
    control.classList.toggle('en-pausa', si);
    pausa.setAttribute('aria-label', si ? 'Seguir cambiando las frases' : 'Pausar las frases');
  };

  // Se llenó la rayita: sigue la próxima, y después de la última vuelve a la primera
  control.addEventListener('animationend', (e) => {
    if (e.animationName === 'llenar') mostrar((actual + 1) % total);
  });

  // Si la persona escoge una escena, se queda en esa
  const escoger = (n) => { mostrar((n + total) % total); pausar(true); };
  rayitas.forEach((rayita, i) => rayita.addEventListener('click', () => escoger(i)));
  pausa.addEventListener('click', () => pausar(!control.classList.contains('en-pausa')));

  // Con el ratón sobre los botones, o llegando con el teclado, espera: así el botón no se mueve al ir a tocarlo
  const acciones = portada.querySelector('.acciones');
  const leyendo = (si) => () => control.classList.toggle('leyendo', si);
  acciones.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') leyendo(true)(); });
  acciones.addEventListener('pointerleave', leyendo(false));
  acciones.addEventListener('focusin', leyendo(true));
  acciones.addEventListener('focusout', leyendo(false));

  // En celular también se pasa deslizando el dedo de lado
  let inicio = null;
  portada.addEventListener('touchstart', (e) => { inicio = e.touches[0]; }, { passive: true });
  portada.addEventListener('touchend', (e) => {
    if (!inicio) return;
    const x = e.changedTouches[0].clientX - inicio.clientX;
    const y = e.changedTouches[0].clientY - inicio.clientY;
    inicio = null;
    if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.5) escoger(actual + (x < 0 ? 1 : -1));
  }, { passive: true });

  // Cuando la portada no se ve, espera
  new IntersectionObserver(([entrada]) => {
    control.classList.toggle('fuera-de-vista', !entrada.isIntersecting);
    portada.classList.toggle('en-espera', !entrada.isIntersecting); // la iguana también descansa y no gasta batería
  }).observe(control);

  control.hidden = false; // Sin JavaScript se queda la primera escena y no salen las rayitas
})();
