'use strict';

/* =========================================================
   PANEL DEL BARBERO: ver el día, confirmar pagos, anotar y soltar horas.
   El PIN lo revisa Google (agenda/Codigo.gs), no esta página
   ========================================================= */

(() => {
    const buscar = (id) => document.getElementById(id);
    const CADA_CUANTO = 30 * 1000;
    const SESION = 'corte-fino-pin'; // Se borra al cerrar la pestaña

    let pin = '';
    let citas = [];
    let diaVisto = ahoraEnBuga().dia;
    let horaElegida = null; // La hora que se está anotando

    const sesion = {
        leer() { try { return sessionStorage.getItem(SESION) || ''; } catch { return ''; } },
        guardar(valor) { try { sessionStorage.setItem(SESION, valor); } catch { /* modo privado */ } }
    };

    /* ===== AYUDAS ===== */

    // crear('span', 'clase', 'texto') → un elemento listo
    function crear(etiqueta, clase = '', texto = '') {
        const elemento = document.createElement(etiqueta);
        if (clase) elemento.className = clase;
        if (texto) elemento.textContent = texto;
        return elemento;
    }

    function avisar(texto) {
        buscar('aviso').textContent = texto;
        buscar('aviso').hidden = !texto;
    }

    const nombreDe = (id) => (SERVICIOS.find((servicio) => servicio.id === id) || { nombre: 'Servicio' }).nombre;

    /* ===== ENTRAR Y SALIR ===== */

    async function entrar(escrito) {
        const respuesta = await Agenda.pedir('ver', { pin: escrito });
        if (!respuesta.ok) {
            buscar('error-pin').textContent = mensajeDe(respuesta.error);
            return;
        }
        pin = escrito;
        sesion.guardar(pin);
        citas = respuesta.citas;
        buscar('entrada').hidden = true;
        buscar('agenda').hidden = false;
        buscar('salir').hidden = false;
        pintar();
    }

    function salir(motivo = '') {
        pin = '';
        citas = [];
        sesion.guardar('');
        buscar('pin').value = '';
        buscar('error-pin').textContent = motivo;
        buscar('entrada').hidden = false;
        buscar('agenda').hidden = true;
        buscar('salir').hidden = true;
        document.title = 'Agenda | Corte Fino';
    }

    buscar('formulario-pin').addEventListener('submit', async (evento) => {
        evento.preventDefault();
        const boton = evento.target.querySelector('button');
        boton.disabled = true;
        buscar('error-pin').textContent = '';
        await entrar(buscar('pin').value.trim());
        boton.disabled = false;
    });
    buscar('salir').addEventListener('click', () => salir());

    /* ===== TRAER Y CAMBIAR ===== */

    async function traer() {
        if (!pin || document.hidden) return;
        const respuesta = await Agenda.pedir('ver', { pin });
        if (!pin) return; // Salió mientras cargaba
        if (respuesta.error === 'pin') {
            salir('El PIN cambió. Escríbalo otra vez.');
            return;
        }
        if (!respuesta.ok) {
            avisar(mensajeDe(respuesta.error));
            return;
        }
        avisar('');
        citas = respuesta.citas;
        pintar();
    }

    // Manda el cambio y vuelve a traer la agenda. Devuelve true si se pudo
    async function cambiar(accion, datos) {
        const respuesta = await Agenda.pedir(accion, { ...datos, pin });
        await traer();
        if (!respuesta.ok) avisar(respuesta.error === 'ocupado' ? 'Esa hora ya la tiene otra persona.' : mensajeDe(respuesta.error));
        return respuesta.ok;
    }

    /* ===== PINTAR ===== */

    function pintar() {
        const porRevisar = citas.filter((cita) => cita.estado === 'enviada').sort((a, b) => a.creada - b.creada);
        buscar('revisar').hidden = !porRevisar.length;
        buscar('lista-revisar').replaceChildren(...porRevisar.map((cita) => crearRenglon(cita, true)));
        document.title = `${porRevisar.length ? `(${porRevisar.length}) ` : ''}Agenda | Corte Fino`;
        pintarDias();
        pintarDia();
    }

    function pintarDias() {
        const hoy = ahoraEnBuga().dia;
        const fila = buscar('dias');
        const corrida = fila.scrollLeft;
        const dias = Array.from({ length: DIAS_VISIBLES }, (nada, i) => sumarDias(hoy, i)).filter(horarioDe);
        if (!dias.includes(diaVisto)) [diaVisto] = dias;

        fila.replaceChildren(...dias.map((dia) => {
            const fecha = new Date(dia + 'T00:00:00Z');
            const boton = crear('button', 'dia');
            boton.type = 'button';
            boton.setAttribute('aria-pressed', String(dia === diaVisto));
            boton.setAttribute('aria-label', comoFecha(dia));
            const semana = new Intl.DateTimeFormat('es-CO', { weekday: 'short', timeZone: 'UTC' }).format(fecha).replace('.', '');
            boton.append(crear('span', 'dia__semana', dia === hoy ? 'hoy' : semana), crear('span', 'dia__numero', String(fecha.getUTCDate())));
            boton.addEventListener('click', () => {
                diaVisto = dia;
                pintarDias();
                pintarDia();
            });
            return boton;
        }));
        fila.scrollLeft = corrida;
    }

    // Las citas del día y, entre ellas, las horas libres
    function pintarDia() {
        const suyas = citas.filter((cita) => cita.dia === diaVisto);
        const { abre, cierra } = horarioDe(diaVisto);
        const ahora = ahoraEnBuga();
        const libres = [];
        for (let inicio = abre * 60; inicio < cierra * 60; inicio += MINUTOS_ENTRE_CITAS) {
            const yaPaso = diaVisto === ahora.dia && inicio + MINUTOS_ENTRE_CITAS <= ahora.minutos;
            if (!yaPaso && !Reglas.estaOcupado(suyas, diaVisto, inicio, MINUTOS_ENTRE_CITAS)) libres.push({ inicio, estado: 'cupo' });
        }

        const confirmadas = suyas.filter((cita) => cita.estado === 'confirmada');
        const plata = confirmadas.reduce((suma, cita) => suma + cita.valor, 0);
        buscar('dia-escogido').textContent = comoFecha(diaVisto);
        buscar('cuentas-dia').textContent = confirmadas.length
            ? `${confirmadas.length} ${confirmadas.length === 1 ? 'cita confirmada' : 'citas confirmadas'}, ${enPesos(plata)}`
            : 'Sin citas confirmadas';
        buscar('horas').replaceChildren(...[...suyas, ...libres].sort((a, b) => a.inicio - b.inicio).map((cita) => crearRenglon(cita)));
    }

    function crearRenglon(cita, conFecha = false) {
        const renglon = crear('li', 'renglon');
        const hora = crear('div', 'renglon__hora', comoHora(cita.inicio));
        const quien = crear('div', 'renglon__quien');
        const botones = crear('div', 'renglon__botones');
        renglon.dataset.estado = cita.estado;
        if (conFecha) hora.append(crear('small', '', cita.dia === ahoraEnBuga().dia ? 'hoy' : comoFecha(cita.dia)));

        const detalle = `${nombreDe(cita.servicio)}, ${enPesos(cita.valor || 0)}`;
        const liberar = (texto, pregunta) => crearBoton(texto, 'boton boton--borde', () => cambiar('liberar', { codigo: cita.codigo }), pregunta);
        const confirmar = () => crearBoton('Sí llegó la plata', 'boton', () => cambiar('confirmar', { codigo: cita.codigo }));

        if (cita.estado === 'cupo') {
            quien.append(crearBoton('Anotar', 'boton boton--borde', () => abrirVentana(cita.inicio)));
        } else if (cita.estado === 'bloqueada') {
            quien.append(crear('span', '', 'No atiende'));
            botones.append(liberar('Volver a abrir'));
        } else {
            quien.append(crear('strong', '', cita.nombre), crear('span', '', detalle), crear('span', '', cita.codigo));
        }

        if (cita.estado === 'enviada') {
            botones.append(confirmar(), liberar('No llegó', `¿Soltar la hora de ${cita.nombre}? Otra persona la podrá tomar.`));
        }
        if (cita.estado === 'apartada') {
            quien.append(crear('span', '', `Está pagando. Se libera sola en ${Math.max(1, Math.ceil((cita.vence - Date.now()) / 60000))} min`));
        }
        if (cita.estado === 'vencida') {
            quien.append(crear('span', '', 'No pagó a tiempo'));
            if (!Reglas.estaOcupado(citas, cita.dia, cita.inicio, cita.minutos, cita.codigo)) botones.append(confirmar());
        }
        if (cita.estado === 'confirmada') {
            if (cita.celular) botones.append(crearWhatsApp(cita));
            botones.append(liberar('Soltar', `¿Soltar la cita de ${cita.nombre}? Otra persona podrá tomar esa hora.`));
        }

        renglon.append(hora, quien);
        if (botones.childElementCount) renglon.append(botones);
        return renglon;
    }

    function crearBoton(texto, clase, accion, pregunta) {
        const boton = crear('button', clase, texto);
        boton.type = 'button';
        boton.addEventListener('click', async () => {
            if (pregunta && !window.confirm(pregunta)) return;
            boton.disabled = true;
            await accion();
            boton.disabled = false;
        });
        return boton;
    }

    // Abre el chat del cliente con el aviso ya escrito
    function crearWhatsApp(cita) {
        const enlace = crear('a', 'boton boton--borde', 'Escribirle');
        const mensaje = `Hola, ${cita.nombre.split(' ')[0]}. Su cita en Corte Fino quedó confirmada: ${comoFecha(cita.dia)}, ${comoHora(cita.inicio)}. Lo esperamos en la Calle 18 #11-93.`;
        enlace.href = `https://wa.me/57${cita.celular}?text=${encodeURIComponent(mensaje)}`;
        enlace.target = '_blank';
        enlace.rel = 'noopener';
        return enlace;
    }

    /* ===== ANOTAR O BLOQUEAR UNA HORA ===== */

    buscar('anotar-servicio').append(...SERVICIOS.map((servicio) => new Option(`${servicio.nombre}, ${enPesos(servicio.precio)}`, servicio.id)));

    function abrirVentana(inicio) {
        horaElegida = { dia: diaVisto, inicio };
        buscar('formulario-anotar').reset();
        buscar('error-anotar').textContent = '';
        buscar('ventana-titulo').textContent = `${comoFecha(diaVisto)}, ${comoHora(inicio)}`;
        buscar('ventana').showModal();
    }

    async function anotar(datos, boton) {
        boton.disabled = true;
        const respuesta = await Agenda.pedir('anotar', { ...horaElegida, ...datos, pin });
        boton.disabled = false;
        if (!respuesta.ok) {
            buscar('error-anotar').textContent = respuesta.error === 'ocupado' ? 'Esa hora se cruza con otra cita.' : mensajeDe(respuesta.error);
            return;
        }
        buscar('ventana').close();
        await traer();
    }

    buscar('formulario-anotar').addEventListener('submit', (evento) => {
        evento.preventDefault();
        anotar({
            nombre: buscar('anotar-nombre').value,
            celular: buscar('anotar-celular').value,
            servicio: buscar('anotar-servicio').value
        }, evento.submitter || evento.target.querySelector('[type="submit"]'));
    });
    buscar('bloquear').addEventListener('click', (evento) => anotar({ bloquear: true }, evento.currentTarget));
    buscar('cerrar-ventana').addEventListener('click', () => buscar('ventana').close());

    /* ===== AL ABRIR ===== */

    buscar('cinta-prueba').hidden = !MODO_PRUEBA;
    setInterval(traer, CADA_CUANTO);
    document.addEventListener('visibilitychange', traer);
    window.addEventListener('storage', traer); // En prueba: la página de citas abierta en otra pestaña
    if (sesion.leer()) entrar(sesion.leer());
})();
