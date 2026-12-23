'use strict';

/* =========================================================
   LA CAMISETA A OSCURAS
   Una tela negra colgada de un gancho cromado, y una luz que la descubre.
   1. Se dibuja la camiseta en 2D y de ahí sale su relieve (cuerpo, arrugas y costuras)
   2. WebGL la alumbra: la luz sigue el mouse o el dedo, y si nadie la mueve, pasea sola
   Sin WebGL se queda el dibujo plano (img/camiseta.svg)
   ========================================================= */

(() => {
    const cuadro = document.getElementById('camiseta');
    if (!cuadro) return;

    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const LADO = 640;                              // Pixeles de los mapas
    const VISTA = { x: -70, y: -90, lado: 740 };   // Lo que se ve del dibujo, en sus medidas
    const NITIDEZ_MAXIMA = 2;
    const ESPERA = 2600;                           // Milisegundos sin tocar para que la luz pasee sola

    /* ===== EL DIBUJO (en medidas de 600 x 660) ===== */

    const TELA = 'M232 62C255 98 345 98 368 62L440 84C478 96 500 118 516 150L592 300C596 308 593 314 586 318L500 356C494 359 488 356 485 350L462 298C466 400 466 500 472 592C420 608 180 608 128 592C134 500 134 400 138 298L115 350C112 356 106 359 100 356L14 318C7 314 4 308 8 300L84 150C100 118 122 96 160 84Z';
    const ESPALDA = 'M232 62C252 47 348 47 368 62C345 98 255 98 232 62Z'; // Lo de adentro que se ve por el cuello
    const GANCHO = 'M300 74V30C300 18 318 14 318 -6C318 -24 304 -32 292 -30C280 -28 274 -18 276 -8';

    // Cada arruga: recorrido, ancho, altura (negativa = hundida) y qué tan suave es
    const ARRUGAS = [
        ['M140 292C186 274 214 236 236 180', 15, 0.5, 7], ['M144 314C200 300 240 262 262 214', 13, -0.42, 7],
        ['M142 336C190 332 236 310 268 280', 12, 0.36, 8], ['M460 292C420 270 392 232 376 186', 15, 0.46, 7],
        ['M458 316C408 304 372 268 350 226', 13, -0.4, 7], ['M460 344C416 342 380 322 348 296', 12, 0.34, 8],
        ['M176 592C194 520 168 452 200 372', 20, 0.42, 9], ['M212 598C222 530 206 470 226 410', 16, -0.36, 9],
        ['M262 602C252 548 282 486 266 420', 18, 0.32, 10], ['M318 603C330 556 306 506 322 446', 16, -0.3, 10],
        ['M362 602C376 534 346 478 372 402', 20, 0.4, 9], ['M428 596C404 526 440 462 414 376', 18, 0.42, 9],
        ['M398 600C392 548 408 500 398 440', 13, -0.34, 8],
        ['M196 100C206 142 188 178 200 218', 14, 0.22, 9], ['M404 100C396 146 414 176 402 214', 14, 0.22, 9],
        ['M34 268C70 262 104 238 126 196', 13, 0.46, 6], ['M50 300C84 296 112 268 130 232', 11, -0.4, 6],
        ['M84 330C104 316 120 296 132 266', 11, 0.4, 6], ['M566 268C530 262 496 236 474 196', 13, 0.46, 6],
        ['M550 300C516 296 488 268 470 232', 11, -0.4, 6], ['M516 330C496 316 480 296 468 266', 11, 0.4, 6]
    ];
    const COSTURAS = [
        ['M152 90C132 150 130 222 138 298', 4, -0.5, 1.6], ['M448 90C468 150 470 222 462 298', 4, -0.5, 1.6], // Mangas
        ['M130 574C184 589 416 589 470 574', 3, -0.42, 1.3], ['M22 303L108 340M578 303L492 340', 3, -0.42, 1.3], // Dobladillos
        ['M226 68C250 112 350 112 374 68', 3, -0.5, 1.3], ['M230 63C254 102 346 102 370 63', 11, 0.3, 2.4] // Cuello
    ];

    /* ===== DE DIBUJO A RELIEVE ===== */

    // Dibuja en blanco y devuelve cuánto hay de 0 a 1 en cada pixel
    function trazar(dibujar) {
        const papel = document.createElement('canvas');
        papel.width = LADO;
        papel.height = LADO;
        const pincel = papel.getContext('2d', { willReadFrequently: true });
        const escala = LADO / VISTA.lado;
        pincel.setTransform(escala, 0, 0, escala, -VISTA.x * escala, -VISTA.y * escala);
        pincel.fillStyle = '#ffffff';
        pincel.strokeStyle = '#ffffff';
        pincel.lineCap = 'round';
        dibujar(pincel);
        const pixeles = pincel.getImageData(0, 0, LADO, LADO).data;
        const mapa = new Float32Array(LADO * LADO);
        for (let i = 0; i < mapa.length; i += 1) mapa[i] = pixeles[i * 4 + 3] / 255;
        return mapa;
    }

    const relleno = (camino) => trazar((pincel) => pincel.fill(new Path2D(camino)));
    const trazo = (camino, ancho) => trazar((pincel) => {
        pincel.lineWidth = ancho;
        pincel.stroke(new Path2D(camino));
    });

    // Difumina: tres promedios seguidos se ven como un desenfoque de cámara
    function difuminar(mapa, radio) {
        const r = Math.max(1, Math.round(radio));
        let origen = mapa;
        for (let vuelta = 0; vuelta < 6; vuelta += 1) {
            const destino = new Float32Array(origen.length);
            const paso = vuelta % 2 ? LADO : 1;
            const salto = vuelta % 2 ? 1 : LADO;
            for (let linea = 0; linea < LADO; linea += 1) {
                const inicio = linea * salto;
                let suma = 0;
                for (let k = 0; k <= r; k += 1) suma += origen[inicio + k * paso];
                for (let k = 0; k < LADO; k += 1) {
                    destino[inicio + k * paso] = suma / (2 * r + 1);
                    if (k + r + 1 < LADO) suma += origen[inicio + (k + r + 1) * paso];
                    if (k - r >= 0) suma -= origen[inicio + (k - r) * paso];
                }
            }
            origen = destino;
        }
        return origen;
    }

    // Le devuelve el turno a la página, para que no se trabe mientras se talla
    const respirar = () => new Promise((seguir) => { setTimeout(seguir, 0); });

    async function tallar(letras) {
        const tela = relleno(TELA);
        const espalda = relleno(ESPALDA);
        const gancho = trazo(GANCHO, 7);
        await respirar();
        const sombra = difuminar(tela, 9);
        await respirar();

        // El cuerpo se infla un poco, y encima van arrugas y costuras
        const altura = difuminar(tela, 5).map((v, i) => v * 3.5 + sombra[i] * 11);
        for (const [camino, ancho, alto, suave] of [...ARRUGAS, ...COSTURAS]) {
            await respirar();
            const arruga = difuminar(trazo(camino, ancho), suave * 0.55);
            for (let i = 0; i < altura.length; i += 1) altura[i] += arruga[i] * alto * (suave > 3 ? 19 : 5);
        }
        await respirar();
        const alturaGancho = difuminar(gancho, 1);

        const relieve = new Uint8Array(LADO * LADO * 4);
        const piezas = new Uint8Array(LADO * LADO * 4);
        for (let y = 0; y < LADO; y += 1) {
            for (let x = 0; x < LADO; x += 1) {
                const i = y * LADO + x;
                const esGancho = gancho[i] > 0.4 && tela[i] < 0.5;
                const mapa = esGancho ? alturaGancho : altura;
                const fuerza = esGancho ? 9 : 1;
                const dx = (mapa[x < LADO - 1 ? i + 1 : i] - mapa[x ? i - 1 : i]) * 0.5 * fuerza;
                const dy = (mapa[y < LADO - 1 ? i + LADO : i] - mapa[y ? i - LADO : i]) * 0.5 * fuerza;
                const largo = Math.hypot(dx, dy, 1);
                relieve[i * 4] = (-dx / largo * 0.5 + 0.5) * 255;
                relieve[i * 4 + 1] = (-dy / largo * 0.5 + 0.5) * 255;
                relieve[i * 4 + 2] = letras[i] * 255;
                relieve[i * 4 + 3] = tela[i] * 255;
                piezas[i * 4] = gancho[i] * 255;
                piezas[i * 4 + 1] = espalda[i] * (1 - tela[i]) * 255;
                piezas[i * 4 + 2] = sombra[i] * 255;
                piezas[i * 4 + 3] = 255;
            }
        }
        return { relieve, piezas };
    }

    /* ===== LA LUZ ===== */

    const VERTICE = `#version 300 es
        in vec2 esquina;
        out vec2 uv;
        void main() {
            uv = vec2(esquina.x, -esquina.y) * .5 + .5;
            gl_Position = vec4(esquina, 0., 1.);
        }`;

    const COLOR = `#version 300 es
        precision highp float;
        in vec2 uv;
        out vec4 salida;
        uniform sampler2D relieve, piezas;
        uniform vec2 luz;
        uniform float tiempo, encendido;

        float azar(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float ruido(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            f = f * f * (3. - 2. * f);
            return mix(mix(azar(i), azar(i + vec2(1, 0)), f.x), mix(azar(i + vec2(0, 1)), azar(i + 1.), f.x), f.y);
        }

        void main() {
            // La tela se mece apenas, más abajo que arriba
            float cuelga = smoothstep(.12, .95, uv.y);
            vec2 p = uv + vec2(sin(tiempo * .8 + uv.y * 3.) * .006, 0.) * cuelga;

            vec4 r = texture(relieve, p);
            vec4 z = texture(piezas, p);
            float tela = r.a, gancho = texture(piezas, uv).r, espalda = z.g;

            vec2 hacia = luz - uv;
            float lejos = dot(hacia, hacia);
            float fuerza = encendido * 1.15 / (1. + 20. * lejos + 40. * lejos * lejos);
            vec3 L = normalize(vec3(hacia, .3));

            // La pared: se alumbra poquito y recibe la sombra de la camiseta
            float sombra = texture(piezas, uv + hacia * .07 - vec2(0., .012)).b;
            float pared = fuerza * fuerza * .13 * (.8 + .4 * ruido(uv * 190.)) * (1. - .85 * sombra);
            pared *= 1. - smoothstep(.22, .49, length(uv - .5)); // Se pierde en redondo, sin que se note el lienzo
            vec3 color = vec3(.80, .87, 1.) * pared;

            // La tela
            vec2 n2 = r.rg * 2. - 1.;
            n2 += (vec2(ruido(p * vec2(520., 300.)), ruido(p * vec2(300., 520.) + 9.)) - .5) * .13 * (1. - smoothstep(.1, .5, length(n2))); // El tejido
            vec3 N = normalize(vec3(n2, sqrt(max(.05, 1. - dot(n2, n2)))));
            float directa = max(dot(N, L), 0.);
            float rozando = pow(1. - N.z, 1.6);
            vec3 H = normalize(L + vec3(0., 0., 1.));
            float brillo = pow(max(dot(N, H), 0.), 14.);
            vec3 negra = vec3(.030, .031, .036) * directa * directa * 2.2 + vec3(.55, .60, .70) * (rozando * directa * .42 + brillo * .022);
            // El estampado: tinta gruesa que se dobla con la tela
            vec3 tinta = vec3(.94, .93, .90) * (directa * directa * .95) + brillo * .10;
            float letras = texture(relieve, p + n2 * .006).b;
            vec3 prenda = mix(negra, tinta, letras) * fuerza * 1.25;
            // Un filo de luz fría arriba, para que la silueta nunca se pierda del todo
            prenda += vec3(.50, .57, .70) * pow(max(dot(N, normalize(vec3(-.45, -.85, .25))), 0.), 3.) * .10 * (.35 + .65 * encendido);

            color = mix(color, vec3(.028, .029, .033) * (fuerza * 1.6 + .15), espalda);
            color = mix(color, prenda, tela);

            // El gancho cromado
            vec2 g = texture(relieve, uv).rg * 2. - 1.;
            float reflejo = smoothstep(-.5, .7, dot(g, normalize(hacia + vec2(.0001))));
            vec3 cromo = mix(vec3(.10, .11, .13), vec3(1.), reflejo * reflejo) * (.22 + fuerza * 1.1);
            color = mix(color, cromo, gancho * (1. - tela) * (1. - espalda * .55));

            color = pow(max(color, 0.), vec3(1. / 2.2));
            // Sobre fondo negro: lo que no recibe luz queda transparente
            float cubre = max(max(tela, espalda), max(gancho, max(color.r, max(color.g, color.b))));
            salida = vec4(min(color, vec3(cubre)), cubre);
        }`;

    function preparar(gl, mapas) {
        const programa = gl.createProgram();
        [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, COLOR]].forEach(([tipo, texto]) => {
            const parte = gl.createShader(tipo);
            gl.shaderSource(parte, texto);
            gl.compileShader(parte);
            gl.attachShader(programa, parte);
        });
        gl.linkProgram(programa);
        if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return null;
        gl.useProgram(programa);

        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const esquina = gl.getAttribLocation(programa, 'esquina');
        gl.enableVertexAttribArray(esquina);
        gl.vertexAttribPointer(esquina, 2, gl.FLOAT, false, 0, 0);

        ['relieve', 'piezas'].forEach((nombre, i) => {
            gl.activeTexture(gl.TEXTURE0 + i);
            gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, LADO, LADO, 0, gl.RGBA, gl.UNSIGNED_BYTE, mapas[nombre]);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.uniform1i(gl.getUniformLocation(programa, nombre), i);
        });
        return Object.fromEntries(['luz', 'tiempo', 'encendido'].map((n) => [n, gl.getUniformLocation(programa, n)]));
    }

    /* ===== EN MOVIMIENTO ===== */

    // Prende como un tubo de neón: dos intentos y queda fija
    function prendida(ms) {
        if (quieto || ms > 900) return 1;
        if (ms < 90) return 0.7;
        if (ms < 260) return 0.05;
        if (ms < 360) return 0.85;
        if (ms < 520) return 0.15;
        return 0.6 + (ms - 520) / 950;
    }

    async function empezar(letras) {
        const lienzo = document.createElement('canvas');
        const gl = lienzo.getContext('webgl2', { alpha: true, antialias: false });
        if (!gl) return;
        const datos = preparar(gl, await tallar(letras));
        if (!datos) return;

        lienzo.className = 'camiseta__luz';
        lienzo.setAttribute('aria-hidden', 'true');
        cuadro.append(lienzo);
        cuadro.classList.add('esta-lista');

        const luz = { x: 0.36, y: 0.34 };
        const destino = { ...luz };
        let ultimoToque = -Infinity;
        let inicio = null;
        let pedido = null;

        function medir() {
            const nitidez = Math.min(window.devicePixelRatio || 1, NITIDEZ_MAXIMA);
            const lado = Math.round(cuadro.clientWidth * nitidez);
            if (lienzo.width === lado) return;
            lienzo.width = lado;
            lienzo.height = lado;
            gl.viewport(0, 0, lado, lado);
        }

        function pintar(ahora) {
            if (inicio === null) inicio = ahora;
            if (!quieto && ahora - ultimoToque > ESPERA) {
                const t = (ahora - inicio) / 1000;
                destino.x = 0.5 - Math.cos(t * 0.55) * 0.24;
                destino.y = 0.42 + Math.sin(t * 0.83) * 0.17;
            }
            const paso = ahora - ultimoToque > ESPERA ? 0.03 : 0.16;
            luz.x += (destino.x - luz.x) * (quieto ? 1 : paso);
            luz.y += (destino.y - luz.y) * (quieto ? 1 : paso);
            gl.uniform2f(datos.luz, luz.x, luz.y);
            gl.uniform1f(datos.tiempo, quieto ? 0 : ahora / 1000);
            gl.uniform1f(datos.encendido, prendida(ahora - inicio));
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            pedido = quieto ? null : requestAnimationFrame(pintar);
        }

        function pedir() {
            if (pedido === null) pedido = requestAnimationFrame(pintar);
        }

        // El dedo sigue pudiendo bajar la página: aquí solo se mira por dónde pasa
        function alumbrar({ clientX, clientY }) {
            const caja = cuadro.getBoundingClientRect();
            destino.x = (clientX - caja.left) / caja.width;
            destino.y = (clientY - caja.top) / caja.height;
            ultimoToque = performance.now();
            if (quieto) pedir();
        }
        cuadro.addEventListener('pointermove', alumbrar);
        cuadro.addEventListener('pointerdown', alumbrar);
        cuadro.addEventListener('touchmove', (evento) => alumbrar(evento.touches[0]), { passive: true });

        lienzo.addEventListener('webglcontextlost', () => {
            cancelAnimationFrame(pedido);
            lienzo.remove();
            cuadro.classList.remove('esta-lista'); // Vuelve el dibujo plano
        });

        new ResizeObserver(() => {
            medir();
            pedir();
        }).observe(cuadro);

        // Solo trabaja cuando se ve
        new IntersectionObserver(([entrada]) => {
            if (entrada.isIntersecting) {
                pedir();
            } else {
                cancelAnimationFrame(pedido);
                pedido = null;
            }
        }, { threshold: 0.15 }).observe(cuadro);
    }

    // Se prepara un poco antes de llegar a la sección
    const cerca = new IntersectionObserver(([entrada]) => {
        if (!entrada.isIntersecting) return;
        cerca.disconnect();
        const logo = new Image();
        logo.onload = () => empezar(trazar((pincel) => pincel.drawImage(logo, 197, 150, 206, 207)));
        logo.src = 'img/logo-iniciales.svg';
    }, { rootMargin: '700px 0px' });
    cerca.observe(cuadro);
})();
