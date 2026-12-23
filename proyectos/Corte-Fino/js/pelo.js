'use strict';

/* =========================================================
   PELO DE LA PORTADA
   Miles de pelos dibujados con la tarjeta gráfica (WebGL 2).
   - Al abrir, el logo sale motilado en el pelo, de izquierda a derecha
   - En computador se motila con el mouse. En celular, al deslizar la página
     hacia abajo o pasando el dedo de lado. El pelo cae, se ve el forro negro con las CF
     en plata y vuelve a crecer
   - El logo es de cromo: refleja una luz que pasa sola y que también sigue el mouse o el deslizado
     (la forma del metal la calcula js/relieve.js)
   - Una sola pieza va engastada en diamantes, y las puntas sueltan un destello cuando les pasa la luz
   - Hacia abajo el pelo se degrada hasta la piel, donde van el texto y los botones

   El lugar y el tamaño del logo los manda el CSS (.portada__logo): aquí solo se copian.
   Si el navegador no puede con WebGL, queda la imagen normal del logo.
   ========================================================= */

(() => {
    /* ===== AJUSTES: aquí se cambia cómo se ve ===== */
    const PELOS_POR_PIXEL = 0.036;   // Qué tan tupido
    const MAX_PELOS = 42000;
    const LARGO = 88;                // Largo del pelo, en pixeles
    const ANCHO_CUCHILLA = 34;       // Radio de lo que motila el dedo
    const SEGUNDOS_EN_CRECER = 9;
    const SEGUNDOS_LOGO = 1.5;       // Lo que se demora en motilarse el logo
    const FORRO = 84;                // Cada cuánto se repite el estampado de las CF, en pixeles
    const PIEDRA = 5.5;              // Tamaño de cada diamante, en pixeles
    const PUNTAS = 6;                // Cuántas puntas del logo destellan
    const CELDA = 6;                 // Tamaño de la cuadrícula que recuerda dónde se cortó

    const portada = document.querySelector('.portada');
    const lienzo = document.getElementById('pelo');
    const logo = document.querySelector('.portada__logo');
    if (!portada || !lienzo || !logo) return;

    const gl = lienzo.getContext('webgl2', { alpha: false, antialias: true });
    if (!gl) return;

    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ===== PROGRAMAS DE LA TARJETA GRÁFICA ===== */

    const COMUN = `#version 300 es
        precision highp float;
        uniform vec2 uTam;        // Tamaño de la portada en pixeles
        uniform float uTiempo;    // Segundos desde que abrió
        uniform float uLogo;      // Por dónde va el corte del logo, en pixeles
        uniform vec2 uDedo;
        uniform float uLuz;       // Qué tan prendida está la luz del dedo
        uniform sampler2D uMascara;
        uniform sampler2D uCorte;
        const vec3 PLATA = vec3(0.90, 0.93, 1.0);
        const vec3 NEGRO = vec3(0.039, 0.039, 0.043);
        // Largo del pelo según la altura: entero arriba, cero abajo (el degradado del barbero)
        float degradado(float y) {
            return 1.0 - smoothstep(FADE_DESDE, FADE_HASTA, y / uTam.y);
        }
    `;

    // Lo de abajo: negro, cromo donde va el logo y el forro de CF donde se motiló
    const PIEL_VERTICE = `
        void main() {
            vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
            gl_Position = vec4(p, 0.999, 1.0);
        }`;

    const PIEL_COLOR = `
        uniform float uDpr;
        uniform vec4 uCaja;       // Dónde está el logo: x, y, ancho, alto
        uniform float uReflejo;   // Cuánto se ha corrido la luz con el mouse o al deslizar
        uniform sampler2D uRelieve;
        uniform sampler2D uForro;
        out vec4 color;

        // Lo que refleja el cromo: arriba un estudio claro, un horizonte nítido y abajo el piso oscuro
        float estudio(float e) {
            float cielo = mix(1.0, 0.66, smoothstep(0.0, 0.75, e)) + 0.45 * smoothstep(0.85, 1.25, e);
            float piso = mix(0.30, 0.82, smoothstep(0.0, 0.85, -e));
            return mix(piso, cielo, smoothstep(-0.07, 0.07, e));
        }

        // Un destello a 36 grados que cruza la portada cada tantos segundos
        float destello(vec2 p, float grosor) {
            float eje = (p.x * 0.588 + p.y * 0.809) / (uTam.x * 0.588 + uTam.y * 0.809);
            float va = fract(uTiempo / 5.5) * 2.4 - 0.5;
            return exp(-pow((eje - va) / grosor, 2.0));
        }

        float azar(vec2 v) { return fract(sin(dot(v, vec2(41.31, 289.17))) * 43758.5); }

        // Diamantes redondos en filas intercaladas, como un pavé de joyería
        vec3 diamantes(vec2 p) {
            vec2 g = p / float(PIEDRA);
            g.y /= 0.866;
            float fila = floor(g.y);
            g.x += 0.5 * mod(fila, 2.0);
            vec2 piedra = vec2(floor(g.x), fila);
            vec2 l = (fract(g) - 0.5) * vec2(2.0, 1.732);
            float r = length(l);
            // Cada piedra tiene 8 facetas y una mesa en el centro; cada una prende con la luz en otro momento
            float faceta = r < 0.42 ? 8.0 : floor((atan(l.y, l.x) / 6.2832 + 0.5) * 8.0);
            float suerte = azar(piedra + faceta * 7.3);
            float gira = suerte * 6.2832 + uTiempo * (0.5 + suerte) + uReflejo * 16.0;
            float pasa = destello(p, 0.06);
            float chispa = pow(0.5 + 0.5 * sin(gira + pasa * 5.0), mix(7.0, 2.5, pasa)); // Con la luz encima prenden más facetas, pero nunca todas
            float luz = 0.22 + 0.42 * azar(piedra * 1.7 + faceta) + 1.1 * chispa;
            // El fuego del diamante: un toque de color, solo en las facetas prendidas
            vec3 fuego = 0.5 + 0.5 * cos(6.2832 * (suerte + vec3(0.0, 0.33, 0.67)));
            vec3 c = mix(vec3(0.86, 0.93, 1.0), 0.55 + 0.6 * fuego, 0.35 * chispa) * luz;
            return mix(c, vec3(0.10, 0.11, 0.13), smoothstep(0.86, 1.02, r)); // Entre piedra y piedra, sombra
        }

        vec3 cromo(vec2 p) {
            vec2 q = (p - uCaja.xy) / uCaja.zw;
            vec4 relieve = texture(uRelieve, q);
            vec3 n = vec3(relieve.xy, sqrt(max(0.0, 1.0 - dot(relieve.xy, relieve.xy))));
            vec3 r = vec3(2.0 * n.z * n.xy, 2.0 * n.z * n.z - 1.0);
            float e = -r.y * 0.85 - r.x * 0.45 + (0.62 - q.y) * 0.55 + (q.x - 0.5) * 0.25 + uReflejo;
            float luz = estudio(e);
            // Las cajas de luz: puntos blancos en los filos que miran arriba
            luz += 0.7 * smoothstep(0.90, 0.99, dot(r, normalize(vec3(-0.5, -0.75, 0.42))));
            luz += destello(p, 0.035) * (0.35 + 0.65 * n.z) * 0.55;
            // El pelo le hace un poquito de sombra al borde
            luz *= mix(0.55, 1.0, smoothstep(0.0, 2.5, relieve.z));
            vec3 metal = mix(vec3(0.80, 0.87, 1.0), vec3(1.0, 0.995, 0.98), clamp(luz, 0.0, 1.0)) * luz;
            // Las piedras dejan un marco de cromo alrededor
            float engaste = step(0.5, relieve.w) * smoothstep(2.0, 2.8, relieve.z);
            return engaste > 0.0 ? mix(metal, diamantes(p), engaste) : metal;
        }

        // Forro de charol negro con las CF en plata, realzadas
        vec3 forro(vec2 p) {
            vec2 t = p / float(FORRO);
            float figura = texture(uForro, t).r;
            float filo = figura - texture(uForro, t + vec2(1.1, 1.5) / float(FORRO)).r;
            vec2 d = p - uDedo;
            float cerca = exp(-dot(d, d) / 42000.0) * uLuz;
            float eje = (p.x * 0.588 + p.y * 0.809) / 260.0;
            float seda = 0.5 + 0.5 * sin(eje * 3.1 - uTiempo * 0.7 + uReflejo * 5.0);
            float luz = 0.62 + 0.30 * seda * seda + 0.45 * cerca + 0.4 * destello(p, 0.05);
            vec3 c = vec3(0.040, 0.042, 0.050) + PLATA * 0.10 * luz;
            c += PLATA * figura * luz * 0.42;
            c += PLATA * filo * luz * 0.4;
            return max(c, 0.0);
        }

        void main() {
            vec2 p = vec2(gl_FragCoord.x, uTam.y * uDpr - gl_FragCoord.y) / uDpr;
            vec2 uv = p / uTam;
            float letra = min(1.0, texture(uMascara, uv).r * 1.1) * (1.0 - smoothstep(uLogo - 24.0, uLogo, p.x));
            if (letra > 0.99) {
                color = vec4(cromo(p), 1.0);
                return;
            }
            // Promedia el corte alrededor, para que el borde salga redondo y no en escalera
            float corte = 0.0;
            float sombra = 0.0; // La que el logo echa sobre el forro: hace que se vea levantado
            for (int i = 0; i < 8; i++) {
                float a = float(i) * 0.785;
                vec2 giro = vec2(cos(a), sin(a));
                sombra += texture(uMascara, (p - vec2(2.0, 6.0) + giro * 4.0) / uTam).r / 16.0;
                sombra += texture(uMascara, (p - vec2(3.0, 9.0) + giro.yx * 10.0) / uTam).r / 16.0;
                corte += texture(uCorte, (p + giro * 6.0) / uTam).r / 8.0;
            }
            vec3 piel = mix(NEGRO, forro(p) * (1.0 - 0.85 * sombra), smoothstep(0.3, 0.46, corte) * degradado(p.y));
            color = vec4(mix(piel, PLATA * 0.35, letra), 1.0);
        }`;

    // Cada pelo es una tirita de 3 tramos que nace en su raíz y se dobla hacia donde está peinado
    const PELO_VERTICE = `
        layout(location = 0) in vec4 aPelo;   // raíz x, raíz y, azar, azar
        layout(location = 1) in vec3 aForma;  // hacia dónde peina, largo máximo, ¿está dentro del logo?
        out vec3 vColor;

        void main() {
            float t = float(gl_VertexID / 2) / 3.0;
            float lado = gl_VertexID % 2 == 0 ? -1.0 : 1.0;
            vec2 raiz = aPelo.xy;

            // ¿Hace cuánto lo cortaron? (-1 = no lo han cortado)
            float desdeLogo = (uLogo - raiz.x) / float(VELOCIDAD) - aPelo.z * 0.12;
            float corte = texture(uCorte, (raiz + (aPelo.zw - 0.5) * 9.0) / uTam).r;
            float desdeDedo = corte > 0.0 ? (1.0 - corte) * float(CRECER) : -1.0;

            float largo = degradado(raiz.y) * (0.65 + 0.35 * aPelo.w);
            float cayendo = -1.0;

            if (desdeLogo > 0.0) {
                if (aForma.z > 0.5) cayendo = desdeLogo;       // Dentro de la letra: se cae
                else largo = min(largo, aForma.y);             // Al borde: queda despuntado
            }
            if (desdeDedo >= 0.0 && cayendo < 0.0) {
                if (desdeDedo < 0.8) cayendo = desdeDedo;
                else largo *= smoothstep(1.6, float(CRECER), desdeDedo);
            }
            if (cayendo > 0.8) largo = 0.0;

            // Viento: una onda suave que recorre el pelo
            float onda = sin(raiz.x * 0.006 + raiz.y * 0.004 - uTiempo * 0.9 + aPelo.z * 0.8);
            float giro = aForma.x + onda * 0.07;
            if (cayendo > 0.0) giro += (aPelo.z - 0.5) * 9.0 * cayendo;

            vec2 dir = vec2(cos(giro), sin(giro));
            vec2 normal = vec2(-dir.y, dir.x);
            float l = largo * float(LARGO);
            float rizo = (aPelo.z - 0.5) * 0.35;
            vec2 p = raiz + dir * l * t + normal * l * rizo * t * t;

            float ancho = (0.45 + 1.0 * (1.0 - t)) * (0.8 + 0.5 * aPelo.w);
            ancho *= smoothstep(0.0, 0.05, largo);
            float altura = t * 0.5 * largo + aPelo.w * 0.2;

            if (cayendo > 0.0) {
                p.y += 780.0 * cayendo * cayendo;
                p.x += (aPelo.w - 0.5) * 120.0 * cayendo;
                ancho *= 1.0 - smoothstep(0.5, 0.8, cayendo);
                altura = 0.9;
            }
            p += normal * ancho * lado;

            // Brillo del pelo: es más fuerte donde la fibra queda de través a la luz
            vec3 fibra = normalize(vec3(dir + normal * rizo * 2.0 * t, 0.95 - 1.7 * t));
            float a = 0.35 * sin(uTiempo * 0.25) + (uDedo.x / uTam.x - 0.5) * 0.9 * uLuz;
            vec3 luz = normalize(vec3(a + (raiz.x / uTam.x - 0.5) * 0.7, -0.55, 0.8));
            float cruce = dot(fibra, luz) + (aPelo.z - 0.5) * 0.12;
            float brillo = pow(max(0.0, 1.0 - cruce * cruce), 46.0);
            float suave = max(0.0, 1.0 - cruce * cruce);

            float sombraRaiz = 0.25 + 0.75 * smoothstep(0.0, 0.6, t);
            vec3 c = vec3(0.022, 0.023, 0.028) + vec3(0.05, 0.053, 0.065) * suave * (0.4 + aPelo.w);
            c += vec3(0.62, 0.66, 0.74) * brillo * (0.2 + 0.8 * aPelo.w * aPelo.w);

            // Luz fría alrededor del dedo
            vec2 d = raiz - uDedo;
            float cerca = exp(-dot(d, d) / 26000.0) * uLuz;
            c += PLATA * cerca * (0.05 + 0.9 * brillo);

            vColor = mix(NEGRO, c * sombraRaiz, 0.25 + 0.75 * degradado(raiz.y));
            vec2 pantalla = p / uTam * 2.0 - 1.0;
            gl_Position = vec4(pantalla.x, -pantalla.y, 0.95 - altura, 1.0);
        }`;

    const PELO_COLOR = `
        in vec3 vColor;
        out vec4 color;
        void main() { color = vec4(vColor, 1.0); }`;

    // El destello de las puntas: una estrella fina que prende cuando le pasa la luz
    const PUNTA_VERTICE = `
        uniform vec2 uPuntas[PUNTAS];
        uniform float uDpr;
        uniform float uReflejo;
        out float vFuerza;
        void main() {
            vec2 p = uPuntas[gl_VertexID];
            float eje = (p.x * 0.588 + p.y * 0.809) / (uTam.x * 0.588 + uTam.y * 0.809);
            float va = fract(uTiempo / 5.5) * 2.4 - 0.5; // La misma luz que cruza el cromo
            float pasa = exp(-pow((eje - va) / 0.045, 2.0));
            float gira = pow(max(0.0, sin(uReflejo * 9.0 + float(gl_VertexID) * 2.4)), 24.0) * 0.6;
            vFuerza = max(pasa, gira) * step(p.x + 30.0, uLogo) * step(0.5, p.x);
            gl_PointSize = 96.0 * uDpr * (0.55 + 0.45 * vFuerza);
            gl_Position = vec4(p.x / uTam.x * 2.0 - 1.0, 1.0 - p.y / uTam.y * 2.0, -0.9, 1.0);
        }`;

    const PUNTA_COLOR = `
        in float vFuerza;
        out vec4 color;
        void main() {
            vec2 d = abs(gl_PointCoord - 0.5) * 2.0;
            float r = length(d);
            float rayos = exp(-d.x * 38.0) * pow(max(0.0, 1.0 - d.y), 2.4)
                + exp(-d.y * 38.0) * pow(max(0.0, 1.0 - d.x * 1.35), 2.4);
            float luz = (rayos + 1.2 * exp(-r * r * 170.0) + 0.14 * exp(-r * r * 14.0) * (1.0 - r)) * vFuerza;
            color = vec4(vec3(0.93, 0.96, 1.0) * max(0.0, luz), 0.0);
        }`;

    function crearPrograma(vertice, colores, fade) {
        const cabeza = (COMUN + '\n')
            .replace('FADE_DESDE', fade.desde.toFixed(3))
            .replace('FADE_HASTA', fade.hasta.toFixed(3));
        const programa = gl.createProgram();
        [[gl.VERTEX_SHADER, vertice], [gl.FRAGMENT_SHADER, colores]].forEach(([tipo, codigo]) => {
            const parte = gl.createShader(tipo);
            gl.shaderSource(parte, cabeza + codigo
                .replaceAll('VELOCIDAD', velocidad.toFixed(1))
                .replaceAll('CRECER', SEGUNDOS_EN_CRECER.toFixed(1))
                .replaceAll('PUNTAS', String(PUNTAS))
                .replaceAll('PIEDRA', PIEDRA.toFixed(1))
                .replaceAll('FORRO', FORRO.toFixed(1))
                .replaceAll('LARGO', LARGO.toFixed(1)));
            gl.compileShader(parte);
            gl.attachShader(programa, parte);
        });
        gl.linkProgram(programa);
        if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) {
            const detalle = gl.getAttachedShaders(programa).map((s) => gl.getShaderInfoLog(s)).join('\n');
            throw new Error(`No se pudo armar el pelo: ${detalle}`);
        }
        const lugares = {};
        ['uTam', 'uTiempo', 'uLogo', 'uDedo', 'uLuz', 'uMascara', 'uCorte', 'uDpr',
            'uCaja', 'uReflejo', 'uRelieve', 'uForro', 'uPuntas'].forEach((nombre) => {
            lugares[nombre] = gl.getUniformLocation(programa, nombre);
        });
        return { programa, lugares };
    }

    /* ===== ESTADO ===== */

    let nitidez = 1.5;     // Baja sola en equipos lentos (ver medir)
    const ritmo = { cuadros: 0, desde: 0, ajustes: 0 };

    let ancho = 0;
    let alto = 0;
    let dpr = 1;
    let velocidad = 1;     // Pixeles por segundo a los que se motila el logo
    let inicioLogo = 0;
    let programaPiel;
    let programaPelo;
    let programaPuntas;
    const puntas = new Float32Array(PUNTAS * 2);
    let cuantos = 0;
    let columnas = 0;
    let filas = 0;
    let corte = new Float32Array(0); // 1 = recién cortado, baja hasta 0 = ya creció

    const pelos = gl.createVertexArray();
    const vacio = gl.createVertexArray();
    const datosPelo = gl.createBuffer();
    const datosForma = gl.createBuffer();
    const mascara = gl.createTexture();
    const mapaCorte = gl.createTexture();
    const relieve = gl.createTexture();
    const estampado = gl.createTexture();
    const caja = { x: 0, y: 0, ancho: 1, alto: 1 }; // Dónde quedó el logo

    const dedo = { x: 0, y: 0, luz: 0, encendido: false, tocado: false };

    /* ===== PREPARAR: se repite si cambia el tamaño de la pantalla ===== */

    // Pinta el logo en blanco, en el mismo sitio donde lo puso el CSS
    function pintarMascara() {
        const puesto = logo.getBoundingClientRect();
        const marco = portada.getBoundingClientRect();
        const escala = dpr;
        const papel = document.createElement('canvas');
        papel.width = Math.round(ancho * escala);
        papel.height = Math.round(alto * escala);
        const pincel = papel.getContext('2d', { willReadFrequently: true });
        const x = puesto.left - marco.left;
        const y = puesto.top - marco.top;
        Object.assign(caja, { x, y, ancho: puesto.width, alto: puesto.height });
        pincel.fillRect(0, 0, papel.width, papel.height);
        pincel.drawImage(logo, x * escala, y * escala, puesto.width * escala, puesto.height * escala);
        tallarLogo();

        gl.bindTexture(gl.TEXTURE_2D, mascara);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, papel);
        ajustarTextura(gl.LINEAR);

        const pixeles = pincel.getImageData(0, 0, papel.width, papel.height).data;
        const hayLetra = (px, py) => {
            const cx = Math.round(px * escala);
            const cy = Math.round(py * escala);
            if (cx < 0 || cy < 0 || cx >= papel.width || cy >= papel.height) return false;
            return pixeles[(cy * papel.width + cx) * 4] > 110;
        };
        return { hayLetra, x, y, ancho: caja.ancho };
    }

    // El relieve se calcula solo en el pedazo del logo
    function tallarLogo() {
        const w = Math.round(caja.ancho * dpr);
        const h = Math.round(caja.alto * dpr);
        const papel = document.createElement('canvas');
        papel.width = w;
        papel.height = h;
        const pincel = papel.getContext('2d', { willReadFrequently: true });
        pincel.drawImage(logo, 0, 0, w, h);
        const pixeles = pincel.getImageData(0, 0, w, h).data;
        const silueta = new Float32Array(w * h);
        for (let i = 0; i < silueta.length; i += 1) silueta[i] = pixeles[i * 4 + 3] / 255;

        const datos = tallarRelieve(silueta, w, h, Math.max(3, h * 0.026));
        for (let i = 2; i < datos.length; i += 4) datos[i] /= dpr;
        puntas.fill(-99);
        // La última estrella sale del centro de los diamantes
        [...buscarPuntas(silueta, w, h, PUNTAS - 1), centroDiamantes(datos, w)].forEach((punta, i) => {
            puntas.set([caja.x + punta.x / dpr, caja.y + punta.y / dpr], i * 2);
        });
        gl.bindTexture(gl.TEXTURE_2D, relieve);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, datos);
        ajustarTextura(gl.LINEAR);
    }

    // El forro: las CF intercaladas con un tajito a 36 grados, repetidas sin que se note la unión
    async function pintarForro() {
        const iniciales = new Image();
        iniciales.src = 'img/logo-iniciales.svg';
        await iniciales.decode();
        const lado = 256;
        const papel = document.createElement('canvas');
        papel.width = lado;
        papel.height = lado;
        const pincel = papel.getContext('2d');
        pincel.fillRect(0, 0, lado, lado);
        const tam = lado * 0.4;
        [[0.25, 0.25], [0.75, 0.75]].forEach(([x, y]) => {
            pincel.drawImage(iniciales, x * lado - tam / 2, y * lado - tam / 2, tam, tam);
        });
        pincel.strokeStyle = '#ffffff';
        pincel.lineWidth = lado * 0.022;
        [[0.75, 0.25], [0.25, 0.75]].forEach(([x, y]) => {
            const largo = lado * 0.085;
            const sube = largo * Math.tan(Math.PI / 5);
            pincel.beginPath();
            pincel.moveTo(x * lado - largo, y * lado + sube);
            pincel.lineTo(x * lado + largo, y * lado - sube);
            pincel.stroke();
        });
        gl.bindTexture(gl.TEXTURE_2D, estampado);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, papel);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }

    function ajustarTextura(filtro) {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    // Hacia dónde está peinado cada punto: hacia abajo, con ondas y un remolino arriba a la derecha
    function peinado(x, y) {
        const dx = x - ancho * 0.95;
        const dy = y - alto * 0.02;
        const cerca = Math.exp(-(dx * dx + dy * dy) / (alto * alto * 0.06));
        const caida = 1.25 + 0.6 * Math.sin(x * 0.0052 + y * 0.003 + 0.6) + 0.45 * Math.sin(y * 0.0105 - x * 0.0035);
        const remolino = Math.atan2(dy, dx) - 1.2;
        // Mezcla las dos direcciones como flechas, para que no haya saltos
        return Math.atan2(
            Math.sin(caida) * (1 - cerca) + Math.sin(remolino) * cerca,
            Math.cos(caida) * (1 - cerca) + Math.cos(remolino) * cerca
        );
    }

    function sembrar(hayLetra, fade) {
        const altoPelo = alto * fade.hasta;
        cuantos = Math.min(MAX_PELOS, Math.round(ancho * altoPelo * PELOS_POR_PIXEL));
        const raices = new Float32Array(cuantos * 4);
        const formas = new Float32Array(cuantos * 3);

        for (let i = 0; i < cuantos; i += 1) {
            const x = Math.random() * (ancho + 60) - 30;
            const y = Math.random() * (altoPelo + 40) - 40;
            const giro = peinado(x, y) + (Math.random() - 0.5) * 0.16;

            // Si el pelo taparía una letra, se despunta justo antes
            let tope = 1;
            for (let k = 1; k <= 14; k += 1) {
                const paso = (k / 14) * LARGO;
                if (hayLetra(x + Math.cos(giro) * paso, y + Math.sin(giro) * paso)) {
                    tope = Math.max(0.06, (k - 0.6) / 14);
                    break;
                }
            }
            raices.set([x, y, Math.random(), Math.random()], i * 4);
            formas.set([giro, tope, hayLetra(x, y) ? 1 : 0], i * 3);
        }

        gl.bindVertexArray(pelos);
        [[datosPelo, raices, 0, 4], [datosForma, formas, 1, 3]].forEach(([memoria, datos, lugar, partes]) => {
            gl.bindBuffer(gl.ARRAY_BUFFER, memoria);
            gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW);
            gl.enableVertexAttribArray(lugar);
            gl.vertexAttribPointer(lugar, partes, gl.FLOAT, false, 0, 0);
            gl.vertexAttribDivisor(lugar, 1);
        });
        gl.bindVertexArray(null);
    }

    function preparar() {
        ancho = portada.clientWidth;
        alto = portada.clientHeight;
        dpr = Math.min(window.devicePixelRatio || 1, nitidez);
        lienzo.width = Math.round(ancho * dpr);
        lienzo.height = Math.round(alto * dpr);

        // El degradado termina justo donde empieza el texto
        const texto = document.querySelector('.portada__texto').getBoundingClientRect();
        const hasta = (texto.top - portada.getBoundingClientRect().top) / alto;
        const fade = { desde: hasta - 0.3, hasta: hasta + 0.02 };

        const letras = pintarMascara();
        inicioLogo = letras.x;
        topeLogo = letras.y - ANCHO_CUCHILLA;
        velocidad = letras.ancho / SEGUNDOS_LOGO;
        programaPiel = crearPrograma(PIEL_VERTICE, PIEL_COLOR, fade);
        programaPelo = crearPrograma(PELO_VERTICE, PELO_COLOR, fade);
        programaPuntas = crearPrograma(PUNTA_VERTICE, PUNTA_COLOR, fade);
        sembrar(letras.hayLetra, fade);

        columnas = Math.ceil(ancho / CELDA);
        filas = Math.ceil(alto / CELDA);
        corte = new Float32Array(columnas * filas);
        gl.bindTexture(gl.TEXTURE_2D, mapaCorte);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, columnas, filas, 0, gl.RED, gl.FLOAT, corte);
        ajustarTextura(gl.LINEAR);
    }

    /* ===== MOTILAR ===== */

    // Corta en línea recta entre dos puntos, para que un movimiento rápido no deje huecos
    function motilar(x0, y0, x1, y1) {
        const pasos = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / CELDA));
        const radio = ANCHO_CUCHILLA / CELDA;
        for (let i = 0; i <= pasos; i += 1) {
            const cx = (x0 + (x1 - x0) * (i / pasos)) / CELDA;
            const cy = (y0 + (y1 - y0) * (i / pasos)) / CELDA;
            for (let f = Math.max(0, Math.floor(cy - radio)); f <= Math.min(filas - 1, cy + radio); f += 1) {
                for (let c = Math.max(0, Math.floor(cx - radio)); c <= Math.min(columnas - 1, cx + radio); c += 1) {
                    const celda = f * columnas + c;
                    const dentro = (c - cx) ** 2 + (f - cy) ** 2 < radio * radio;
                    if (!dentro) continue;
                    // Pelo largo: cae. Pelo recién cortado: sigue cortado, sin volver a caer
                    if (corte[celda] < 0.45) corte[celda] = 1;
                    else corte[celda] = Math.min(corte[celda] + 0.02, Math.max(corte[celda], 0.88));
                }
            }
        }
    }

    function crecer(segundos) {
        const baja = segundos / SEGUNDOS_EN_CRECER;
        let activo = false;
        for (let i = 0; i < corte.length; i += 1) {
            if (corte[i] > 0) {
                corte[i] = Math.max(0, corte[i] - baja);
                activo = true;
            }
        }
        if (!activo) return false;
        gl.bindTexture(gl.TEXTURE_2D, mapaCorte);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, columnas, filas, gl.RED, gl.FLOAT, corte);
        return activo;
    }

    portada.addEventListener('pointermove', (evento) => {
        const marco = portada.getBoundingClientRect();
        const x = evento.clientX - marco.left;
        const y = evento.clientY - marco.top;
        if (listo && dedo.encendido) motilar(dedo.x, dedo.y, x, y);
        dedo.x = x;
        dedo.y = y;
        dedo.encendido = true;
        dedo.tocado = true;
        despertar();
    });
    ['pointerleave', 'pointercancel', 'pointerup'].forEach((tipo) => {
        portada.addEventListener(tipo, (evento) => {
            if (tipo !== 'pointerup' || evento.pointerType !== 'mouse') dedo.encendido = false;
        });
    });

    // En celular un toque también corta, sin tener que arrastrar
    portada.addEventListener('pointerdown', (evento) => {
        if (!listo || evento.pointerType === 'mouse') return;
        const marco = portada.getBoundingClientRect();
        dedo.x = evento.clientX - marco.left;
        dedo.y = evento.clientY - marco.top;
        dedo.encendido = true;
        dedo.tocado = true;
        motilar(dedo.x, dedo.y, dedo.x, dedo.y);
        despertar();
    });

    /* ===== MOTILAR AL DESLIZAR (celular) =====
       Bajar la página mueve la máquina: hace pasadas a 36 grados, una debajo de la otra,
       hasta dejar la cabeza rapada con el logo encima. Al subir no corta y el pelo crece */

    const BAJADA_POR_PASADA = 48;  // Pixeles que hay que bajar para cada pasada
    const ENTRE_PASADAS = 78;      // Distancia de una pasada a la siguiente
    const esCelular = matchMedia('(pointer: coarse), (max-width: 47.99rem)');
    let bajadaAntes = window.scrollY;

    // Dónde va la máquina cuando la página ha bajado cierta cantidad
    function maquinaEn(bajada) {
        const pasada = Math.floor(bajada / BAJADA_POR_PASADA);
        const avance = bajada / BAJADA_POR_PASADA - pasada;
        const ida = pasada % 2 === 0 ? avance : 1 - avance; // Una va y la otra vuelve
        const x = -ANCHO_CUCHILLA + ida * (ancho + ANCHO_CUCHILLA * 2);
        return { x, y: 40 + (pasada + 1) * ENTRE_PASADAS - x * Math.tan(Math.PI / 5) };
    }

    window.addEventListener('scroll', () => {
        const bajada = Math.max(0, window.scrollY);
        const desde = bajadaAntes;
        bajadaAntes = bajada;
        if (!listo || quieto || !aLaVista || !esCelular.matches || bajada <= desde) return;

        // Un deslizón rápido se reparte en tramos cortos para seguir bien el camino
        let punto = maquinaEn(desde);
        for (let b = desde; b < Math.min(bajada, alto); b += 6) {
            const siguiente = maquinaEn(Math.min(b + 6, bajada));
            motilar(punto.x, punto.y, siguiente.x, siguiente.y);
            punto = siguiente;
        }
        dedo.tocado = true; // Ya entendió: no hace falta la pasada de muestra
        despertar();
    }, { passive: true });

    /* ===== PASADA DE MUESTRA =====
       Mientras nadie haya tocado el pelo, la máquina pasa sola por encima del logo,
       a 36 grados como el corte de la marca. Lo hace tres veces y no insiste más */

    let topeLogo = 0;
    const muestra = { empieza: SEGUNDOS_LOGO + 1.2, dura: 0.8, veces: 3, x: 0, y: 0 };

    function pasarMuestra() {
        if (quieto || dedo.tocado || !muestra.veces || tiempoLogo < muestra.empieza) return;
        const avance = Math.min(1, (tiempoLogo - muestra.empieza) / muestra.dura);
        const largo = Math.max(50, topeLogo) + ANCHO_CUCHILLA;
        const y = largo * (1 - avance) - ANCHO_CUCHILLA;
        const x = ancho * 0.36 + (largo * avance) / Math.tan(Math.PI / 5); // PI / 5 = 36 grados
        if (avance > 0 && muestra.x) motilar(muestra.x, muestra.y, x, y);
        muestra.x = x;
        muestra.y = y;
        if (avance === 1) {
            muestra.veces -= 1;
            muestra.empieza = tiempoLogo + SEGUNDOS_EN_CRECER;
            muestra.x = 0;
        }
    }

    /* ===== DIBUJAR ===== */

    let listo = false;   // Ya cargó el logo y se sembró el pelo
    let andando = false;
    let aLaVista = true;
    let antes = 0;
    let antesLogo = 0;
    let tiempo = 0;      // Tiempo del viento
    let tiempoLogo = 0;  // Tiempo del corte del logo

    let reflejo = 0;     // Hacia dónde está corrida la luz del cromo

    function dibujar() {
        const logoVa = quieto ? ancho * 9 : inicioLogo + (tiempoLogo - 0.5) * velocidad;
        gl.viewport(0, 0, lienzo.width, lienzo.height);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);

        [programaPiel, programaPelo, programaPuntas].forEach(({ programa, lugares }) => {
            gl.useProgram(programa);
            gl.uniform2f(lugares.uTam, ancho, alto);
            gl.uniform1f(lugares.uTiempo, quieto ? 0 : tiempo);
            gl.uniform1f(lugares.uLogo, logoVa);
            gl.uniform2f(lugares.uDedo, dedo.x, dedo.y);
            gl.uniform1f(lugares.uLuz, dedo.luz);
            gl.uniform1f(lugares.uDpr, dpr);
            gl.uniform1i(lugares.uMascara, 0);
            gl.uniform1i(lugares.uCorte, 1);
            gl.uniform1i(lugares.uRelieve, 2);
            gl.uniform1i(lugares.uForro, 3);
            gl.uniform4f(lugares.uCaja, caja.x, caja.y, caja.ancho, caja.alto);
            gl.uniform1f(lugares.uReflejo, reflejo);
            gl.activeTexture(gl.TEXTURE3);
            gl.bindTexture(gl.TEXTURE_2D, estampado);
            gl.activeTexture(gl.TEXTURE2);
            gl.bindTexture(gl.TEXTURE_2D, relieve);
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, mapaCorte);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, mascara);

            if (programa === programaPiel.programa) {
                gl.bindVertexArray(vacio);
                gl.drawArrays(gl.TRIANGLES, 0, 3);
            } else if (programa === programaPuntas.programa) {
                gl.uniform2fv(lugares.uPuntas, puntas);
                gl.bindVertexArray(vacio);
                gl.disable(gl.DEPTH_TEST);
                gl.enable(gl.BLEND);
                gl.blendFunc(gl.ONE, gl.ONE); // La luz se suma a lo que ya está dibujado
                gl.drawArrays(gl.POINTS, 0, PUNTAS);
                gl.disable(gl.BLEND);
            } else {
                gl.bindVertexArray(pelos);
                gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 8, cuantos);
            }
        });
    }

    // Cada segundo cuenta los cuadros. Si van menos de 40, baja la nitidez y luego la cantidad de pelo
    function medir(ahora, segundos) {
        // Una pausa larga es el navegador en segundo plano, no un equipo lento: se vuelve a contar
        if (segundos >= 0.1) {
            ritmo.cuadros = 0;
            ritmo.desde = ahora;
            return;
        }
        ritmo.cuadros += 1;
        const pasaron = ahora - ritmo.desde;
        if (pasaron < 1000) return;
        const porSegundo = ritmo.cuadros * 1000 / pasaron;
        ritmo.cuadros = 0;
        ritmo.desde = ahora;
        if (porSegundo >= 40 || ritmo.ajustes >= 4) return;

        ritmo.ajustes += 1;
        if (dpr > 1.1) {
            nitidez = 1;
            dpr = 1;
            lienzo.width = ancho;
            lienzo.height = alto;
        } else {
            cuantos = Math.round(cuantos * 0.75);
        }
    }

    function cuadro(ahora) {
        if (!aLaVista) {
            andando = false;
            return;
        }
        const segundos = Math.min(0.1, (ahora - antes) / 1000);
        antes = ahora;
        tiempo += segundos;
        // Mientras la persiana está abajo (js/entrada.js), la motilada espera
        if (!document.documentElement.classList.contains('persiana-cerrada')) {
            tiempoLogo += Math.min(0.5, (ahora - antesLogo) / 1000); // En un equipo lento el logo no se demora más
        }
        antesLogo = ahora;
        dedo.luz += ((dedo.encendido ? 1 : 0) - dedo.luz) * Math.min(1, segundos * 5);

        // La luz del cromo: se mece sola, y se corre con el mouse y con lo que baja la página
        const haciaDonde = quieto ? 0 : 0.10 * Math.sin(tiempo * 0.6)
            + (dedo.x / ancho - 0.5) * 0.5 * dedo.luz + (window.scrollY / alto) * 0.9;
        reflejo += (haciaDonde - reflejo) * Math.min(1, segundos * 6);

        medir(ahora, segundos);
        pasarMuestra();
        const creciendo = crecer(segundos);
        dibujar();

        // Con "reducir movimiento" solo se mueve mientras la persona está motilando
        if (quieto && !creciendo && dedo.luz < 0.01) {
            andando = false;
            return;
        }
        requestAnimationFrame(cuadro);
    }

    function despertar() {
        if (!listo || andando || !aLaVista) return;
        andando = true;
        requestAnimationFrame((ahora) => {
            antes = ahora;
            antesLogo = ahora;
            cuadro(ahora);
        });
    }

    /* ===== ARRANCAR ===== */

    async function empezar() {
        try {
            await logo.decode();
            await pintarForro();
            await document.fonts.ready; // El texto ya con su letra: de él depende dónde termina el pelo
            preparar();
        } catch (error) {
            console.warn(error); // Queda la imagen normal del logo
            return;
        }
        listo = true;
        portada.classList.add('con-pelo');
        despertar();

        // Fuera de la pantalla no gasta batería
        new IntersectionObserver(([entrada]) => {
            aLaVista = listo && entrada.isIntersecting;
            despertar();
        }).observe(portada);

        // En celular la barra del navegador cambia el alto a cada rato: solo se rehace si cambia el ancho
        let espera;
        new ResizeObserver(() => {
            if (portada.clientWidth === ancho && Math.abs(portada.clientHeight - alto) < 90) return;
            clearTimeout(espera);
            espera = setTimeout(async () => {
                if (!listo) return;
                await logo.decode().catch(() => {});
                preparar();
                despertar();
            }, 200);
        }).observe(portada);
    }

    // Si el celular le quita la gráfica a la página, vuelve la imagen normal del logo
    lienzo.addEventListener('webglcontextlost', () => {
        listo = false;
        aLaVista = false;
        portada.classList.remove('con-pelo');
    });

    empezar();
})();
