'use strict';

/* =========================================================
   LA HORA Y LA SILLA
   Muestra la hora de Buga y si la silla está libre u ocupada en este momento.
   Lo ocupado sale de la agenda: si llega alguien sin cita, el barbero lo anota
   en panel.html y aquí cambia solo
   ========================================================= */

(() => {
    const tablero = document.getElementById('tablero');
    const letrero = document.getElementById('letrero');
    const CADA_CUANTO = 3 * 60 * 1000; // Cada cuánto se le pregunta a la agenda, en milisegundos
    let agenda = null; // Lo último que contestó. null = todavía no se sabe
    let preguntada = 0;

    const mayuscula = (texto) => texto[0].toUpperCase() + texto.slice(1);

    // "hoy", "mañana" o "el jueves"
    function cuando(dia, hoy) {
        if (dia === hoy) return 'hoy';
        if (dia === sumarDias(hoy, 1)) return 'mañana';
        return `el ${comoFecha(dia).split(',')[0]}`;
    }

    function proximaApertura(dia, minutos) {
        const hoy = horarioDe(dia);
        let proximo = dia;
        if (!hoy || minutos >= hoy.abre * 60) {
            do proximo = sumarDias(proximo, 1);
            while (!horarioDe(proximo));
        }
        return `Abre ${cuando(proximo, dia)} a las ${comoHora(horarioDe(proximo).abre * 60)}`;
    }

    // Si hay una cita pegada a la otra, la silla se desocupa cuando termina la última
    function hastaCuando(minutos) {
        let hasta = null;
        agenda.ocupados.forEach(([desde, fin]) => {
            if (desde <= (hasta ?? minutos) && fin > (hasta ?? minutos)) hasta = fin;
        });
        return hasta;
    }

    // Devuelve cómo está la silla: { luz, estado, detalle }
    function mirar() {
        const { dia, minutos } = ahoraEnBuga();
        const hoy = horarioDe(dia);
        if (!hoy || minutos < hoy.abre * 60 || minutos >= hoy.cierra * 60) {
            return { luz: 'apagada', estado: 'Cerrado', detalle: proximaApertura(dia, minutos) };
        }
        if (ALMUERZO && minutos >= ALMUERZO.desde * 60 && minutos < ALMUERZO.hasta * 60) {
            return { luz: 'ocupada', estado: 'Almorzando', detalle: `Vuelve a las ${comoHora(ALMUERZO.hasta * 60)}` };
        }
        // Sin respuesta de la agenda no se inventa: solo dice que está abierto
        if (!agenda || agenda.dia !== dia) {
            return { luz: 'libre', estado: 'Abierto', detalle: `Hasta las ${comoHora(hoy.cierra * 60)}` };
        }
        const hasta = hastaCuando(minutos);
        if (hasta) return { luz: 'ocupada', estado: 'Ocupado', detalle: `Se desocupa a las ${comoHora(hasta)}` };

        const { proximo } = agenda;
        const sirve = proximo && (proximo.dia > dia || proximo.inicio > minutos);
        return {
            luz: 'libre',
            estado: 'Silla libre',
            detalle: sirve ? `Próxima cita: ${cuando(proximo.dia, dia)}, ${comoHora(proximo.inicio)}` : `Abierto hasta las ${comoHora(hoy.cierra * 60)}`
        };
    }

    // Solo toca la página si el texto cambió
    function poner(elemento, texto) {
        if (elemento && elemento.textContent !== texto) elemento.textContent = texto;
    }

    function escribir() {
        const { luz, estado, detalle } = mirar();
        [tablero, letrero].forEach((letra) => {
            if (!letra) return;
            letra.classList.toggle('esta-prendido', luz === 'libre');
            letra.classList.toggle('esta-ocupado', luz === 'ocupada');
        });
        poner(document.getElementById('silla-estado'), estado);
        poner(document.getElementById('silla-detalle'), detalle);
        if (letrero) {
            poner(letrero.querySelector('strong'), estado);
            poner(letrero.querySelector('span'), detalle);
        }
        // En "Dónde estamos" y en la cinta, que está repetida varias veces
        document.querySelectorAll('[data-estado]').forEach((texto) => poner(texto, `${estado}. ${mayuscula(detalle)}`));
    }

    /* ===== EL RELOJ ===== */

    const hora = document.getElementById('reloj-hora');
    const segundos = document.getElementById('reloj-segundos');
    const jornada = document.getElementById('reloj-jornada');
    let minutoVisto = null;

    function reloj() {
        const { minutos } = ahoraEnBuga();
        if (hora) {
            const [numeros, ...resto] = comoHora(minutos).split('\u00a0');
            poner(hora, numeros);
            poner(jornada, resto.join('\u00a0'));
            poner(segundos, String(new Date().getSeconds()).padStart(2, '0'));
        }
        if (minutos !== minutoVisto) {
            minutoVisto = minutos;
            escribir();
        }
        setTimeout(reloj, 1000 - (Date.now() % 1000)); // Justo cuando cambia el segundo
    }

    /* ===== PREGUNTARLE A LA AGENDA ===== */

    async function preguntar() {
        if (document.hidden || Date.now() - preguntada < CADA_CUANTO) return;
        preguntada = Date.now();
        const respuesta = await Agenda.pedir('estado');
        agenda = respuesta.ok && respuesta.ocupados ? respuesta : null;
        escribir();
    }

    reloj();
    // De últimas, para que la portada abra rápido
    window.addEventListener('load', () => {
        preguntar();
        setInterval(preguntar, 20 * 1000); // Revisa seguido, pero solo pregunta cuando ya toca
        document.addEventListener('visibilitychange', preguntar);
    });
})();
