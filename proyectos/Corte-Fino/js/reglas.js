'use strict';

/* =========================================================
   REGLAS DE LA AGENDA
   Aquí se decide si un cupo está libre y qué se puede hacer con una cita.
   Este mismo archivo se usa en dos partes:
   - En la página, para el modo de prueba
   - En Google (Reglas.gs), que es quien manda cuando la agenda ya está conectada

   Estados de una cita:
   apartada   → el cliente tiene unos minutos para pagar. Si se acaban, el cupo vuelve a quedar libre
   enviada    → dijo que ya pagó. El cupo sigue ocupado hasta que el barbero revise
   confirmada → el barbero vio la plata, o la guardó para cobrarla en efectivo (efectivo: 'sí')
   bloqueada  → el barbero cerró esa hora (almuerzo, permiso, alguien que llegó sin cita)
   libre      → se soltó
   ========================================================= */

const MAXIMO_SIN_CONFIRMAR = 3; // Citas sin confirmar que puede tener un mismo celular

const Reglas = (() => {
    const bien = (respuesta, guardar = null) => ({ respuesta: { ok: true, ...respuesta }, guardar });
    const mal = (error) => ({ respuesta: { ok: false, error }, guardar: null });

    // Una cita apartada que no se pagó a tiempo cuenta como vencida
    function estadoDe(cita) {
        return cita.estado === 'apartada' && cita.vence <= Date.now() ? 'vencida' : cita.estado;
    }

    const ocupa = (cita) => ['apartada', 'enviada', 'confirmada', 'bloqueada'].includes(estadoDe(cita));

    // ¿Hay otra cita que se cruce con ese rato? "menos" es el código de la que no se cuenta (ella misma)
    function estaOcupado(citas, dia, inicio, minutos, menos = '') {
        return citas.some((cita) => cita.dia === dia
            && cita.codigo !== menos
            && ocupa(cita)
            && inicio < cita.inicio + cita.minutos
            && cita.inicio < inicio + minutos);
    }

    // Las horas de un día para un servicio: [{ inicio: 540, libre: true }, ...]
    function cuposDe(citas, dia, minutos, menos = '') {
        const horario = horarioDe(dia);
        const ahora = ahoraEnBuga();
        const lista = [];
        if (!horario || dia < ahora.dia) return lista;

        for (let inicio = horario.abre * 60; inicio + minutos <= horario.cierra * 60; inicio += MINUTOS_ENTRE_CITAS) {
            if (dia === ahora.dia && inicio < ahora.minutos + MINUTOS_ANTICIPACION) continue; // Ya pasó o está muy encima
            if (ALMUERZO && inicio < ALMUERZO.hasta * 60 && inicio + minutos > ALMUERZO.desde * 60) continue;
            lista.push({ inicio, libre: !estaOcupado(citas, dia, inicio, minutos, menos) });
        }
        return lista;
    }

    // ¿Un cliente puede tomar esa hora? Revisa la fecha, el horario y que esté libre
    function sePuedeTomar(citas, dia, inicio, minutos, menos = '') {
        return typeof dia === 'string'
            && dia <= sumarDias(ahoraEnBuga().dia, DIAS_VISIBLES - 1)
            && cuposDe(citas, dia, minutos, menos).some((cupo) => cupo.inicio === inicio && cupo.libre);
    }

    // Por qué el cliente ya no puede cambiar la hora, o '' si todavía puede
    function peroCambiar(cita) {
        if (!['enviada', 'confirmada'].includes(cita.estado)) return 'no_existe';
        if (cita.cambios >= MAXIMO_CAMBIOS) return 'sin_cambios';
        const ahora = ahoraEnBuga();
        const dias = (Date.parse(cita.dia) - Date.parse(ahora.dia)) / (24 * 60 * 60 * 1000);
        const faltan = dias * 24 * 60 + cita.inicio - ahora.minutos;
        return faltan < HORAS_PARA_CAMBIAR * 60 ? 'tarde' : '';
    }

    const servicioDe = (id) => SERVICIOS.find((servicio) => servicio.id === id) || null;

    // Tiene que empezar por una letra: así nadie mete una fórmula en la hoja de Google
    const limpiarNombre = (texto) => String(texto || '').replace(/^[^\p{L}]+/u, '').trim().replace(/\s+/g, ' ').slice(0, 60);

    function limpiarCelular(texto) {
        const numeros = String(texto || '').replace(/\D/g, '').replace(/^57(?=3\d{9}$)/, '');
        return /^3\d{9}$/.test(numeros) ? numeros : '';
    }

    function codigoNuevo(citas) {
        let codigo;
        do codigo = 'CF-' + Math.floor(1000 + Math.random() * 9000);
        while (citas.some((cita) => cita.codigo === codigo));
        return codigo;
    }

    /* ===== LO QUE PUEDE HACER EL CLIENTE ===== */

    // La llave es secreta y solo la tiene el celular que separó: con el código solo no se toca una cita ajena
    const laSuya = (citas, { codigo, llave }) => citas.find((cita) => cita.codigo === codigo && llave && cita.llave === llave);

    const cliente = {
        // Solo horas libres u ocupadas: nunca salen nombres ni celulares
        cupos(citas, { servicio }) {
            const elegido = servicioDe(servicio);
            if (!elegido) return mal('servicio');
            const hoy = ahoraEnBuga().dia;
            const dias = [];
            for (let i = 0; i < DIAS_VISIBLES; i += 1) {
                const dia = sumarDias(hoy, i);
                dias.push({ dia, cupos: cuposDe(citas, dia, elegido.minutos) });
            }
            return bien({ dias });
        },

        // Para el tablero de la portada: los ratos ocupados de hoy y el próximo cupo. Tampoco salen nombres
        estado(citas) {
            const hoy = ahoraEnBuga().dia;
            const ocupados = citas.filter((cita) => cita.dia === hoy && ocupa(cita))
                .map((cita) => [cita.inicio, cita.inicio + cita.minutos])
                .sort((una, otra) => una[0] - otra[0]);
            let proximo = null;
            for (let i = 0; i < DIAS_VISIBLES && !proximo; i += 1) {
                const dia = sumarDias(hoy, i);
                const cupo = cuposDe(citas, dia, SERVICIOS[0].minutos).find((uno) => uno.libre);
                if (cupo) proximo = { dia, inicio: cupo.inicio };
            }
            return bien({ dia: hoy, ocupados, proximo });
        },

        apartar(citas, datos, llave) {
            const servicio = servicioDe(datos.servicio);
            const nombre = limpiarNombre(datos.nombre);
            const celular = limpiarCelular(datos.celular);
            if (!servicio) return mal('servicio');
            if (nombre.length < 2) return mal('nombre');
            if (!celular) return mal('celular');
            if (datos.acepta !== true) return mal('permiso'); // Ley 1581 de 2012

            const hoy = ahoraEnBuga().dia;
            const { dia, inicio } = datos;
            if (!sePuedeTomar(citas, dia, inicio, servicio.minutos)) return mal('ocupado');

            const sinConfirmar = citas.filter((cita) => cita.celular === celular && cita.dia >= hoy
                && ['apartada', 'enviada'].includes(estadoDe(cita)));
            if (sinConfirmar.length >= MAXIMO_SIN_CONFIRMAR) return mal('muchas');

            const cita = {
                codigo: codigoNuevo(citas),
                dia,
                inicio,
                minutos: servicio.minutos,
                servicio: servicio.id,
                nombre,
                celular,
                valor: ABONO ? Math.min(ABONO, servicio.precio) : servicio.precio,
                estado: 'apartada',
                vence: Date.now() + MINUTOS_PARA_PAGAR * 60 * 1000,
                creada: Date.now(),
                llave,
                acepta: 'sí', // Constancia del permiso para guardar sus datos
                cambios: 0,
                recordada: '',
                efectivo: ''
            };
            return bien({ cita }, cita);
        },

        mia(citas, datos) {
            const cita = laSuya(citas, datos);
            return cita ? bien({ cita: { ...cita, estado: estadoDe(cita) } }) : mal('no_existe');
        },

        // Tocó "Mandar comprobante". Si se le había vencido, se la devolvemos solo si nadie la tomó
        enviada(citas, datos) {
            const cita = laSuya(citas, datos);
            if (!cita) return mal('no_existe');
            const estado = estadoDe(cita);
            if (estado === 'enviada' || estado === 'confirmada') return bien({ cita });
            if (estado === 'libre' || estaOcupado(citas, cita.dia, cita.inicio, cita.minutos, cita.codigo)) return mal('ocupado');
            const nueva = { ...cita, estado: 'enviada' };
            return bien({ cita: nueva }, nueva);
        },

        // Solo mientras no ha pagado. Después de eso, habla con la barbería
        soltar(citas, datos) {
            const cita = laSuya(citas, datos);
            if (!cita) return mal('no_existe');
            if (cita.estado !== 'apartada') return mal('ya_pago');
            return bien({}, { ...cita, estado: 'libre' });
        },

        // Pasa a otra hora una cita que ya pagó. La hora vieja queda libre de una vez
        cambiar(citas, { codigo, llave, dia, inicio }) {
            const cita = laSuya(citas, { codigo, llave });
            if (!cita) return mal('no_existe');
            const pero = peroCambiar(cita);
            if (pero) return mal(pero);
            const esLaMisma = cita.dia === dia && cita.inicio === inicio;
            if (esLaMisma || !sePuedeTomar(citas, dia, inicio, cita.minutos, codigo)) return mal('ocupado');
            const nueva = { ...cita, dia, inicio, cambios: cita.cambios + 1, recordada: '' };
            return bien({ cita: nueva }, nueva);
        }
    };

    /* ===== LO QUE PUEDE HACER EL BARBERO (con PIN) ===== */

    function sinLlave(cita) {
        const { llave, ...resto } = cita;
        return { ...resto, estado: estadoDe(cita) };
    }

    const equipo = {
        // De hoy en adelante
        ver(citas) {
            const hoy = ahoraEnBuga().dia;
            return bien({ citas: citas.filter((cita) => cita.dia >= hoy && cita.estado !== 'libre').map(sinLlave) });
        },

        // Ya vio la plata. Sirve también si el cliente pagó tarde y la hora sigue libre.
        // Con efectivo: true la guarda sin pago y queda por cobrar. Al cobrarla se confirma otra vez, sin eso
        confirmar(citas, { codigo, efectivo }) {
            const cita = citas.find((una) => una.codigo === codigo);
            if (!cita || cita.estado === 'libre' || cita.estado === 'bloqueada') return mal('no_existe');
            if (estaOcupado(citas, cita.dia, cita.inicio, cita.minutos, codigo)) return mal('ocupado');
            const nueva = { ...cita, estado: 'confirmada', efectivo: efectivo === true ? 'sí' : '' };
            return bien({ cita: sinLlave(nueva) }, nueva);
        },

        liberar(citas, { codigo }) {
            const cita = citas.find((una) => una.codigo === codigo);
            return cita ? bien({}, { ...cita, estado: 'libre' }) : mal('no_existe');
        },

        // El barbero la pasa a otra hora. No le gasta el cambio al cliente
        mover(citas, { codigo, dia, inicio }) {
            const cita = citas.find((una) => una.codigo === codigo);
            const horario = horarioDe(String(dia));
            if (!cita || !['enviada', 'confirmada'].includes(cita.estado)) return mal('no_existe');
            if (!horario || dia < ahoraEnBuga().dia || !Number.isInteger(inicio)
                || inicio < horario.abre * 60 || inicio >= horario.cierra * 60) return mal('ocupado');
            if (estaOcupado(citas, dia, inicio, cita.minutos, codigo)) return mal('ocupado');
            const nueva = { ...cita, dia, inicio, recordada: '' };
            return bien({ cita: sinLlave(nueva) }, nueva);
        },

        // Deja anotado que ya se le mandó el recordatorio
        recordar(citas, { codigo }) {
            const cita = citas.find((una) => una.codigo === codigo);
            if (!cita || cita.estado !== 'confirmada') return mal('no_existe');
            const nueva = { ...cita, recordada: 'sí' };
            return bien({ cita: sinLlave(nueva) }, nueva);
        },

        // El que llama o llega sin cita, o una hora que no va a atender (bloquear: true)
        anotar(citas, { dia, inicio, servicio, nombre, celular, bloquear, efectivo }) {
            const horario = horarioDe(String(dia));
            const elegido = servicioDe(servicio);
            const limpio = limpiarNombre(nombre);
            const numero = limpiarCelular(celular);
            const minutos = bloquear ? MINUTOS_ENTRE_CITAS : elegido && elegido.minutos;
            if (!horario || !Number.isInteger(inicio) || inicio < horario.abre * 60 || inicio >= horario.cierra * 60) return mal('ocupado');
            if (!bloquear && !elegido) return mal('servicio');
            if (!bloquear && limpio.length < 2) return mal('nombre');
            if (!bloquear && celular && !numero) return mal('celular');
            if (estaOcupado(citas, dia, inicio, minutos)) return mal('ocupado');

            const cita = {
                codigo: codigoNuevo(citas),
                dia,
                inicio,
                minutos,
                servicio: bloquear ? '' : elegido.id,
                nombre: bloquear ? '' : limpio,
                celular: bloquear ? '' : numero,
                valor: bloquear ? 0 : elegido.precio,
                estado: bloquear ? 'bloqueada' : 'confirmada',
                vence: 0,
                creada: Date.now(),
                llave: '',
                acepta: '', // Vacío: la anotó el barbero, no entró por la página
                cambios: 0,
                recordada: '',
                efectivo: !bloquear && efectivo === true ? 'sí' : ''
            };
            return bien({ cita: sinLlave(cita) }, cita);
        }
    };

    return { cliente, equipo, ocupa, estaOcupado, peroCambiar };
})();
