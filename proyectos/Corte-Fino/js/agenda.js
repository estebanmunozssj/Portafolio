'use strict';

/* =========================================================
   AGENDA: lleva y trae las citas. Las reglas están en reglas.js

   MODO DE PRUEBA: mientras no haya dirección de Google, o si la página se abre
   fuera del dominio de la barbería, las citas quedan solo en este navegador
   (la página de citas y el panel sí se ven entre ellos). PIN de prueba: 123456
   ========================================================= */

const URL_AGENDA = 'https://script.google.com/macros/s/AKfycbzrNVPsACyuDqgF-I6VzH4d8CNylZHl8e2KVBqIBixLvvG9lhbAfak_4DF0ECUwnPO5Sw/exec'; // Google Apps Script (agenda/INSTALAR.md)
const DOMINIOS_REALES = ['cortefino.art', 'www.cortefino.art'];

const MODO_PRUEBA = !URL_AGENDA || !DOMINIOS_REALES.includes(location.hostname);

const Agenda = (() => {
    const LLAVE = 'corte-fino-agenda';
    const PIN_PRUEBA = '123456';
    let enMemoria = []; // Respaldo si el navegador no deja guardar (modo privado)

    /* ===== MODO DE PRUEBA ===== */

    function leer() {
        try {
            return JSON.parse(localStorage.getItem(LLAVE)) || [];
        } catch {
            return enMemoria;
        }
    }

    function guardar(cita) {
        enMemoria = [...leer().filter((otra) => otra.codigo !== cita.codigo), cita];
        try {
            localStorage.setItem(LLAVE, JSON.stringify(enMemoria));
        } catch {
            // Sin permiso para guardar: se queda en memoria
        }
    }

    async function probar(accion, datos) {
        await new Promise((listo) => { setTimeout(listo, 250); }); // Como si fuera a internet
        const esDelEquipo = Object.hasOwn(Reglas.equipo, accion);
        if (esDelEquipo && datos.pin !== PIN_PRUEBA) return { ok: false, error: 'pin' };
        const regla = (esDelEquipo ? Reglas.equipo : Reglas.cliente)[accion];
        const resultado = regla(leer(), datos, Math.random().toString(36).slice(2));
        if (resultado.guardar) guardar(resultado.guardar);
        return resultado.respuesta;
    }

    /* ===== DE VERDAD ===== */

    // Siempre responde { ok: true, ... } o { ok: false, error }
    async function pedir(accion, datos = {}) {
        if (MODO_PRUEBA) return probar(accion, datos);
        try {
            const respuesta = await fetch(URL_AGENDA, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // Así el navegador no hace una pregunta previa que Google no contesta
                body: JSON.stringify({ accion, ...datos }),
                signal: AbortSignal.timeout(25000)
            });
            return await respuesta.json();
        } catch {
            return { ok: false, error: 'conexion' };
        }
    }

    return { pedir };
})();

const ERRORES = {
    ocupado: 'Ese cupo se acaba de ocupar. Escoja otra hora.',
    muchas: 'Ese celular ya tiene varias citas sin confirmar. Escríbanos por WhatsApp.',
    nombre: 'Escriba el nombre.',
    celular: 'Escriba un celular de 10 números que empiece por 3.',
    permiso: 'Marque la casilla para poder guardar su cita.',
    ya_pago: 'Esa cita ya está en revisión. Escríbanos para cambiarla.',
    sin_cambios: 'Esa cita ya se cambió una vez. Escríbanos por WhatsApp.',
    tarde: 'Ya falta muy poco para cambiar esa cita. Escríbanos por WhatsApp.',
    no_existe: 'Esa cita ya no está en la agenda.',
    pin: 'Ese no es el PIN.',
    bloqueado: 'Demasiados intentos. Espere 10 minutos.',
    sin_pin: 'Falta guardar el PIN en Google (agenda/INSTALAR.md).',
    conexion: 'No hay conexión. Revise el internet e intente otra vez.'
};

const mensajeDe = (error) => ERRORES[error] || 'Algo falló. Intente otra vez.';
