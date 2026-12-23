'use strict';

/* =========================================================
   RELIEVE DEL LOGO Y PUNTAS DE LAS LETRAS
   Toma la silueta de las letras y calcula hacia dónde mira cada punto,
   como si estuvieran talladas en metal: borde redondo y caras en chaflán.
   Con eso js/pelo.js sabe qué refleja cada parte del cromo.
   ========================================================= */

// silueta: 0 a 1 por punto. bisel: ancho del borde en puntos. Devuelve 4 datos por punto: x, y, distancia al borde y si lleva diamantes
function tallarRelieve(silueta, ancho, alto, bisel) {
    const total = ancho * alto;
    const LEJOS = 1e9;
    const distancia = new Float32Array(total);
    for (let i = 0; i < total; i += 1) distancia[i] = silueta[i] > 0.5 ? LEJOS : 0;

    // Distancia exacta al borde (Felzenszwalb): primero por columnas y luego por filas
    const mayor = Math.max(ancho, alto);
    const linea = new Float64Array(mayor);
    const vertices = new Int32Array(mayor);
    const cortes = new Float64Array(mayor + 1);
    function medirLinea(inicio, salto, largo) {
        for (let i = 0; i < largo; i += 1) linea[i] = distancia[inicio + i * salto];
        let k = 0;
        vertices[0] = 0;
        cortes[0] = -Infinity;
        cortes[1] = Infinity;
        for (let q = 1; q < largo; q += 1) {
            let cruce;
            do {
                const v = vertices[k];
                cruce = ((linea[q] + q * q) - (linea[v] + v * v)) / (2 * q - 2 * v);
                if (cruce > cortes[k]) break;
                k -= 1;
            } while (k >= 0);
            k += 1;
            vertices[k] = q;
            cortes[k] = cruce;
            cortes[k + 1] = Infinity;
        }
        k = 0;
        for (let q = 0; q < largo; q += 1) {
            while (cortes[k + 1] < q) k += 1;
            distancia[inicio + q * salto] = (q - vertices[k]) ** 2 + linea[vertices[k]];
        }
    }
    for (let x = 0; x < ancho; x += 1) medirLinea(x, ancho, alto);
    for (let y = 0; y < alto; y += 1) medirLinea(y * ancho, 1, ancho);

    // Altura: sube redonda en el borde y sigue subiendo suave hasta el centro del trazo
    let altura = new Float32Array(total);
    for (let i = 0; i < total; i += 1) {
        const d = Math.sqrt(distancia[i]);
        distancia[i] = d;
        const t = Math.min(1, d / bisel);
        altura[i] = bisel * 0.75 * Math.sqrt(1 - (1 - t) ** 2) + d * 0.3;
    }
    altura = suavizar(altura, ancho, alto, Math.max(1, Math.round(bisel * 0.3)));

    const engaste = piezaMenor(silueta, ancho, alto);
    const relieve = new Float32Array(total * 4);
    for (let y = 1; y < alto - 1; y += 1) {
        for (let x = 1; x < ancho - 1; x += 1) {
            const i = y * ancho + x;
            const nx = (altura[i - 1] - altura[i + 1]) / 2;
            const ny = (altura[i - ancho] - altura[i + ancho]) / 2;
            const largo = Math.hypot(nx, ny, 1);
            relieve[i * 4] = nx / largo;
            relieve[i * 4 + 1] = ny / largo;
            relieve[i * 4 + 2] = distancia[i];
            relieve[i * 4 + 3] = engaste[i];
        }
    }
    return relieve;
}

// Tres pasadas de promedio: casi igual a un desenfoque suave, y mucho más rápido
function suavizar(datos, ancho, alto, radio) {
    let origen = datos;
    const lado = radio * 2 + 1;
    const pasar = (paso, salto, lineas, largo) => {
        const destino = new Float32Array(origen.length);
        for (let l = 0; l < lineas; l += 1) {
            const inicio = l * paso;
            const en = (i) => origen[inicio + Math.min(largo - 1, Math.max(0, i)) * salto];
            let suma = 0;
            for (let i = -radio; i <= radio; i += 1) suma += en(i);
            for (let i = 0; i < largo; i += 1) {
                destino[inicio + i * salto] = suma / lado;
                suma += en(i + radio + 1) - en(i - radio);
            }
        }
        origen = destino;
    };
    for (let vez = 0; vez < 3; vez += 1) {
        pasar(1, ancho, ancho, alto);
        pasar(ancho, 1, alto, ancho);
    }
    return origen;
}

// La pieza suelta más chiquita del logo es la que lleva los diamantes:
// el punto de la "i" en el nombre completo y el bracito de la F en las iniciales
function piezaMenor(silueta, ancho, alto) {
    const total = ancho * alto;
    const piezas = new Int32Array(total);
    const tamanos = [0];
    const pila = [];
    for (let i = 0; i < total; i += 1) {
        if (silueta[i] <= 0.5 || piezas[i]) continue;
        const numero = tamanos.length;
        tamanos.push(0);
        piezas[i] = numero;
        pila.push(i);
        while (pila.length) {
            const p = pila.pop();
            tamanos[numero] += 1;
            const x = p % ancho;
            [x > 0 ? p - 1 : -1, x < ancho - 1 ? p + 1 : -1, p - ancho, p + ancho].forEach((v) => {
                if (v < 0 || v >= total || piezas[v] || silueta[v] <= 0.5) return;
                piezas[v] = numero;
                pila.push(v);
            });
        }
    }
    const lleno = tamanos.reduce((a, b) => a + b, 0);
    let menor = 0;
    tamanos.forEach((tamano, n) => {
        if (tamano > lleno * 0.004 && (!menor || tamano < tamanos[menor])) menor = n; // Sin contar mugres
    });
    return piezas.map((n) => (n && n === menor ? 1 : 0));
}

// Las puntas del logo que miran hacia la luz: ahí es donde un metal pulido suelta el destello
function buscarPuntas(silueta, ancho, alto, cuantas) {
    const radio = Math.max(4, Math.round(alto * 0.045));
    const candidatas = [];
    const hay = (x, y) => (x >= 0 && y >= 0 && x < ancho && y < alto && silueta[y * ancho + x] > 0.5 ? 1 : 0);
    for (let y = 0; y < alto; y += 2) {
        for (let x = 0; x < ancho; x += 2) {
            if (!hay(x, y) || (hay(x - 2, y) && hay(x + 2, y) && hay(x, y - 2) && hay(x, y + 2))) continue;
            let lleno = 0;
            let haciaLuz = 0;
            for (let k = 0; k < 24; k += 1) {
                const a = (k / 24) * Math.PI * 2;
                const dentro = hay(Math.round(x + Math.cos(a) * radio), Math.round(y + Math.sin(a) * radio));
                lleno += dentro / 24;
                haciaLuz += (dentro * Math.sin(a)) / 24; // El metal queda por debajo: la punta mira arriba
            }
            if (lleno > 0 && lleno < 0.36) candidatas.push({ x, y, valor: haciaLuz + (0.36 - lleno) });
        }
    }
    candidatas.sort((a, b) => b.valor - a.valor);
    const puntas = [];
    const lejos = Math.max(ancho * 0.13, alto * 0.24);
    candidatas.forEach((c) => {
        if (puntas.length < cuantas && puntas.every((p) => Math.hypot(p.x - c.x, p.y - c.y) > lejos)) puntas.push(c);
    });
    return puntas;
}

// El punto con diamantes más cercano al centro de su pieza
function centroDiamantes(relieve, ancho) {
    let suma = 0;
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < relieve.length / 4; i += 1) {
        if (!relieve[i * 4 + 3]) continue;
        suma += 1;
        cx += i % ancho;
        cy += Math.floor(i / ancho);
    }
    return suma ? { x: cx / suma, y: cy / suma } : { x: -999, y: -999 };
}
