'use strict';

/* =========================================================
   DATOS DEL NEGOCIO
   Todo lo que cambia (precios, horario, pagos) está aquí.
   Se cambia una vez y se actualiza en las dos páginas.
   ========================================================= */

// WhatsApp de la barbería: 57 + número, sin + ni espacios.
// Si cambia, cámbielo también en index.html y privacidad.html
const WHATSAPP = '573024518650';

// Datos para recibir el pago. La cuenta sin número no se le muestra al cliente
const PAGOS = [
    { nombre: 'Nequi', icono: 'nequi', numero: '3024518650', titular: 'Jhon González' },
    { nombre: 'Llave Bre-B', icono: 'billete', numero: '3024518650', titular: 'Jhon González' },
    { nombre: 'Transferencia', icono: 'billete', numero: '', titular: '' } // En nombre va el banco. Ej: 'Bancolombia, ahorros'
];

// Precios en pesos. Si cambian, cámbielos también en los datos para Google de index.html.
// "minutos" es lo que dura cada cita. También está escrito en index.html, en Precios y en las cintas
const SERVICIOS = [
    { id: 'corte', nombre: 'Corte', precio: 20000, minutos: 45 },
    { id: 'corte-mascarilla', nombre: 'Corte y mascarilla', precio: 23000, minutos: 45 },
    { id: 'corte-barba', nombre: 'Corte y barba', precio: 25000, minutos: 45 },
    { id: 'completo', nombre: 'Corte, barba y mascarilla', precio: 27000, minutos: 45 }
];

// Cuánto se paga para separar el cupo. null = el valor completo. Con 10000, un abono de $10.000
const ABONO = null;

// Horario por día, en hora de 24 (0 = domingo, 1 = lunes ... 6 = sábado).
// También está escrito en index.html: en "Dónde estamos" y en los datos para Google
const HORARIO = {
    0: { abre: 9, cierra: 14 },
    1: { abre: 9, cierra: 21 },
    2: { abre: 9, cierra: 21 },
    3: { abre: 9, cierra: 21 },
    4: { abre: 9, cierra: 21 },
    5: { abre: 9, cierra: 21 },
    6: { abre: 9, cierra: 21 }
};

// Días que no se atiende, año-mes-día (POR CONFIRMAR con el barbero)
const DIAS_CERRADOS = ['2026-12-25', '2027-01-01'];

// Hora de almuerzo: a esas horas no se ofrecen cupos. null = atiende de corrido
// PENDIENTE: preguntarle al barbero. Ej: { desde: 12, hasta: 13 }
const ALMUERZO = null;

// Cambios de hora que hace el mismo cliente (POR CONFIRMAR con el barbero).
// Si cambian, cámbielos también en el texto de index.html
const MAXIMO_CAMBIOS = 1;         // Cuántas veces puede cambiar la misma cita
const HORAS_PARA_CAMBIAR = 3;     // Con cuántas horas de anticipación

const DIAS_VISIBLES = 14;         // Hasta cuántos días adelante se puede separar
const MINUTOS_ENTRE_CITAS = 45;   // Cada cuánto empieza un cupo. Atiende una sola persona
const MINUTOS_ANTICIPACION = 60;  // Lo mínimo antes de la cita para poder separarla
const MINUTOS_PARA_PAGAR = 30;    // Lo que se guarda el cupo mientras llega el comprobante
const DIAS_GUARDADAS = 180;       // A los cuántos días se borra una cita vieja. Si cambia, cambie también privacidad.html

/* =========================================================
   AYUDAS PARA FECHAS Y PLATA (las usan las dos páginas)
   ========================================================= */

// 25000 → "$25.000"
function enPesos(valor) {
    return '$' + String(valor).replace(/\B(?=(\d{3})+$)/g, '.');
}

// La hora de Buga, así el cliente tenga el celular en otra zona horaria.
// Colombia siempre va 5 horas detrás de la hora universal (UTC)
function ahoraEnBuga() {
    const fecha = new Date(Date.now() - 5 * 60 * 60 * 1000);
    return {
        dia: fecha.toISOString().slice(0, 10), // "2026-12-23"
        minutos: fecha.getUTCHours() * 60 + fecha.getUTCMinutes() // Minutos desde la medianoche
    };
}

// "2026-12-23" + 1 → "2026-12-24"
function sumarDias(dia, cuantos) {
    const fecha = new Date(dia + 'T00:00:00Z');
    fecha.setUTCDate(fecha.getUTCDate() + cuantos);
    return fecha.toISOString().slice(0, 10);
}

// Horario de un día, o null si ese día está cerrado
function horarioDe(dia) {
    if (DIAS_CERRADOS.includes(dia)) return null;
    return HORARIO[new Date(dia + 'T00:00:00Z').getUTCDay()] || null;
}

// 900 → "3:00 p. m."
function comoHora(minutos) {
    const hora = Math.floor(minutos / 60);
    const min = String(minutos % 60).padStart(2, '0');
    return `${hora % 12 || 12}:${min}\u00a0${hora < 12 ? 'a.\u00a0m.' : 'p.\u00a0m.'}`; // \u00a0: espacio que no deja partir el renglón
}

// "2026-12-24" → "jueves, 24 de diciembre"
function comoFecha(dia) {
    return new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
        .format(new Date(dia + 'T00:00:00Z'));
}
