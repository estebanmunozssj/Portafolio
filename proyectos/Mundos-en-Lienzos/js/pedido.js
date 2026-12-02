'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Arma tu pedido
   "Arma tu pedido" (cierre de la página): con lo que escoge la persona se
   cambia el cuadro del caballete (forma, foto, nombre, precio) y se escribe
   el mensaje de WhatsApp listo para enviar. Precios y medidas: los mismos de
   la sección de tamaños. Sin JS el formulario no aparece y queda el botón.
   ========================================================= */

(function () {
    const zona = document.querySelector("[data-pedido]");
    if (!zona) return;

    const formulario = zona.querySelector(".pedido__formulario");
    const grupoTam = zona.querySelector("[data-grupo-tam]");
    const nombreCampo = zona.querySelector("#pedido-nombre");
    const pieza = zona.querySelector(".caballete__pieza");
    const foto = zona.querySelector(".caballete__foto");
    const nombre = zona.querySelector(".caballete__nombre");
    const precio = zona.querySelector(".caballete__precio b");
    const precioDesde = zona.querySelector(".caballete__precio small");
    const fecha = zona.querySelector(".caballete__fecha");
    const burbuja = zona.querySelector(".pedido__burbuja");
    const boton = zona.querySelector(".pedido__boton");
    const subir = zona.querySelector(".pedido__subir");
    const archivo = zona.querySelector(".pedido__archivo");
    const subirTexto = zona.querySelector(".pedido__subir-texto");
    const quitar = zona.querySelector(".pedido__quitar");
    const nota = zona.querySelector(".pedido__subir-nota");
    const NOTA = nota.textContent;
    const simulacion = zona.querySelector(".caballete__simulacion");

    // la foto de la persona ya "pintada" (data URL); vacía si no ha subido
    let fotoUsuario = "";

    const TAMANOS = {
        lienzo: {
            pequeno: ["pequeño (12,7 × 17,8 cm)", 55000],
            mediano: ["mediano (23 × 30 cm)", 70000],
            grande: ["grande (30,5 × 30,5 cm)", 100000]
        },
        retablo: {
            pequeno: ["pequeño (19 × 19 cm)", 55000],
            mediano: ["mediano (25 × 25 cm)", 65000],
            grande: ["grande (35 × 40 cm)", 120000]
        },
        maceta: {
            pequeno: ["pequeña (12 cm)", 67000],
            mediano: ["mediana (17 cm)", 80000],
            grande: ["grande (20 cm)", 92000]
        }
    };
    const SIN_TAMANO = { funda: 80000, adorno: 25000 };

    const MATERIAL = {
        lienzo: "un retrato en lienzo",
        retablo: "un retablo en madera",
        maceta: "una maceta de barro",
        funda: "una funda de celular",
        adorno: "un adorno de Navidad"
    };
    const QUE = {
        mascota: "de mi mascota",
        persona: "de una persona",
        familia: "de mi familia",
        lugar: "de una casa o lugar especial"
    };
    // "Otra cosa" (diseño libre): se nombra solo la pieza, sin "retrato"
    const PIEZA = {
        lienzo: "un lienzo",
        retablo: "un retablo en madera",
        maceta: "una maceta de barro",
        funda: "una funda de celular",
        adorno: "un adorno de Navidad"
    };
    const CUANDO = {
        // [lo que dice el mensaje, la etiqueta del caballete, su icono de img/iconos.svg]
        navidad: ["Es para Navidad 🎄", "Para Navidad", "arbol"],
        cumple: ["Es para un cumpleaños 🎂", "Para un cumpleaños", "pastel"],
        regalo: ["Es para un regalo 🎁", "Para regalar", "regalo"],
        sinafan: ["", "", ""]
    };
    const FOTOS = {
        lienzo: { mascota: "lienzo-ares", persona: "persona-por-siempre", familia: "persona-familia", lugar: "lugar-paisaje-cafetero", otro: "otro-florero" },
        retablo: { mascota: "retablo-pandebono", persona: "persona-por-siempre", familia: "persona-familia", lugar: "lugar-piamonte", otro: "retablo-loro-azul" },
        maceta: "maceta-perro-negro",
        funda: "funda-whanda",
        adorno: "adorno-vino"
    };

    const pesos = function (n) {
        return "$" + n.toLocaleString("es-CO").replace(/,/g, ".");
    };
    const valor = function (nombreCampo) {
        const marcado = formulario.querySelector('input[name="' + nombreCampo + '"]:checked');
        return marcado ? marcado.value : "";
    };

    let fotoActual = "";

    function actualizar() {
        const que = valor("que");
        const en = valor("en");
        const tam = valor("tam");
        const cuando = valor("cuando");
        const texto = nombreCampo.value.trim().slice(0, 20);

        // tamaño solo para lienzo, retablo y maceta
        const conTamano = Boolean(TAMANOS[en]);
        grupoTam.hidden = !conTamano;

        // Se cotiza con Dahiana: otro tamaño, otra cosa (diseño libre) o una funda
        // que no es de una mascota (con más detalle sube el precio)
        const otroTamano = conTamano && tam === "otro";
        const seCotiza = otroTamano || que === "otro" || (en === "funda" && que !== "mascota");

        let detalleTam = "";
        let total = 0;
        if (otroTamano) {
            detalleTam = " de otro tamaño (te digo la medida)";
        } else if (conTamano) {
            detalleTam = " " + TAMANOS[en][tam][0];
            total = TAMANOS[en][tam][1];
        } else {
            total = SIN_TAMANO[en];
        }

        // el cuadro del caballete
        pieza.dataset.forma = en;
        pieza.classList.toggle("con-foto-usuario", Boolean(fotoUsuario));
        pieza.dataset.tam = conTamano && !otroTamano ? tam : "mediano";
        const nombreFoto = fotoUsuario ? "usuario" : (typeof FOTOS[en] === "string" ? FOTOS[en] : FOTOS[en][que]);
        if (nombreFoto !== fotoActual) {
            fotoActual = nombreFoto;
            pieza.classList.add("esta-cambiando");
            setTimeout(function () {
                foto.src = fotoUsuario || "img/" + nombreFoto + "-800.avif";
                pieza.classList.remove("esta-cambiando");
            }, 220);
        }
        nombre.hidden = !texto;
        nombre.textContent = texto;
        precioDesde.hidden = seCotiza;
        precio.textContent = seCotiza ? "Se cotiza" : pesos(total);
        fecha.querySelector("[data-fecha-texto]").textContent = CUANDO[cuando][1];
        if (CUANDO[cuando][2]) fecha.querySelector("[data-fecha-icono]").setAttribute("href", "img/iconos.svg#i-" + CUANDO[cuando][2]);
        fecha.hidden = !CUANDO[cuando][1];

        // el mensaje
        // Los precios son base (cambian según el detalle): el mensaje siempre pide
        // la cotización y, si hay precio, dice cuál vio para que Dahiana sepa de dónde parte
        let mensaje = "Hola Dahiana 👋 Vengo de la página web. Quiero cotizar ";
        mensaje += que === "otro" ? PIEZA[en] + detalleTam + " con un diseño libre" : MATERIAL[en] + detalleTam + " " + QUE[que];
        if (texto) mensaje += ' con el nombre "' + texto + '"';
        if (!seCotiza) mensaje += " (precio base " + pesos(total) + ")";
        mensaje += ".";
        // "un adorno de Navidad… Es para Navidad" sobra: no se repite
        if (CUANDO[cuando][0] && !(en === "adorno" && cuando === "navidad")) {
            mensaje += " " + CUANDO[cuando][0] + ".";
        }
        mensaje += que === "otro" ? " Te cuento la idea." : " Te mando la foto.";

        burbuja.textContent = mensaje;
        boton.href = "https://wa.me/573157349489?text=" + encodeURIComponent(mensaje);
    }

    /* ---------- "Prueba con tu foto": efecto de pintura al óleo ----------
       Todo pasa en el navegador: la foto se achica a 720 px, se le aplica un
       filtro Kuwahara (el que hace ver las fotos como pinceladas de óleo) y
       se le sube un poco el color. No se manda a ningún servidor. */

    function pintarFoto(imagen) {
        const MAX = 720;
        const escala = Math.min(1, MAX / Math.max(imagen.naturalWidth, imagen.naturalHeight));
        const w = Math.max(1, Math.round(imagen.naturalWidth * escala));
        const h = Math.max(1, Math.round(imagen.naturalHeight * escala));
        const lienzo = document.createElement("canvas");
        lienzo.width = w;
        lienzo.height = h;
        const ctx = lienzo.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(imagen, 0, 0, w, h);
        const datos = ctx.getImageData(0, 0, w, h);
        const px = datos.data;

        // tablas de sumas para sacar promedio y varianza de cada cuadrante rápido
        const W = w + 1;
        const sR = new Float64Array(W * (h + 1));
        const sG = new Float64Array(W * (h + 1));
        const sB = new Float64Array(W * (h + 1));
        const sL = new Float64Array(W * (h + 1));
        const sL2 = new Float64Array(W * (h + 1));
        for (let y = 0; y < h; y++) {
            let r = 0, g = 0, b = 0, l = 0, l2 = 0;
            for (let x = 0; x < w; x++) {
                const i = (y * w + x) * 4;
                const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
                r += px[i]; g += px[i + 1]; b += px[i + 2]; l += lum; l2 += lum * lum;
                const k = (y + 1) * W + (x + 1);
                const arriba = y * W + (x + 1);
                sR[k] = sR[arriba] + r; sG[k] = sG[arriba] + g; sB[k] = sB[arriba] + b;
                sL[k] = sL[arriba] + l; sL2[k] = sL2[arriba] + l2;
            }
        }
        const suma = function (t, x0, y0, x1, y1) {
            return t[(y1 + 1) * W + (x1 + 1)] - t[y0 * W + (x1 + 1)] - t[(y1 + 1) * W + x0] + t[y0 * W + x0];
        };

        const R = Math.max(2, Math.round(Math.min(w, h) / 150)); // tamaño de la pincelada
        const salida = ctx.createImageData(w, h);
        const o = salida.data;
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                let mejor = Infinity, mr = 0, mg = 0, mb = 0;
                for (let q = 0; q < 4; q++) {
                    const x0 = Math.max(0, q % 2 ? x : x - R);
                    const x1 = Math.min(w - 1, q % 2 ? x + R : x);
                    const y0 = Math.max(0, q < 2 ? y - R : y);
                    const y1 = Math.min(h - 1, q < 2 ? y : y + R);
                    const n = (x1 - x0 + 1) * (y1 - y0 + 1);
                    const media = suma(sL, x0, y0, x1, y1) / n;
                    const varianza = suma(sL2, x0, y0, x1, y1) / n - media * media;
                    if (varianza < mejor) {
                        mejor = varianza;
                        mr = suma(sR, x0, y0, x1, y1) / n;
                        mg = suma(sG, x0, y0, x1, y1) / n;
                        mb = suma(sB, x0, y0, x1, y1) / n;
                    }
                }
                // se deja un 22 % de la foto original para no perder los ojos y la boca
                const i = (y * w + x) * 4;
                mr = mr * 0.78 + px[i] * 0.22;
                mg = mg * 0.78 + px[i + 1] * 0.22;
                mb = mb * 0.78 + px[i + 2] * 0.22;
                // más color y un poco más de contraste, como la pintura acrílica
                const gris = 0.299 * mr + 0.587 * mg + 0.114 * mb;
                o[i] = Math.min(255, Math.max(0, (gris + (mr - gris) * 1.3 - 128) * 1.08 + 128));
                o[i + 1] = Math.min(255, Math.max(0, (gris + (mg - gris) * 1.3 - 128) * 1.08 + 128));
                o[i + 2] = Math.min(255, Math.max(0, (gris + (mb - gris) * 1.3 - 128) * 1.08 + 128));
                o[i + 3] = 255;
            }
        }
        ctx.putImageData(salida, 0, 0);
        return lienzo.toDataURL("image/jpeg", 0.88);
    }

    function mostrarNota(texto, esError) {
        nota.textContent = texto;
        nota.classList.toggle("es-error", Boolean(esError));
    }

    archivo.addEventListener("change", function () {
        const elegido = archivo.files && archivo.files[0];
        if (!elegido) return;
        if (!elegido.type.startsWith("image/") && !/\.(heic|heif)$/i.test(elegido.name)) {
            mostrarNota("Ese archivo no es una foto. Prueba con una imagen de tu galería.", true);
            return;
        }
        const url = URL.createObjectURL(elegido);
        const imagen = new Image();
        pieza.classList.add("esta-pintando");
        subirTexto.textContent = "Pintando tu foto…";
        imagen.onload = function () {
            // se deja respirar a la pantalla para que se vea "Pintando…"
            setTimeout(function () {
                try {
                    fotoUsuario = pintarFoto(imagen);
                    fotoActual = "";
                    simulacion.hidden = false;
                    quitar.hidden = false;
                    subirTexto.textContent = "Probar con otra foto";
                    mostrarNota(NOTA, false);
                    actualizar();
                } catch (error) {
                    mostrarNota("No pude pintar esa foto. Prueba con otra.", true);
                    subirTexto.textContent = "Prueba con tu foto";
                }
                pieza.classList.remove("esta-pintando");
                URL.revokeObjectURL(url);
            }, 60);
        };
        imagen.onerror = function () {
            pieza.classList.remove("esta-pintando");
            URL.revokeObjectURL(url);
            subirTexto.textContent = "Prueba con tu foto";
            mostrarNota("Tu navegador no pudo abrir esa foto (a veces pasa con fotos HEIC del iPhone). Prueba con una captura o con otra foto.", true);
        };
        imagen.src = url;
        archivo.value = "";
    });

    quitar.addEventListener("click", function () {
        fotoUsuario = "";
        fotoActual = "";
        simulacion.hidden = true;
        quitar.hidden = true;
        subirTexto.textContent = "Prueba con tu foto";
        actualizar();
    });

    subir.hidden = false;
    formulario.hidden = false;
    zona.classList.add("pedido--activo");
    formulario.addEventListener("input", actualizar);
    formulario.addEventListener("change", actualizar);
    formulario.addEventListener("submit", function (e) { e.preventDefault(); });
    actualizar();
})();
