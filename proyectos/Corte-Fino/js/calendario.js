'use strict';

/* =========================================================
   GUARDAR LA CITA EN EL CALENDARIO DEL CELULAR
   - iPhone: un archivo .ics, que ya lleva dos alarmas (un día y dos horas antes)
   - Los demás, y los navegadores de Instagram, Facebook y TikTok, que no dejan
     bajar archivos: se abre Google Calendar con todo escrito
   No lleva el nombre ni el celular del cliente
   ========================================================= */

const Calendario = (() => {
    const DONDE = 'Calle 18 #11-93, Buga, Valle del Cauca';

    // Minutos desde la medianoche de Buga → "20261224T140000Z" (hora universal, 5 horas adelante)
    function comoMarca(dia, minutos) {
        const fecha = new Date(Date.parse(dia + 'T00:00:00Z') + (minutos + 5 * 60) * 60 * 1000);
        return fecha.toISOString().replace(/[-:]|\.\d{3}/g, '');
    }

    const titulo = (servicio) => `${servicio.nombre} en Corte Fino`;

    function enGoogle(cita, servicio) {
        const datos = new URLSearchParams({
            action: 'TEMPLATE',
            text: titulo(servicio),
            dates: `${comoMarca(cita.dia, cita.inicio)}/${comoMarca(cita.dia, cita.inicio + cita.minutos)}`,
            location: DONDE,
            details: `Código de la cita: ${cita.codigo}`
        });
        return `https://calendar.google.com/calendar/render?${datos}`;
    }

    // En el formato .ics las comas van con una barra adelante
    const limpio = (texto) => texto.replace(/([,;\\])/g, '\\$1');

    function enArchivo(cita, servicio) {
        const alarma = (antes) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${limpio(titulo(servicio))}`, `TRIGGER:-${antes}`, 'END:VALARM'];
        return [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Corte Fino//Citas//ES',
            'BEGIN:VEVENT',
            `UID:${cita.codigo}-${cita.creada}@cortefino`, // Con el mismo UID, si cambia la hora se actualiza la que ya guardó
            `SEQUENCE:${cita.cambios || 0}`,
            `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
            `DTSTART:${comoMarca(cita.dia, cita.inicio)}`,
            `DTEND:${comoMarca(cita.dia, cita.inicio + cita.minutos)}`,
            `SUMMARY:${limpio(titulo(servicio))}`,
            `LOCATION:${limpio(DONDE)}`,
            `DESCRIPTION:${limpio(`Código de la cita: ${cita.codigo}`)}`,
            ...alarma('P1D'),
            ...alarma('PT2H'),
            'END:VEVENT',
            'END:VCALENDAR'
        ].join('\r\n');
    }

    const esIphone = /iPhone|iPad|iPod/.test(navigator.userAgent);
    const dentroDeUnaRed = /Instagram|FBAN|FBAV|musical_ly|Bytedance|TikTok/i.test(navigator.userAgent);

    function preparar(enlace, cita, servicio) {
        if (enlace.href.startsWith('blob:')) URL.revokeObjectURL(enlace.href);
        if (esIphone && !dentroDeUnaRed) {
            enlace.href = URL.createObjectURL(new Blob([enArchivo(cita, servicio)], { type: 'text/calendar' }));
            enlace.download = 'cita-corte-fino.ics';
            enlace.removeAttribute('target');
        } else {
            enlace.href = enGoogle(cita, servicio);
            enlace.removeAttribute('download');
            enlace.target = '_blank';
        }
    }

    return { preparar, enArchivo, enGoogle };
})();
