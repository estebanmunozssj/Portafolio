'use strict';

/* =========================================================
   S. B. PRIVÉ — la página de UN perfume (perfume.html?id=...)
   Lee el id de la dirección, busca ese perfume en PERFUMES (js/perfumes.js)
   y llena la página. Lo compartido (precios, WhatsApp, Mi lista, tarjetas) está en js/comun.js.
   Se llama ficha.js para no confundirlo con perfumes.js.
   ========================================================= */

const idPerfume = new URLSearchParams(location.search).get('id');
const perfume = buscarPerfume(idPerfume);

/* ---------- Si el perfume no existe: aviso y nada más ---------- */
if (!perfume) {
  document.title = 'Perfume no encontrado | S. B. Privé';
  // Que Google no guarde esta página de error
  const noIndexar = document.createElement('meta');
  noIndexar.name = 'robots';
  noIndexar.content = 'noindex';
  document.head.append(noIndexar);

  document.querySelectorAll('.ficha > :not(.ficha__no-existe):not(template)').forEach(function (parte) {
    parte.hidden = true;
  });
  document.querySelector('.ficha__no-existe').hidden = false;
} else {
  llenarFicha(perfume);
}

function llenarFicha(p) {
  /* ---------- Título de la pestaña y lo que muestra Google ---------- */
  document.title = p.nombre + ' de ' + p.marca + ' | S. B. Privé';
  // Ej: "Eros de Versace, perfume original de diseñador. En frasco y en decant. Pide por WhatsApp, envíos a toda Colombia."
  const tipoTexto = { 'Árabes': 'árabe', 'Diseñador': 'de diseñador', 'Nicho': 'de nicho' }[p.tipo] || '';
  const descripcionCorta = p.nombre + ' de ' + p.marca + ', perfume original' + (tipoTexto ? ' ' + tipoTexto : '') + '. ' +
    (p.descripcion || p.notas ? (p.descripcion || p.notas) + ' ' : '') +
    'En frasco' + (p.decant ? ' y en decant' : '') + '. Pide por WhatsApp, envíos a toda Colombia.';
  document.querySelector('meta[name="description"]').content = descripcionCorta.trim();
  // Dirección oficial del sitio (el dominio del cliente). Si algún día cambia, cambiarla aquí y en los .html
  const SITIO = 'https://sbprive.com/';
  const direccion = SITIO + 'perfume.html?id=' + encodeURIComponent(p.id);

  const canonica = document.createElement('link');
  canonica.rel = 'canonical';
  canonica.href = direccion;
  document.head.append(canonica);

  // La dirección oficial para redes y WhatsApp (las demás páginas la tienen fija en el HTML)
  const ogUrl = document.createElement('meta');
  ogUrl.setAttribute('property', 'og:url');
  ogUrl.content = direccion;
  document.head.append(ogUrl);

  /* ---------- Datos de producto para Google (JSON-LD) ----------
     Con esto Google puede mostrar el precio debajo del enlace.
     Solo se ponen los tamaños con precio real: si todo es "Precio por WhatsApp", no se agrega nada. */
  const ofertas = ['frasco', 'decant', 'decant-5']
    .map(function (tamano) { return datosTamano(p, tamano); })
    .filter(function (t) { return t && t.precio != null; })
    .map(function (t) {
      return { '@type': 'Offer', name: t.texto, price: t.precio, priceCurrency: 'COP', url: direccion,
        seller: { '@id': SITIO + '#tienda' } };
    });
  if (ofertas.length) {
    const datos = document.createElement('script');
    datos.type = 'application/ld+json';
    datos.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p.nombre,
      brand: { '@type': 'Brand', name: p.marca },
      description: p.descripcion || p.notas,
      image: SITIO + p.imagen,
      category: 'Perfumes ' + p.tipo,
      offers: ofertas
    });
    document.head.append(datos);
  }

  /* ---------- Migas ---------- */
  const claveTipo = Object.keys(TIPOS).find(function (clave) { return TIPOS[clave] === p.tipo; });
  const migaTipo = document.querySelector('.migas__tipo');
  if (claveTipo) {
    migaTipo.href = 'catalogo.html?tipo=' + claveTipo;
    migaTipo.textContent = p.tipo;
  } else {
    migaTipo.closest('li').remove();
  }
  document.querySelector('.migas [aria-current="page"]').textContent = p.nombre;

  /* ---------- Migas para Google (JSON-LD) ----------
     Con esto Google puede mostrar "sbprive.com › Árabes › Asad" en vez de la dirección larga.
     No necesita precio: va en todos los perfumes */
  const pasos = [{ nombre: 'Inicio', url: SITIO }];
  if (claveTipo) pasos.push({ nombre: p.tipo, url: SITIO + 'catalogo.html?tipo=' + claveTipo });
  pasos.push({ nombre: p.nombre + ' de ' + p.marca, url: direccion });
  const migasGoogle = document.createElement('script');
  migasGoogle.type = 'application/ld+json';
  migasGoogle.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: pasos.map(function (paso, i) {
      return { '@type': 'ListItem', position: i + 1, name: paso.nombre, item: paso.url };
    })
  });
  document.head.append(migasGoogle);

  /* ---------- Fotos ---------- */
  const fotos = (p.fotos && p.fotos.length) ? p.fotos : [p.imagen];
  const fotoGrande = document.querySelector('.ficha__foto img');
  fotoGrande.alt = p.nombre + ' de ' + p.marca;
  fotoGrande.addEventListener('error', function () { fotoGrande.hidden = true; });
  fotoGrande.src = fotos[0];
  if (!p.masPedido) document.querySelector('.ficha__sello').remove();

  // Miniaturas solo si hay más de una foto
  const miniaturas = document.querySelector('.ficha__miniaturas');
  if (fotos.length > 1) {
    fotos.forEach(function (ruta, i) {
      const boton = crear('button');
      boton.type = 'button';
      boton.setAttribute('aria-label', 'Ver foto ' + (i + 1) + ' de ' + fotos.length);
      if (i === 0) boton.setAttribute('aria-current', 'true');
      const mini = crear('img');
      mini.src = ruta;
      mini.alt = '';
      mini.width = 52;
      mini.height = 52;
      boton.append(mini);
      boton.addEventListener('click', function () {
        fotoGrande.hidden = false;
        fotoGrande.src = ruta;
        miniaturas.querySelectorAll('button').forEach(function (b) { b.removeAttribute('aria-current'); });
        boton.setAttribute('aria-current', 'true');
      });
      const item = crear('li');
      item.append(boton);
      miniaturas.append(item);
    });
  } else {
    miniaturas.remove();
  }

  /* ---------- Nombre y datos ---------- */
  document.querySelector('.ficha__marca').textContent = p.marca;
  document.querySelector('.ficha__nombre').textContent = p.nombre;
  document.querySelector('.ficha__datos').textContent = [p.tipo, p.familia, p.aroma].filter(Boolean).join(' · ');
  if (!p.pocasPiezas) document.querySelector('.ficha__aviso').remove();

  // Precio debajo del nombre: el del frasco y, si hay, el decant más barato
  const precioArriba = document.querySelector('.ficha__precio');
  const decants = [p.decant, p.decant5].filter(Boolean).map(function (d) { return d.precio; }).filter(function (n) { return n != null; });
  precioArriba.replaceChildren(precioTexto(p.precio));
  if (decants.length) {
    precioArriba.append(crear('span', 'ficha__precio-decant', ' · Decant desde ' + precioTexto(Math.min.apply(null, decants))));
  }

  /* ---------- Tamaños: cada opción con su precio; las que el perfume no tiene se quitan ---------- */
  document.querySelectorAll('.tamano').forEach(function (opcion) {
    const radio = opcion.querySelector('input');
    const datos = datosTamano(p, radio.value);
    if (!datos) {
      opcion.remove();
      return;
    }
    opcion.querySelector('.tamano__nombre').textContent = datos.texto;
    opcion.querySelector('.tamano__precio').textContent = precioTexto(datos.precio);
  });
  // Si llega desde el catálogo filtrando decants (?tamano=decant), empieza con el decant elegido
  const tamanoPedido = new URLSearchParams(location.search).get('tamano');
  const radioPedido = tamanoPedido && document.querySelector('.tamano input[value="' + CSS.escape(tamanoPedido) + '"]');
  (radioPedido || document.querySelector('.tamano input')).checked = true;

  /* ---------- Cantidad, total, botones y barra de abajo ---------- */
  let cantidad = 1;
  const controlCantidad = document.querySelector('.ficha__cantidad .mi-lista__cantidad');
  const [botonMenos, botonMas] = controlCantidad.querySelectorAll('button');
  const numeroCantidad = controlCantidad.querySelector('output');
  const totalPrecio = document.querySelector('.ficha__total-precio');
  const botonPedir = document.querySelector('.ficha__pedir');
  const botonAgregar = document.querySelector('.ficha__agregar');
  const barraWhatsApp = document.querySelector('.barra-whatsapp');

  function tamanoElegido() {
    return document.querySelector('.tamano input:checked').value;
  }

  function actualizarCompra() {
    const tamano = tamanoElegido();
    const datos = datosTamano(p, tamano);

    numeroCantidad.textContent = cantidad;
    botonMenos.disabled = cantidad <= 1;
    botonMas.disabled = cantidad >= 10;

    totalPrecio.textContent = datos.precio == null ? 'Se confirma por WhatsApp' : precioTexto(datos.precio * cantidad);

    // "Hola, quiero pedir 2 × Supremacy de Afnan (decant 10 ml)."
    const mensaje = 'Hola, quiero pedir ' + cantidad + ' × ' + p.nombre + ' de ' + p.marca + ' (' + datos.texto.toLowerCase() + ').';
    botonPedir.href = enlaceWhatsApp(mensaje);
    barraWhatsApp.href = enlaceWhatsApp(mensaje);

    // "Agregar a mi lista" dice si este perfume, en este tamaño, ya está en la lista
    const dentro = estaEnLista(p.id, tamano);
    botonAgregar.setAttribute('aria-pressed', dentro ? 'true' : 'false');
    botonAgregar.textContent = dentro ? 'En mi lista ✓ · Quitar' : 'Agregar a mi lista';
  }

  botonMenos.addEventListener('click', function () { cantidad = Math.max(1, cantidad - 1); actualizarCompra(); });
  botonMas.addEventListener('click', function () { cantidad = Math.min(10, cantidad + 1); actualizarCompra(); });
  document.querySelector('.ficha__tamanos').addEventListener('change', actualizarCompra);

  botonAgregar.addEventListener('click', function () {
    const tamano = tamanoElegido();
    if (estaEnLista(p.id, tamano)) {
      quitarConAviso(p.id, tamano);
    } else {
      agregarALista(p.id, tamano, cantidad);
      avisar('Agregado a tu lista', accionVerLista());
    }
  });

  // Si la lista cambia (aquí, en una tarjeta de abajo o en otra pestaña), el botón se actualiza
  alCambiarLista(actualizarCompra);
  actualizarCompra();

  /* ---------- Cuándo llega ---------- */
  const entrega = document.querySelector('.ficha__entrega');
  const fechas = fechasDeEntrega();
  if (fechas) {
    const formato = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
    entrega.textContent = 'Si pides hoy, llega entre el ' + formato.format(fechas.desde) + ' y el ' + formato.format(fechas.hasta) + '.';
  } else {
    entrega.remove(); // sin días de entrega del cliente, mejor no mostrar fechas inventadas
  }

  /* ---------- Cómo huele ---------- */
  document.querySelector('.ficha__descripcion').textContent = p.descripcion || p.notas || '';

  const piramide = document.querySelector('.ficha__piramide');
  const notas = p.piramide || {};
  const valores = [notas.salida, notas.corazon, notas.fondo];
  piramide.querySelectorAll(':scope > div').forEach(function (fila, i) {
    if (valores[i]) {
      fila.querySelector('dd').textContent = valores[i];
    } else {
      fila.remove();
    }
  });
  if (!piramide.children.length) piramide.remove();

  const medidas = document.querySelector('.ficha__medidas');
  const filas = medidas.querySelectorAll('.medida');
  const barras = medidas.querySelectorAll('.barra');
  if (typeof p.duracion === 'number' && p.duracion > 0) {
    filas[0].lastElementChild.textContent = p.duracion + ' h';
    barras[0].firstElementChild.style.width = Math.min(100, Math.round(p.duracion / 12 * 100)) + '%';
  } else {
    filas[0].remove();
    barras[0].remove();
  }
  if (BARRA_INTENSIDAD[p.intensidad]) {
    filas[1].lastElementChild.textContent = p.intensidad;
    barras[1].firstElementChild.style.width = BARRA_INTENSIDAD[p.intensidad] + '%';
  } else {
    filas[1].remove();
    barras[1].remove();
  }
  if (!medidas.querySelector('.medida')) medidas.remove();
  // Sin descripción, pirámide ni medidas, "Cómo huele" quedaría vacía: se quita
  const seccionAroma = document.querySelector('.ficha__aroma');
  if (!(p.descripcion || p.notas) && !document.querySelector('.ficha__piramide') && !document.querySelector('.ficha__medidas')) seccionAroma.remove();

  /* ---------- Cuándo usarlo ---------- */
  const seccionMomentos = document.querySelector('.ficha__momentos');
  if (p.momentos && p.momentos.length) {
    const listaMomentos = seccionMomentos.querySelector('ul');
    listaMomentos.replaceChildren();
    p.momentos.forEach(function (momento) {
      listaMomentos.append(crear('li', null, momento));
    });
  } else {
    seccionMomentos.remove();
  }

  // La guía "¿Frasco o decant?" solo tiene sentido si el perfume viene en decant
  if (!p.decant && !p.decant5) document.querySelector('.ficha__guia').remove();

  /* ---------- También te puede gustar: primero el mismo aroma, después el mismo tipo (4 en total) ---------- */
  const mismoAroma = PERFUMES.filter(function (otro) { return otro.id !== p.id && otro.aroma === p.aroma; });
  const mismoTipo = PERFUMES.filter(function (otro) {
    return otro.id !== p.id && otro.aroma !== p.aroma && otro.tipo === p.tipo;
  });
  const parecidos = mismoAroma.concat(mismoTipo).slice(0, 4);
  const seccionParecidos = document.querySelector('.ficha__relacionados');
  if (parecidos.length) {
    const listaParecidos = seccionParecidos.querySelector('.catalogo__lista');
    parecidos.forEach(function (otro) {
      listaParecidos.append(tarjetaPerfume(otro, 'h3')); // h3: la sección ya tiene su h2
    });
  } else {
    seccionParecidos.remove();
  }
}

/* ---------- Fechas de entrega: días hábiles (lunes a viernes) ---------- */
// Se cuenta con la hora y la fecha de Colombia (no la del teléfono de quien mira la página).
// 1. Día de despacho: hoy, si es día hábil y todavía no pasó la hora de corte; si no, el siguiente día hábil
//    (un pedido del viernes en la noche o del sábado sale el lunes).
// 2. Llega entre diasMin y diasMax días hábiles después del despacho.
// OJO: no cuenta festivos de Colombia; por eso el mensaje dice "entre" dos fechas
function fechasDeEntrega() {
  if (ENTREGA.diasMin == null || ENTREGA.diasMax == null || ENTREGA.horaCorte == null) return null;

  // Fecha y hora de ahora en Colombia
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Bogota', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23'
  }).formatToParts(new Date());
  const valor = function (tipo) { return Number(partes.find(function (parte) { return parte.type === tipo; }).value); };
  const hoy = new Date(valor('year'), valor('month') - 1, valor('day'));
  const hora = valor('hour');

  function esHabil(fecha) {
    const dia = fecha.getDay();
    return dia !== 0 && dia !== 6;
  }
  function siguienteHabil(fecha) {
    const siguiente = new Date(fecha);
    do {
      siguiente.setDate(siguiente.getDate() + 1);
    } while (!esHabil(siguiente));
    return siguiente;
  }
  function sumarHabiles(desde, dias) {
    let fecha = new Date(desde);
    for (let i = 0; i < dias; i++) fecha = siguienteHabil(fecha);
    return fecha;
  }

  const despacho = (esHabil(hoy) && hora < ENTREGA.horaCorte) ? hoy : siguienteHabil(hoy);
  return { desde: sumarHabiles(despacho, ENTREGA.diasMin), hasta: sumarHabiles(despacho, ENTREGA.diasMax) };
}
