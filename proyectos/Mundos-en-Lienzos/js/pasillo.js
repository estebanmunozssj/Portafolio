'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - El pasillo de la portada
   Un pasillo de museo con las obras de Dahiana (ver css/pasillo.css).
   Necesita GSAP y ScrollTrigger cargados antes (js/vendor/). Los números del ritmo están en RITMO, más abajo.
   ========================================================= */

(() => {
// Las obras que se exhiben en el pasillo.
// Precio según el tamaño de la lista de Dahiana. El tamaño de cada lienzo se dedujo por la forma de la foto
// (el único lienzo cuadrado es el grande): confirmarlo con ella. El retablo redondo de 19 × 19 sí está confirmado.
const WA = "https://wa.me/573157349489?text=";
const T = {
  pequeño: { tamaño: "Pequeño", medida: "12,7 × 17,8 cm", cm: [12.7, 17.8], precio: "$55.000" },
  mediano: { tamaño: "Mediano", medida: "23 × 30 cm", cm: [23, 30], precio: "$70.000" },
  grande:  { tamaño: "Grande", medida: "30,5 × 30,5 cm", cm: [30.5, 30.5], precio: "$100.000" },
  redondo: { tamaño: "Retablo redondo", medida: "19 × 19 cm", cm: [19, 19], precio: "$55.000" },
};
const OBRAS = [
  // la primera obra siempre: el retrato del abrazo (muy especial para Dahiana; el señor ya falleció,
  // por eso el nombre no dice "papá"). El tamaño no se sabe: se muestra el precio desde.
  { id: "papa-hijo", titulo: "Un abrazo para siempre", img: "img/pasillo/papa-hijo.avif", w: 710, h: 938, tecnica: "Pintura a mano sobre madera",
    tamaño: "Retrato familiar", medida: "El tamaño lo eliges", precio: "$55.000", etiquetaPrecio: "Desde",
    alt: "Retrato pintado a mano de un hombre con gorra negra y amarilla abrazando a un niño pequeño, los dos sonriendo, sobre fondo verde", como: "el del abrazo", tipo: "un retrato familiar" },
  { id: "linda", titulo: "Linda", img: "img/pasillo/linda.avif", w: 826, h: 1100, tecnica: "Pintura a mano sobre lienzo", ...T.mediano,
    alt: "Retrato de Linda, una gata carey de ojos verdes sobre fondo verde oliva", como: "el de Linda", tipo: "un lienzo" },
  { id: "loro", titulo: "El loro", img: "img/pasillo/loro-retablo.avif", w: 1100, h: 1100, redonda: true, tecnica: "Madera con terminado en resina", ...T.redondo,
    alt: "Retablo redondo de madera con un loro verde de frente amarilla, terminado en resina", como: "el del loro", tipo: "un retablo redondo" },
  { id: "sammy", titulo: "Sammy", img: "img/pasillo/sammy.avif", w: 1078, h: 1100, tecnica: "Pintura a mano sobre lienzo", ...T.grande,
    alt: "Retrato de Sammy, un perro blanco asomado entre hojas verdes", como: "el de Sammy", tipo: "un lienzo" },
  { id: "bombon", titulo: "Bombón", img: "img/pasillo/bombon.avif", w: 1100, h: 1088, tecnica: "Pintura a mano sobre lienzo", ...T.grande,
    alt: "Retrato de Bombón, una perra cocker con moños rosados sobre fondo verde limón", como: "el de Bombón", tipo: "un lienzo" },
  { id: "puky", titulo: "Puky", img: "img/pasillo/puky.avif", w: 846, h: 1100, tecnica: "Pintura a mano sobre lienzo", ...T.mediano,
    alt: "Retrato de Puky, un perro negro y café con gorro de Navidad", como: "el de Puky", tipo: "un lienzo" },
  { id: "gato-negro", titulo: "Gato negro", img: "img/pasillo/gato-negro.avif", w: 782, h: 1100, tecnica: "Pintura a mano sobre lienzo", ...T.pequeño,
    alt: "Retrato de un gato negro de ojo verde asomado al borde del lienzo", como: "el del gato negro", tipo: "un lienzo" },
];

// La primera obra se queda fija; las demás cambian de orden cada vez que se entra a la página.
for (let i = OBRAS.length - 1; i > 1; i--) {
  const j = 1 + Math.floor(Math.random() * i); // entre 1 e i (nunca la 0)
  [OBRAS[i], OBRAS[j]] = [OBRAS[j], OBRAS[i]];
}

const htmlObra = (o, extra = "") =>
  `<figure class="obra${o.redonda ? " obra--redonda" : ""} ${extra}" data-id="${o.id}">
     <div class="obra__marco"><img src="${o.img}" alt="${o.alt}" width="${o.w}" height="${o.h}" decoding="async"></div>
   </figure>`;

// la escala: el tamaño del cuadro dibujado al lado de los otros tamaños (1 cm = 1 px)
const escala = (o) => o.cm
  ? `<span class="escala" aria-hidden="true"><i class="${o.redonda ? "redonda" : ""}" style="width:${o.cm[0]}px;height:${o.cm[1]}px"></i></span>`
  : `<span class="escala escala--libre" aria-hidden="true"><i></i></span>`;

// ficha de museo: número y tamaño, nombre, autora, técnica con la medida, precio base y botón
const htmlCartela = (o, i, total, opciones = {}) => {
  const num = opciones.num ?? `Obra ${String(i + 1).padStart(2, "0")} de ${String(total).padStart(2, "0")}`;
  // el tamaño solo se agrega si no está ya en el tipo (en el loro, "un retablo redondo" ya lo dice)
  const tam = o.tamaño && !(o.tipo || "").toLowerCase().includes(o.tamaño.toLowerCase()) ? ` ${o.tamaño.toLowerCase()}` : "";
  // la medida va entre paréntesis: "El tamaño lo eliges" pasa a minúscula; "23 × 30 cm" queda igual
  const medida = o.medida.charAt(0).toLowerCase() + o.medida.slice(1);
  // los precios de la página son base: el mensaje siempre pide la cotización y dice cuál vio
  const etiqueta = (opciones.etiquetaPrecio ?? o.etiquetaPrecio ?? "Precio base").toLowerCase();
  const msj = opciones.mensaje ?? `Hola Dahiana 👋 Vengo de la página web. Quiero cotizar ${o.tipo}${tam} como ${o.como} (${medida}, ${etiqueta} ${o.precio}).`;
  return `<div class="cartela__cabeza"><span class="cartela__num">${num}</span>${o.tamaño ? `<span class="cartela__tam">${o.tamaño}</span>` : ""}</div>
   <p class="cartela__titulo">${o.titulo}</p>
   <p class="cartela__autora">${opciones.autora ?? "Dahiana Ortega · Yotoco"}</p>
   <div class="cartela__medida">${escala(o)}<p><span>${o.tecnica}</span><strong>${o.medida}</strong></p></div>
   <div class="cartela__pie">
     <p class="cartela__valor${(opciones.etiquetaPrecio ?? o.etiquetaPrecio) === "Desde" ? " cartela__valor--desde" : ""}"><span>${opciones.etiquetaPrecio ?? o.etiquetaPrecio ?? "Precio base"}</span><strong>${o.precio}</strong></p>
     <a class="cartela__boton" href="${WA}${encodeURIComponent(msj)}">
       <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5a6.5 6.5 0 0 0-5.6 9.8L1.5 14.5l3.3-.9A6.5 6.5 0 1 0 8 1.5Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
       ${opciones.boton ?? "Cotizar uno así"}</a>
   </div>`;
};


(() => {
  const ITEMS = [...OBRAS, { id: "reservado", reservado: true, w: 3, h: 4 }];
  const N = ITEMS.length;
  const P = 1000;         // perspectiva
  const VER = 760;        // distancia a la que se mira cada obra
  const D = 1500;         // distancia entre obras
  const escena = document.getElementById("escena");
  const fichas = document.getElementById("fichas");
  const pasos = document.getElementById("pasos");
  const titulo = document.getElementById("bloque-titulo");
  const seccion = document.querySelector(".pasillo");

  // obras en 3D
  const els = ITEMS.map((o) => {
    const f = document.createElement("figure");
    if (o.reservado) {
      f.className = "obra item reservado";
      f.innerHTML = `<div class="obra__marco"><div class="vacio"><strong>Tu retrato</strong>Este espacio lo tenemos reservado</div></div>`;
    } else {
      f.className = "obra item" + (o.redonda ? " obra--redonda" : "");
      f.innerHTML = `<div class="obra__marco"><img src="${o.img}" alt="" width="${o.w}" height="${o.h}" decoding="async"></div>`;
    }
    escena.appendChild(f);
    return f;
  });
  // fichas y lista para lectores de pantalla
  fichas.innerHTML = ITEMS.map((o, i) => o.reservado
    ? `<div class="cartela">${htmlCartela({ titulo: "Tu retrato", tecnica: "Lienzo o retablo, el tamaño lo eliges", medida: "Me mandas la foto", precio: "$55.000" }, i, 0, { num: "Próxima obra", autora: "Pintado a mano por Dahiana Ortega", etiquetaPrecio: "Desde", boton: "Cotizar mi retrato", mensaje: "Hola Dahiana 👋 Vengo de la página web. Quiero cotizar mi retrato. Te mando la foto" })}</div>`
    : `<div class="cartela">${htmlCartela(o, i, OBRAS.length)}</div>`).join("");
  document.getElementById("lista-obras").innerHTML = OBRAS.map((o) => `<li>${o.titulo}: ${o.alt}. ${o.tecnica}. ${o.precio}.</li>`).join("");
  pasos.innerHTML = ITEMS.map(() => "<i></i>").join("");
  const cartelas = [...fichas.children], marcas = [...pasos.children];

  const lienzo = document.getElementById("lienzo"), ctx = lienzo.getContext("2d");
  const capa = escena;
  let medidas;
  const medir = () => {
    // el alto es el de la sección (100svh), no el de la ventana: en el celular la ventana crece
    // cuando se esconde la barra del navegador y el pasillo se veía aplastado
    const w = innerWidth, h = seccion.clientHeight || innerHeight, movil = w < 1024, dpr = Math.min(2, devicePixelRatio || 1);
    lienzo.width = Math.round(w * dpr); lienzo.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const u = h / 900;
    const verEsc = P / (P + VER);
    const HW = movil ? w * .64 : Math.max(w * .62, 640 * u);     // medio ancho del pasillo
    // en celular el cuadro va en el hueco libre entre el texto de arriba y la ficha de abajo
    // (dejando sitio para el aviso), y nunca más alto que ese hueco: así el texto no lo tapa
    let vy = h * .46, altoLibre = Infinity;
    if (movil) {
      const y0 = seccion.getBoundingClientRect().top;
      const arriba = titulo.getBoundingClientRect().bottom - y0 + 14;
      const conAviso = getComputedStyle(document.getElementById("aviso")).visibility !== "hidden";
      const abajo = cartelas[0].getBoundingClientRect().top - y0 - (conAviso ? 58 : 16);
      if (abajo - arriba > h * .2) { vy = (arriba + abajo) / 2; altoLibre = (abajo - arriba) / verEsc; }
    }
    capa.style.perspective = P + "px"; capa.style.perspectiveOrigin = `${w / 2}px ${vy}px`;
    const ox = movil ? 0 : Math.min(HW * .34, w * .16 / verEsc); // corrimiento de las obras a los lados
    const tamaños = ITEMS.map((o) => {
      const asp = o.w / o.h;
      let ph = (movil ? 600 : 700) * u;
      ph = Math.min(ph, (movil ? .74 : .4) * w / (verEsc * asp));
      if (movil && asp > .95) ph *= .84;   // las cuadradas y redondas un poco más pequeñas en celular
      ph = Math.min(ph, altoLibre);
      return { pw: ph * asp, ph };
    });
    const maxPh = Math.max(...tamaños.map((t) => t.ph));
    const techo = -(maxPh / 2 + 420 * u);
    const suelo = maxPh / 2 + (movil ? 420 : 300) * u;
    els.forEach((el, i) => { el.style.width = tamaños[i].pw + "px"; el.style.height = tamaños[i].ph + "px"; });
    medidas = { w, h, vx: w / 2, vy, HW, techo, suelo, ox, tamaños, movil, zocalo: 90 * u, riel: techo + (suelo - techo) * .055 };
  };

  // dibuja el pasillo con perspectiva de un punto: sala oscura de galería, rieles en el techo, piso de madera oscura
  const FONDO = 9000, PASO = 1200;
  const dibujarPasillo = (cam) => {
    const { w, h, vx, vy, HW, techo, suelo, zocalo } = medidas;
    const esc = (d) => P / (P + d);
    const sLejos = esc(FONDO);
    const R = (d) => { const s = esc(d); return { l: vx - HW * s, r: vx + HW * s, t: vy + techo * s, b: vy + suelo * s, z: vy + (suelo - zocalo) * s }; };
    const cerca = R(0), lejos = R(FONDO);
    const poly = (pts, fill) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
    ctx.fillStyle = "#3B3128"; ctx.fillRect(0, 0, w, h);
    // paredes: azul tinta, más oscuras hacia el fondo
    let g = ctx.createLinearGradient(cerca.l, 0, vx, 0); g.addColorStop(0, "#D8C6AA"); g.addColorStop(.7, "#AE9A7E"); g.addColorStop(1, "#7F6E59");
    poly([[cerca.l, cerca.t], [lejos.l, lejos.t], [lejos.l, lejos.b], [cerca.l, cerca.b]], g);
    g = ctx.createLinearGradient(cerca.r, 0, vx, 0); g.addColorStop(0, "#D3C1A5"); g.addColorStop(.7, "#AA967A"); g.addColorStop(1, "#7C6B56");
    poly([[cerca.r, cerca.t], [lejos.r, lejos.t], [lejos.r, lejos.b], [cerca.r, cerca.b]], g);
    // techo
    g = ctx.createLinearGradient(0, cerca.t, 0, lejos.t); g.addColorStop(0, "#C9B79C"); g.addColorStop(1, "#6F604E");
    poly([[cerca.l, cerca.t], [cerca.r, cerca.t], [lejos.r, lejos.t], [lejos.l, lejos.t]], g);
    // piso de madera oscura, con brillo de barniz en el centro
    g = ctx.createLinearGradient(0, cerca.b, 0, lejos.b); g.addColorStop(0, "#6E4C31"); g.addColorStop(1, "#2C1E14");
    poly([[cerca.l, cerca.b], [cerca.r, cerca.b], [lejos.r, lejos.b], [lejos.l, lejos.b]], g);
    g = ctx.createLinearGradient(cerca.l, 0, cerca.r, 0); g.addColorStop(0, "rgba(255,220,180,0)"); g.addColorStop(.5, "rgba(255,226,190,.08)"); g.addColorStop(1, "rgba(255,220,180,0)");
    poly([[cerca.l, cerca.b], [cerca.r, cerca.b], [lejos.r, lejos.b], [lejos.l, lejos.b]], g);
    // zócalos
    poly([[cerca.l, cerca.z], [lejos.l, lejos.z], [lejos.l, lejos.b], [cerca.l, cerca.b]], "rgba(120,100,78,.9)");
    poly([[cerca.r, cerca.z], [lejos.r, lejos.z], [lejos.r, lejos.b], [cerca.r, cerca.b]], "rgba(114,95,74,.9)");
    // tablas del piso
    ctx.strokeStyle = "rgba(0,0,0,.2)"; ctx.lineWidth = 1;
    for (let k = -12; k <= 12; k++) { const x = (k / 12) * HW; ctx.beginPath(); ctx.moveTo(vx + x, cerca.b); ctx.lineTo(vx + x * sLejos, lejos.b); ctx.stroke(); }
    // moldura para colgar cuadros a lo largo de cada pared, cerca del techo
    const yRiel = (sv) => vy + (techo + (suelo - techo) * .055) * sv;
    for (const lado of [-1, 1]) {
      const x0 = vx + lado * HW, x1 = vx + lado * HW * sLejos;
      ctx.strokeStyle = "rgba(70,55,42,.5)"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x0, yRiel(1) + 3); ctx.lineTo(x1, yRiel(sLejos) + 1); ctx.stroke();
      ctx.strokeStyle = "rgba(255,246,230,.55)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0, yRiel(1)); ctx.lineTo(x1, yRiel(sLejos)); ctx.stroke();
    }
    // rieles de luz en el techo, cerca de cada pared
    ctx.strokeStyle = "rgba(40,30,22,.45)"; ctx.lineWidth = 3;
    for (const f of [-.82, .82]) { ctx.beginPath(); ctx.moveTo(vx + HW * f, cerca.t); ctx.lineTo(vx + HW * f * sLejos, lejos.t); ctx.stroke(); }
    ctx.strokeStyle = "rgba(255,248,236,.18)"; ctx.lineWidth = 1;
    for (const f of [-.82, .82]) { ctx.beginPath(); ctx.moveTo(vx + HW * f, cerca.t + 2); ctx.lineTo(vx + HW * f * sLejos, lejos.t + 1); ctx.stroke(); }
    // juntas del piso y de las paredes que se acercan al caminar
    const off = ((cam % PASO) + PASO) % PASO;
    for (let d = PASO - off; d < FONDO; d += PASO / 2) {
      const r = R(d), a = Math.max(0, 1 - d / FONDO);
      ctx.strokeStyle = `rgba(0,0,0,${(.22 * a).toFixed(3)})`; ctx.lineWidth = Math.max(1, 3 * esc(d));
      ctx.beginPath(); ctx.moveTo(r.l, r.b); ctx.lineTo(r.r, r.b); ctx.stroke();
    }
    for (let d = PASO - off; d < FONDO; d += PASO) {
      const r = R(d), s = esc(d), a = Math.max(0, 1 - d / FONDO);
      ctx.strokeStyle = `rgba(90,70,50,${(.18 * a).toFixed(3)})`; ctx.lineWidth = Math.max(1, 3 * s);
      ctx.beginPath(); ctx.moveTo(r.l, r.t); ctx.lineTo(r.l, r.z); ctx.moveTo(r.r, r.t); ctx.lineTo(r.r, r.z); ctx.stroke();
    }
    // fondo del pasillo: casi negro, con un resplandor tibio de la sala siguiente
    poly([[lejos.l, lejos.t], [lejos.r, lejos.t], [lejos.r, lejos.b], [lejos.l, lejos.b]], "#5C4F41");
    const rg = ctx.createRadialGradient(vx, vy, 0, vx, vy, (lejos.r - lejos.l) * 1.6);
    rg.addColorStop(0, "rgba(255,226,180,.14)"); rg.addColorStop(1, "rgba(255,214,160,0)");
    ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
  };

  // SALIDA: al final del pasillo hay una pared con una puerta llena de luz crema; uno camina hacia ella y entra a la página
  const SALIDA = 1500;                          // cuánto se camina después de la última obra
  const CAM_FIN = (N - 1) * D + SALIDA;         // donde termina la cámara
  const PUERTA = CAM_FIN + 230;                 // distancia de la pared final desde el inicio
  const luzFinal = document.getElementById("luz-final");
  const dibujarPuerta = (cam) => {
    const dP = PUERTA - cam;
    if (dP > FONDO - 50) return;
    const { w, h, vx, vy, HW, techo, suelo, movil } = medidas;
    const s = P / (P + dP);
    const l = vx - HW * s, r = vx + HW * s, t = vy + techo * s, b = vy + suelo * s;
    // pared del fondo (beige), un poco iluminada por la puerta
    let g = ctx.createRadialGradient(vx, b, 0, vx, b, (r - l) * .7);
    g.addColorStop(0, "#E6D5BA"); g.addColorStop(1, "#A8957A");
    ctx.fillStyle = g; ctx.fillRect(l, t, r - l, b - t);
    // la puerta: abertura ancha y alta, llena de luz
    const pw = HW * (movil ? .62 : .5), ph = (suelo - techo) * .78;
    const dl = vx - pw * s, dr = vx + pw * s, dt = b - ph * s;
    ctx.save();
    ctx.shadowColor = "rgba(255,236,200,.9)"; ctx.shadowBlur = 60 * s + 10;
    g = ctx.createLinearGradient(0, dt, 0, b);
    g.addColorStop(0, "#FFF8EE"); g.addColorStop(1, "#FFF2E0");
    ctx.fillStyle = g; ctx.fillRect(dl, dt, dr - dl, b - dt);
    ctx.restore();
    // marco de la puerta
    ctx.strokeStyle = "rgba(120,98,74,.55)"; ctx.lineWidth = Math.max(1, 8 * s);
    ctx.strokeRect(dl, dt, dr - dl, b - dt);
    // la luz que entra al pasillo por la puerta, sobre el piso
    ctx.save(); ctx.beginPath(); ctx.rect(0, b, w, h - b); ctx.clip(); ctx.globalCompositeOperation = "lighter";
    g = ctx.createRadialGradient(vx, b, 0, vx, b, (dr - dl) * 1.1);
    g.addColorStop(0, "rgba(255,236,200,.3)"); g.addColorStop(1, "rgba(255,236,200,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(vx, b, (dr - dl) * 1.1, (dr - dl) * .45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // letrero sobre la puerta: el título de la siguiente sección
    const fs = Math.max(8, (movil ? 64 : 78) * s);
    ctx.fillStyle = "#2B2C4F"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.font = `600 ${fs.toFixed(1)}px "Dancing Script", cursive`;
    ctx.fillText("Elige dónde quieres verlo", vx, dt - fs * .5);
    ctx.font = `500 ${(fs * .26).toFixed(1)}px "DM Sans", sans-serif`;
    ctx.fillStyle = "#5D5E86";
    ctx.fillText("SALA 2 · LIENZOS, RETABLOS, FUNDAS Y ADORNOS", vx, dt - fs * 1.55);
    // al llegar, la luz de la puerta llena la pantalla
    const k = Math.max(0, Math.min(1, (cam - ((N - 1) * D + SALIDA * .1)) / (SALIDA * .5)));
    luzFinal.style.opacity = (k * k * (3 - 2 * k)).toFixed(3);
  };

  let actual = -1;
  const suave = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const GIRO_FINAL = 18;  // grados que le quedan a la obra cuando ya está de frente (no queda del todo plana)
  const pintar = (cam) => {
    const { vx, vy, HW, techo, suelo, tamaños, movil, w, h } = medidas;
    ctx.clearRect(0, 0, w, h);
    dibujarPasillo(cam);
    dibujarPuerta(cam);
    const proy = (X, Y, d) => { const s = P / (P + d); return [vx + X * s, vy + Y * s, s]; };
    const datos = els.map((el, i) => {
      const d = VER + i * D - cam;               // distancia desde la cámara hasta la bisagra
      const lado = i % 2 === 0 ? 1 : -1;         // 1: pared derecha, -1: pared izquierda
      let op;
      if (d > VER) op = Math.max(0, 1 - (d - VER) / (D * 2.6));
      else op = Math.max(0, Math.min(1, (d - 120) / (VER - 120)));
      // giro: pegada a la pared (90°) cuando está lejos, casi de frente al llegar
      const k = suave(1 - (d - VER) / (D * .7));
      const phi = 90 - (90 - GIRO_FINAL) * k;
      const luz = op * (.22 + .78 * k);      // el foco se prende del todo al llegar a la obra
      return { el, i, d, lado, op, phi, luz, redonda: !!ITEMS[i].redonda, ...tamaños[i] };
    });
    // en el canvas: la luz de cada foco se SUMA (modo "lighter"), como luz de verdad sobre la pared y el piso
    for (const o of [...datos].reverse()) {
      if (o.d < 130 || o.op <= .01) continue;
      const rad = o.phi * Math.PI / 180;
      const xBis = o.lado * HW, xLejos = o.lado * (HW - o.pw * Math.cos(rad)), dLejos = o.d + o.pw * Math.sin(rad);
      const xC = (xBis + xLejos) / 2, dC = (o.d + dLejos) / 2;
      const [cx, cy, sc] = proy(xC, 0, dC);
      const [lx, yTecho] = proy(o.lado * HW * .82, techo, dC);   // el foco cuelga del riel del techo
      const [, ySuelo] = proy(xC, suelo, dC);
      const [pxW, pyW] = proy(o.lado * HW, 0, dC);                 // punto de la pared a la altura de la obra
      const [b1x, b1y] = proy(xBis, -o.ph / 2, o.d), [b2x, b2y] = proy(xLejos, -o.ph / 2, dLejos);
      const [, t1] = proy(xBis, techo, o.d), [, t2] = proy(xLejos, techo, dLejos);
      const ancho = Math.max(Math.abs(b1x - b2x), 6), alto = o.ph * sc;
      const L = o.luz;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      // baño de luz en la pared alrededor de la obra (óvalo tibio, más fuerte arriba)
      let g = ctx.createRadialGradient(pxW, pyW - alto * .15, 0, pxW, pyW - alto * .15, alto * 1.15);
      g.addColorStop(0, `rgba(255,232,196,${(.42 * L).toFixed(3)})`); g.addColorStop(.5, `rgba(255,220,176,${(.16 * L).toFixed(3)})`); g.addColorStop(1, "rgba(255,190,130,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(pxW, pyW - alto * .15, Math.max(ancho, alto * .35) * 1.4, alto * 1.15, 0, 0, Math.PI * 2); ctx.fill();
      // haz de luz desde el foco hasta la obra (polvo en el aire)
      g = ctx.createLinearGradient(lx, yTecho, cx, cy);
      g.addColorStop(0, `rgba(255,236,205,${(.14 * L).toFixed(3)})`); g.addColorStop(1, "rgba(255,236,205,0)");
      ctx.fillStyle = g; ctx.beginPath();
      ctx.moveTo(lx - 10 * sc, yTecho + 16 * sc); ctx.lineTo(lx + 10 * sc, yTecho + 16 * sc);
      ctx.lineTo(cx + ancho * .55, cy + alto * .5); ctx.lineTo(cx - ancho * .55, cy + alto * .5); ctx.closePath(); ctx.fill();
      // luz que rebota en el piso barnizado
      g = ctx.createRadialGradient(cx, ySuelo, 0, cx, ySuelo, ancho * .8);
      g.addColorStop(0, `rgba(255,190,120,${(.08 * L).toFixed(3)})`); g.addColorStop(1, "rgba(255,200,140,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, ySuelo, ancho * .8, Math.max(3, 34 * sc), 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // sombra del cuadro sobre la pared (la luz viene de arriba): cae por debajo y detrás del marco
      {
        const yOff = movil ? -10 : 0;
        const sep = Math.cos(rad);                              // qué tanto se separó de la pared
        const dEnd = o.d + o.pw * Math.sin(rad) * .98;
        const caida = (28 + 90 * sep) * (medidas.h / 900);
        // sombra ovalada y difusa en la pared, justo debajo de la obra
        const [sx1, sy] = proy(o.lado * HW, o.ph / 2 + yOff + caida * .3, o.d + o.pw * .1);
        const [sx2] = proy(o.lado * HW, o.ph / 2 + yOff + caida * .3, dEnd);
        const [, sScale] = [0, P / (P + (o.d + dEnd) / 2)];
        const rx = Math.max(Math.abs(sx2 - sx1) / 2 + 30 * sScale, 8), ry = Math.max((caida * .7 + 30) * sScale, 6);
        const scx = (sx1 + sx2) / 2;
        ctx.save(); ctx.globalAlpha = o.op * (.35 + .25 * sep);
        ctx.translate(scx, sy); ctx.scale(1, ry / rx);
        const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        sg.addColorStop(0, "rgba(48,32,20,.55)"); sg.addColorStop(.55, "rgba(48,32,20,.22)"); sg.addColorStop(1, "rgba(48,32,20,0)");
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.save(); ctx.globalAlpha = o.op;
      // cables de acero: del gancho en la moldura a la prensa en el marco; se inclinan cuando el cuadro se separa de la pared
      for (const f of (o.redonda ? [.3, .7] : [.16, .84])) {
        const yOff = movil ? -10 : 0;
        const borde = o.redonda ? o.ph * (.5 - Math.sqrt(.25 - (f - .5) ** 2)) : 0;   // en las redondas, el punto sobre el círculo
        const [ax, ay, as] = proy(o.lado * HW, medidas.riel, o.d + o.pw * f);
        const [mx, my, ms] = proy(o.lado * (HW - o.pw * f * Math.cos(rad)), -o.ph / 2 + yOff + borde, o.d + o.pw * f * Math.sin(rad));
        const grosor = Math.max(.7, 1.6 * (as + ms) / 2);
        ctx.lineCap = "round";
        ctx.strokeStyle = "rgba(38,32,28,.75)"; ctx.lineWidth = grosor;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(mx, my); ctx.stroke();
        ctx.strokeStyle = `rgba(255,246,226,${(.25 + .45 * L).toFixed(3)})`; ctx.lineWidth = grosor * .45;   // brillo del acero
        ctx.beginPath(); ctx.moveTo(ax + grosor * .3, ay); ctx.lineTo(mx + grosor * .3, my); ctx.stroke();
        // gancho en la moldura
        ctx.fillStyle = "#3B342D"; ctx.beginPath(); ctx.roundRect(ax - 4 * as, ay - 3 * as, 8 * as, 12 * as, 2 * as); ctx.fill();
        ctx.fillStyle = "rgba(255,240,215,.35)"; ctx.fillRect(ax - 3 * as, ay - 2 * as, 2 * as, 9 * as);
        // prensa en el marco
        ctx.fillStyle = "#2E2924"; ctx.beginPath(); ctx.roundRect(mx - 3 * ms, my - 11 * ms, 6 * ms, 13 * ms, 1.5 * ms); ctx.fill();
      }
      // vástago del foco hasta el riel del techo
      ctx.strokeStyle = "#1F2040"; ctx.lineWidth = Math.max(1, 3 * sc);
      ctx.beginPath(); ctx.moveTo(lx, yTecho - 10 * sc); ctx.lineTo(lx, yTecho + 4 * sc); ctx.stroke();
      // el foco: cuerpo negro inclinado hacia la obra, con el lente encendido
      ctx.translate(lx, yTecho); ctx.rotate(-o.lado * .5);
      ctx.fillStyle = "#2B2C4F"; ctx.beginPath(); ctx.roundRect(-12 * sc, 0, 24 * sc, 34 * sc, 5 * sc); ctx.fill();
      ctx.shadowColor = `rgba(255,224,170,${L.toFixed(3)})`; ctx.shadowBlur = 24 * sc * L + 2;
      ctx.fillStyle = `rgba(255,240,205,${(.35 + .65 * L).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(0, 34 * sc, 10 * sc, 4 * sc, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // las obras: elementos con transformación 3D, la bisagra en la pared
    for (const o of datos) {
      const { el, d, lado, op, phi, pw, ph, luz } = o;
      if (op <= .01 || d < 130) { el.style.visibility = "hidden"; continue; }
      const izq = lado === 1 ? vx + HW - pw : vx - HW;   // borde izquierdo del elemento antes de girar
      el.style.visibility = "visible";
      el.style.opacity = op.toFixed(3);
      el.style.zIndex = String(10000 - Math.round(d));
      el.style.transformOrigin = lado === 1 ? "100% 50%" : "0% 50%";
      el.style.transform = `translate3d(${izq.toFixed(1)}px, ${(vy - ph / 2 - (movil ? 10 : 0)).toFixed(1)}px, ${(-d).toFixed(1)}px) rotateY(${(-lado * phi).toFixed(2)}deg)`;
      el.style.filter = `brightness(${(.5 + .58 * luz / Math.max(op, .01)).toFixed(3)}) saturate(${(.75 + .3 * luz / Math.max(op, .01)).toFixed(3)})`;
      el.style.setProperty("--luz", (luz / Math.max(op, .01)).toFixed(3));
    }
    const i = Math.max(0, Math.min(N - 1, Math.round(cam / D)));
    const cerca = Math.abs(cam - i * D) < D * .28;
    // solo la ficha que se ve se puede enfocar y la lee el lector de pantalla
    cartelas.forEach((c, k) => {
      const on = cerca && k === i;
      if (c.classList.contains("on") === on && c.inert === !on) return;
      c.classList.toggle("on", on); c.inert = !on; c.setAttribute("aria-hidden", String(!on));
    });
    fichas.classList.toggle("derecha", !movil && i % 2 === 1);
    if (i !== actual) { actual = i; marcas.forEach((m, k) => m.classList.toggle("on", k === i)); }
    titulo.style.opacity = Math.max(0, Math.min(1, 1 - cam / (D * .35))).toFixed(3);
    titulo.style.visibility = cam > D * .35 ? "hidden" : "visible";
  };

  // la ficha va del lado contrario a la obra
  const estado = { cam: 0 };
  // el alto de la primera ficha: el aviso "Baja para recorrer" se pone justo encima (pasillo.css)
  const medirFicha = () => seccion.style.setProperty("--alto-ficha", cartelas[0].offsetHeight + "px");
  medirFicha(); medir(); pintar(0);
  // solo se vuelve a dibujar si cambió el tamaño de verdad (girar el celular, cambiar la ventana),
  // no cada vez que la barra del navegador aparece o se esconde
  let tamaño = innerWidth + "x" + seccion.clientHeight;
  addEventListener("resize", () => {
    const nuevo = innerWidth + "x" + seccion.clientHeight;
    if (nuevo === tamaño) return;
    tamaño = nuevo;
    medirFicha(); medir(); pintar(estado.cam);
  });
  // cuando cargan las letras el título cambia de alto: se vuelve a medir
  document.fonts?.ready.then(() => { medirFicha(); medir(); pintar(estado.cam); });
  if (!window.gsap) return;
  gsap.registerPlugin(ScrollTrigger);
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // RITMO del recorrido: cambie estos números para hacerlo más rápido o más lento
  const RITMO = {
    pantallasPorObra: 1.15, // cuánto hay que bajar (en alturas de pantalla) para pasar de una obra a la siguiente
    pausa: .4,              // parte de ese tramo en que uno se queda quieto frente a la obra (0 a .8)
    caminar: 1.1,           // segundos que tarda el paso en alcanzar al scroll (más alto = más suave y lento)
    iman: .25,              // segundos que espera antes de acomodarse solo frente a la obra más cercana
  };
  // dentro de cada tramo: quieto al principio y al final (frente a las obras), caminando en el medio
  const S = N;   // tramos: uno entre cada par de obras y uno más para salir por la puerta
  const enCam = (x) => x <= N - 1 ? x * D : (N - 1) * D + (x - (N - 1)) * SALIDA;
  const recorrido = (p) => {
    const x = p * S, tramo = Math.min(S - 1, Math.floor(x)), f = x - tramo, m = RITMO.pausa / 2;
    const t = f <= m ? 0 : f >= 1 - m ? 1 : suave((f - m) / (1 - RITMO.pausa));
    return enCam(tramo + t);
  };
  const aviso = document.getElementById("aviso");
  document.documentElement.classList.add("pasillo-activo");   // la sección siguiente sube sobre la luz crema (pasillo.css)
  ScrollTrigger.create({
    trigger: ".pasillo", pin: true, start: "top top", end: () => "+=" + innerHeight * S * RITMO.pantallasPorObra,
    snap: { snapTo: 1 / S, duration: { min: .4, max: 1.2 }, delay: RITMO.iman, ease: "power2.inOut", inertia: false },
    onUpdate: (st) => {
      aviso.classList.toggle("fuera", st.progress > .015);
      const destino = quieto ? enCam(Math.round(st.progress * S)) : recorrido(st.progress);
      if (quieto) { estado.cam = destino; pintar(destino); }
      else gsap.to(estado, { cam: destino, duration: RITMO.caminar, ease: "power2.out", overwrite: true, onUpdate: () => pintar(estado.cam) });
    },
  });
  // si está la entrada del logo (js/intro.js), el título y los pasos esperan a que termine
  if (!quieto) (window.introLista || Promise.resolve()).then(() => {
    gsap.from("#bloque-titulo > *", { y: 18, autoAlpha: 0, duration: .8, stagger: .08, ease: "power3.out", delay: .1 });
    // al entrar, uno da unos pasos hacia la primera obra
    gsap.fromTo(estado, { cam: -900 }, { cam: 0, duration: 1.8, ease: "power3.out", onUpdate: () => pintar(estado.cam) });
  });
})();
})();
