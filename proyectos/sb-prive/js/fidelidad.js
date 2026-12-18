'use strict';

/* =========================================================
   CLUB PRIVÉ (fidelidad.html): consultar, inscribirse y ver la tarjeta
   La conexión con Google está en js/fidelidad-api.js
   ========================================================= */

(() => {
  const pantallas = {
    consultar: document.getElementById('pantalla-consultar'),
    inscribir: document.getElementById('pantalla-inscribir'),
    tarjeta: document.getElementById('pantalla-tarjeta')
  };
  if (!pantallas.tarjeta) return;

  const CLAVE_CELULAR = 'sbprive-celular'; // El celular recordado en este navegador
  const CLAVE_SELLOS = 'sbprive-sellos-vistos'; // Para animar solo los sellos nuevos
  let celularActual = null;

  if (MODO_DEMO) document.getElementById('aviso-demo').hidden = false;

  function mostrar(nombre, enfocar = true) {
    Object.entries(pantallas).forEach(([clave, pantalla]) => { pantalla.hidden = clave !== nombre; });
    if (nombre !== 'tarjeta') pintarMuestra(); // Sin sesión, la tarjeta vuelve a ser el ejemplo
    window.scrollTo({ top: 0, behavior: 'instant' }); // La pantalla nueva empieza arriba
    // Lleva el foco al primer campo (en la tarjeta no: no hay nada que escribir)
    const campo = pantallas[nombre].querySelector('input');
    if (enfocar && campo) campo.focus();
  }

  // Botones "Saca tu tarjeta" / "Búscala con tu celular": pasan el celular escrito a la otra pantalla
  document.querySelectorAll('[data-ir]').forEach((boton) => {
    boton.addEventListener('click', () => {
      const destino = boton.dataset.ir;
      const origen = destino === 'inscribir' ? 'consultar' : 'inscribir';
      const escrito = document.getElementById(`${origen}-celular`).value;
      if (escrito) document.getElementById(`${destino}-celular`).value = escrito;
      mostrar(destino);
    });
  });

  // Mientras espera a Google: botón desactivado con "Un momento..."
  function cargando(boton, activo) {
    if (activo) {
      boton.dataset.contenido = boton.innerHTML; // innerHTML: así vuelve también el ícono
      boton.textContent = 'Un momento...';
    } else if (boton.dataset.contenido) {
      boton.innerHTML = boton.dataset.contenido;
    }
    boton.disabled = activo;
  }

  // ===== CONSULTAR =====
  document.getElementById('form-consultar').addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const error = document.getElementById('consultar-error');
    const boton = formulario.querySelector('button[type="submit"]');
    const celular = formulario.celular.value;

    error.textContent = '';
    cargando(boton, true);
    const respuesta = await pedirTarjeta('tarjeta', { celular });
    cargando(boton, false);

    if (respuesta.ok) return abrirTarjeta(celular, respuesta.tarjeta, respuesta.wallet);
    error.textContent = mensajeError(respuesta.error);
    if (respuesta.error === 'no_existe') {
      error.textContent += ' Sácala abajo, es gratis.';
    }
  });

  // ===== INSCRIBIRSE =====
  document.getElementById('form-inscribir').addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const error = document.getElementById('inscribir-error');
    const boton = formulario.querySelector('button[type="submit"]');
    const datos = {
      nombre: formulario.nombre.value,
      celular: formulario.celular.value,
      acepta: document.getElementById('inscribir-acepta').checked
    };

    error.textContent = '';
    cargando(boton, true);
    const respuesta = await pedirTarjeta('inscribir', datos);
    cargando(boton, false);

    if (respuesta.ok) return abrirTarjeta(datos.celular, respuesta.tarjeta, respuesta.wallet);
    error.textContent = mensajeError(respuesta.error);
  });

  // ===== LA TARJETA =====
  function abrirTarjeta(celular, tarjeta, wallet) {
    celularActual = celular;
    guardarLocal(CLAVE_CELULAR, celular);
    pintar(tarjeta);
    mostrarWallet(wallet);
    mostrar('tarjeta', false);
  }

  // ===== GOOGLE WALLET =====
  // El enlace llega firmado desde Google Apps Script (fidelizacion/Wallet.gs).
  // En iPhone no sale: Google Wallet no existe allá (Apple Wallet sería otro proyecto)
  const botonWallet = document.getElementById('agregar-wallet');
  const notaWallet = document.getElementById('wallet-nota');
  const esIphone = !/Android/.test(navigator.userAgent) && (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)); // iPad que se hace pasar por Mac

  // En iPhone, en vez del botón: cómo guardar la página en la pantalla de inicio.
  // Si ya la abrió desde la pantalla de inicio (navigator.standalone), no hace falta decírselo
  const ayudaIphone = document.getElementById('ayuda-iphone');
  const yaEnInicio = window.navigator.standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches;

  function mostrarWallet(enlace) {
    ayudaIphone.hidden = !esIphone || yaEnInicio;
    notaWallet.hidden = true;
    const hay = !esIphone && (MODO_DEMO || Boolean(enlace));
    botonWallet.hidden = !hay;
    if (hay) botonWallet.href = MODO_DEMO ? '#' : enlace;
  }

  botonWallet.addEventListener('click', (evento) => {
    if (MODO_DEMO) {
      evento.preventDefault();
      notaWallet.textContent = 'Demo: en sbprive.com este botón guarda tu tarjeta en Google Wallet, y cada sello nuevo aparece ahí solo.';
    } else {
      notaWallet.textContent = 'Cuando la guardes, cada sello nuevo aparece solo en tu Google Wallet.';
    }
    notaWallet.hidden = false;
  });

  // Tarjeta de ejemplo antes de entrar: 2 sellos para que se entienda la idea
  function pintarMuestra() {
    pintar({ nombre: '', sellos: 2, meta: DEMO.meta, premios: 0 }, true);
  }

  function pintar(tarjeta, esMuestra = false) {
    const { nombre, sellos, meta, premios } = tarjeta;
    const elTarjeta = document.getElementById('tarjeta');
    // Cuando el ejemplo se vuelve TU tarjeta, un reflejo dorado la cruza una vez
    if (!esMuestra && elTarjeta.classList.contains('es-muestra')) {
      elTarjeta.classList.remove('brilla');
      void elTarjeta.offsetWidth; // Reinicia la animación si ya había pasado
      elTarjeta.classList.add('brilla');
    }
    elTarjeta.classList.toggle('es-muestra', esMuestra);
    document.getElementById('tarjeta-nota').hidden = !esMuestra;

    // Solo se animan los sellos que no había visto la última vez (si es la primera vez o el ejemplo, ninguno)
    let desde = sellos;
    if (!esMuestra) {
      const antes = leerLocal(CLAVE_SELLOS);
      if (antes !== null && Number(antes) < sellos) desde = Number(antes);
      guardarLocal(CLAVE_SELLOS, String(sellos));
    }

    // Casillas: medalla SB en las selladas, gota tenue en las vacías (js/fidelidad-api.js)
    const casillas = casillasSellos(document.getElementById('sellos'), sellos, meta);
    // Los sellos nuevos se estampan uno detrás de otro
    casillas.forEach((casilla, i) => {
      if (i + 1 <= sellos && i + 1 > desde) {
        casilla.classList.add('es-nuevo');
        casilla.style.animationDelay = `${(i - desde) * 160}ms`;
      }
    });

    const completa = sellos >= meta;
    const faltan = meta - sellos;
    elTarjeta.classList.toggle('esta-completa', completa);
    document.getElementById('tarjeta-titular').textContent =
      esMuestra ? 'Tu nombre aquí' : completa ? `Tarjeta completa, ${nombre}` : nombre;
    // En el ejemplo no va mensaje: la tarjeta queda más corta y el botón entra en la primera pantalla del celular
    const mensaje = document.getElementById('tarjeta-mensaje');
    mensaje.hidden = esMuestra;
    mensaje.textContent = esMuestra ? '' : mensajeSellos(sellos, meta, premios);
    document.getElementById('tarjeta-estado').textContent = completa
      ? 'Tarjeta llena: escríbenos y el decant va con tu próximo pedido.'
      : `Te ${faltan === 1 ? 'falta 1 sello' : `faltan ${faltan} sellos`} para tu decant de regalo.`;

    // Barra de avance (se llena con transición) y conteo "2/6"
    const barra = document.getElementById('tarjeta-barra');
    barra.style.setProperty('--avance', sellos / meta);
    barra.setAttribute('aria-valuenow', sellos);
    barra.setAttribute('aria-valuemax', meta);
    document.getElementById('tarjeta-conteo').textContent = `${sellos}/${meta}`;

    // Recién llenó la tarjeta (no cada vez que la abre llena): destellos dorados desde el decant
    if (completa && !esMuestra && desde < sellos) {
      setTimeout(() => celebrar(casillas[meta - 1]), (sellos - desde) * 160 + 450);
    }
    document.getElementById('tarjeta-premios').textContent =
      premios > 0 ? `${premios} ${premios === 1 ? 'regalo recibido' : 'regalos recibidos'}` : 'Miembro';

    // Botón de WhatsApp para pedir el regalo: solo con la tarjeta llena
    document.getElementById('pedir-regalo').hidden = !completa || esMuestra;
  }

  // Celebración de tarjeta llena: 16 destellos dorados salen del decant y se desvanecen.
  // Solo transform y opacity (no traban la página). Con "menos movimiento" no sale: queda el mensaje
  function celebrar(decant) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tarjeta = document.getElementById('tarjeta');
    const caja = tarjeta.getBoundingClientRect();
    const origen = decant.getBoundingClientRect();
    const x = origen.left - caja.left + origen.width / 2;
    const y = origen.top - caja.top + origen.height / 2;

    for (let i = 0; i < 16; i++) {
      const destello = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      destello.setAttribute('class', 'destello');
      destello.setAttribute('aria-hidden', 'true');
      destello.innerHTML = '<use href="#i-destello"/>';
      destello.style.left = `${x}px`;
      destello.style.top = `${y}px`;
      tarjeta.appendChild(destello);

      // Hacia arriba y a los lados, como bruma de perfume, cada uno con su distancia y su giro
      const angulo = (-170 + (160 / 15) * i + (Math.random() * 10 - 5)) * (Math.PI / 180);
      const distancia = 60 + Math.random() * 100;
      const dx = Math.cos(angulo) * distancia;
      const dy = Math.sin(angulo) * distancia;
      const giro = Math.random() * 180 - 90;
      const tamano = 0.5 + Math.random() * 0.7;
      destello.animate([
        { transform: 'translate(-50%, -50%) scale(0.2) rotate(0deg)', opacity: 0 },
        { transform: `translate(calc(-50% + ${dx * 0.7}px), calc(-50% + ${dy * 0.7}px)) scale(${tamano}) rotate(${giro}deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy - 20}px)) scale(${tamano * 0.6}) rotate(${giro * 1.5}deg)`, opacity: 0 }
      ], { duration: 1300 + Math.random() * 400, delay: i * 30, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'forwards' })
        .finished.then(() => destello.remove());
    }
  }

  async function actualizar(boton) {
    if (!celularActual) return;
    if (boton) cargando(boton, true);
    const respuesta = await pedirTarjeta('tarjeta', { celular: celularActual });
    if (boton) cargando(boton, false);
    if (respuesta.ok) {
      pintar(respuesta.tarjeta);
      if (respuesta.wallet) botonWallet.href = respuesta.wallet;
    }
  }

  const botonActualizar = document.getElementById('actualizar');
  botonActualizar.addEventListener('click', () => actualizar(botonActualizar));

  // Al volver a la pestaña (ej. después de pagar el pedido), trae los sellos nuevos solo
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !pantallas.tarjeta.hidden) actualizar();
  });

  // "No soy yo": olvida el celular de este navegador
  document.getElementById('salir').addEventListener('click', () => {
    celularActual = null;
    guardarLocal(CLAVE_CELULAR, null);
    guardarLocal(CLAVE_SELLOS, null);
    document.getElementById('consultar-celular').value = '';
    mostrar('consultar');
  });

  // ===== AL ABRIR LA PÁGINA: si ya conocemos el celular, directo a la tarjeta =====
  pintarMuestra();
  const recordado = leerLocal(CLAVE_CELULAR);
  if (recordado) {
    pedirTarjeta('tarjeta', { celular: recordado }).then((respuesta) => {
      if (respuesta.ok) abrirTarjeta(recordado, respuesta.tarjeta, respuesta.wallet);
      else guardarLocal(CLAVE_CELULAR, null);
    });
  }
})();
