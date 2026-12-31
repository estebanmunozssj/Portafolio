'use strict';

/* =========================================================
   SEPARAR CITA: servicio → día y hora → datos → pago → listo
   Usa los datos de datos.js y pide los cupos a agenda.js.
   El celular recuerda sus citas (para ver cómo van o cambiar la hora) y sus datos
   (para que la próxima vez solo escoja la hora)
   ========================================================= */

(() => {
    const buscar = (id) => document.getElementById(id);

    const pasos = [...document.querySelectorAll('[data-paso]')];
    const orden = ['servicio', 'hora', 'datos', 'pago', 'listo'];
    const avance = buscar('avance');
    const formulario = buscar('formulario');
    const aviso = buscar('aviso');

    const pedido = { servicio: null, dia: null, inicio: null };
    let cita = null;    // La cita ya apartada
    let reloj = null;
    let agenda = [];    // Los días y sus horas, como los mandó la agenda
    let pasoActual = 'servicio';
    let cambiando = false; // Está escogiendo otra hora para una cita que ya pagó
    let misCitas = [];     // Las citas vivas de este celular

    const CADA_CUANTO = 30 * 1000; // Cada cuánto se vuelve a preguntar si algo cambió
    const SVG = 'http://www.w3.org/2000/svg';

    // Lo que se guarda en este celular. En modo privado no deja, y no pasa nada
    function leerGuardado(nombre) {
        try { return JSON.parse(localStorage.getItem(nombre)); } catch { return null; }
    }
    function guardar(nombre, valor) {
        try { localStorage.setItem(nombre, JSON.stringify(valor)); } catch { /* modo privado */ }
    }

    // Las citas de este celular: el código y la llave de cada una
    const MIS_CITAS = 'corte-fino-mi-cita';
    const recuerdo = {
        leer() {
            const guardado = leerGuardado(MIS_CITAS);
            return Array.isArray(guardado) ? guardado : [guardado].filter(Boolean);
        },
        guardar({ codigo, llave }) { guardar(MIS_CITAS, [...this.leer().filter((una) => una.codigo !== codigo), { codigo, llave }]); },
        borrar(codigo) { guardar(MIS_CITAS, this.leer().filter((una) => una.codigo !== codigo)); }
    };

    // Los datos del cliente, para no escribirlos otra vez: { nombre, celular, servicio }
    const MIS_DATOS = 'corte-fino-mis-datos';

    const servicioDe = (id) => SERVICIOS.find((servicio) => servicio.id === id) || null;

    /* ===== CAMBIAR DE PASO ===== */

    function irA(nombre, { enfocar = true } = {}) {
        pasoActual = nombre;
        pasos.forEach((paso) => { paso.hidden = paso.dataset.paso !== nombre; });

        const numero = orden.indexOf(nombre) + 1;
        let texto = `Paso ${numero} de 4`;
        if (nombre === 'listo') texto = cita.estado === 'libre' ? 'Cupo anulado' : 'Cupo separado';
        if (cambiando) texto = 'Cambio de hora';
        buscar('avance-texto').textContent = texto;
        avance.style.setProperty('--avance', cambiando ? 1 : (numero - 0.5) / 4.5);
        pintarResumen();

        if (enfocar) {
            window.scrollTo(0, 0);
            document.querySelector(`[data-paso="${nombre}"] h1`).focus({ preventScroll: true });
        }
    }

    function avisar(texto) {
        aviso.textContent = texto;
        aviso.hidden = !texto;
    }

    /* ===== EL TIQUETE: lo que lleva escogido ===== */

    const SELLOS = { enviada: 'Por revisar', confirmada: 'Confirmada', libre: 'Anulada' };

    function pintarResumen() {
        const estado = cita ? cita.estado : '';
        buscar('tiquete').classList.toggle('esta-vacio', !pedido.servicio);
        buscar('tiquete').dataset.estado = estado;
        buscar('resumen-servicio').textContent = pedido.servicio ? pedido.servicio.nombre : 'Por escoger';
        const cuando = cambiando ? cita : pedido; // El tiquete no cambia hasta que confirme la hora nueva
        buscar('resumen-hora').textContent = cuando.inicio !== null
            ? `${comoFecha(cuando.dia)}, ${comoHora(cuando.inicio)}`
            : 'Por escoger';
        buscar('resumen-valor').textContent = pedido.servicio ? enPesos(pedido.servicio.precio) : '';
        buscar('tiquete-codigo').textContent = cita ? cita.codigo : '';
        buscar('tiquete-sello').textContent = SELLOS[estado] || '';
        buscar('tiquete-sello').hidden = !SELLOS[estado];
    }

    /* ===== PASO 1: SERVICIO ===== */

    function pintarInicio() {
        buscar('mis-citas').hidden = !misCitas.length;
        buscar('mis-citas-lista').replaceChildren(...misCitas.map((una) => {
            const renglon = document.createElement('li');
            const boton = document.createElement('button');
            boton.type = 'button';
            boton.className = 'boton boton--borde';
            boton.textContent = `${comoFecha(una.dia)}, ${comoHora(una.inicio)}`;
            boton.addEventListener('click', () => abrirCita(una));
            renglon.append(boton);
            return renglon;
        }));

        const datos = leerGuardado(MIS_DATOS);
        const servicio = datos && servicioDe(datos.servicio);
        buscar('siempre').hidden = !servicio;
        if (!servicio) return;
        buscar('siempre-saludo').textContent = `${datos.nombre.split(' ')[0]}, ¿lo mismo de siempre?`;
        buscar('siempre-boton').textContent = `${servicio.nombre}, ${enPesos(servicio.precio)}`;
    }

    buscar('siempre-boton').addEventListener('click', () => {
        pedido.servicio = servicioDe(leerGuardado(MIS_DATOS).servicio);
        pedido.inicio = null;
        pintarServicios();
        abrirHoras();
    });

    buscar('olvidar').addEventListener('click', () => {
        guardar(MIS_DATOS, null);
        formulario.reset();
        pintarInicio();
        document.querySelector('[data-paso="servicio"] h1').focus({ preventScroll: true });
    });

    // Deja escritos los datos de la última vez. La casilla ya la había marcado
    function llenarDatos() {
        const datos = leerGuardado(MIS_DATOS);
        if (!datos || formulario.nombre.value) return;
        formulario.nombre.value = datos.nombre;
        formulario.celular.value = datos.celular;
        formulario.acepta.checked = true;
    }

    function pintarServicios() {
        buscar('servicios').replaceChildren(...SERVICIOS.map((servicio) => {
            const boton = document.createElement('button');
            const nombre = document.createElement('span');
            const precio = document.createElement('span');
            const dibujo = document.createElementNS(SVG, 'svg');
            const pieza = document.createElementNS(SVG, 'use');

            boton.type = 'button';
            boton.className = 'precio';
            boton.setAttribute('aria-pressed', String(servicio === pedido.servicio));
            dibujo.setAttribute('class', 'precio__dibujo');
            dibujo.setAttribute('viewBox', '0 0 96 96');
            dibujo.setAttribute('aria-hidden', 'true');
            pieza.setAttribute('href', `#icono-${servicio.id}`);
            dibujo.append(pieza);
            nombre.className = 'precio__nombre';
            nombre.textContent = servicio.nombre;
            precio.className = 'precio__valor';
            precio.textContent = enPesos(servicio.precio);
            boton.append(dibujo, nombre, precio);

            boton.addEventListener('click', () => {
                pedido.servicio = servicio;
                pedido.inicio = null;
                pintarServicios();
                abrirHoras();
            });
            return boton;
        }));
    }

    /* ===== PASO 2: DÍA Y HORA ===== */

    async function abrirHoras(opciones) {
        avisar('');
        agenda = [];
        buscar('dias').replaceChildren();
        buscar('horas').replaceChildren();
        buscar('cambio').hidden = true;
        ponerTitulo('hora-titulo', cambiando ? ['¿Para cuándo', 'la pasamos?'] : ['¿Cuándo', 'viene?']);
        buscar('hora-volver').textContent = cambiando ? 'Dejarla como está' : 'Cambiar servicio';
        buscar('dia-escogido').textContent = 'Buscando cupos…';
        irA('hora', opciones);
        await traerCupos();
    }

    async function traerCupos() {
        const servicio = pedido.servicio;
        const respuesta = await Agenda.pedir('cupos', { servicio: servicio.id });
        if (servicio !== pedido.servicio || pasoActual !== 'hora') return; // Ya está en otra cosa

        if (!respuesta.ok) {
            if (!agenda.length) buscar('dia-escogido').textContent = mensajeDe(respuesta.error);
            return;
        }
        if (JSON.stringify(respuesta.dias) === JSON.stringify(agenda)) return; // Nada cambió: no se mueve la pantalla
        agenda = respuesta.dias.filter(({ cupos }) => cupos.length); // Los días cerrados no salen
        const conCupo = agenda.filter(({ cupos }) => cupos.some((cupo) => cupo.libre));
        if (!conCupo.some(({ dia }) => dia === pedido.dia)) pedido.dia = conCupo.length ? conCupo[0].dia : null;
        const suDia = agenda.find(({ dia }) => dia === pedido.dia);
        if (cambiando && !(suDia && suDia.cupos.some((cupo) => cupo.libre && cupo.inicio === pedido.inicio))) {
            pedido.inicio = null; // La que había escogido se acaba de ocupar
            buscar('cambio').hidden = true;
        }
        pintarDias();
        pintarHoras();
    }

    function pintarDias() {
        const hoy = ahoraEnBuga().dia;
        const fila = buscar('dias');
        const corrida = fila.scrollLeft;

        fila.replaceChildren(...agenda.map(({ dia, cupos }) => {
            const fecha = new Date(dia + 'T00:00:00Z');
            const libres = cupos.filter((cupo) => cupo.libre).length;
            const boton = document.createElement('button');
            const semana = document.createElement('span');
            const numero = document.createElement('span');

            boton.type = 'button';
            boton.className = 'dia';
            boton.disabled = !libres;
            boton.setAttribute('aria-pressed', String(dia === pedido.dia));
            boton.setAttribute('aria-label', libres ? comoFecha(dia) : `${comoFecha(dia)}, lleno`);
            semana.className = 'dia__semana';
            semana.textContent = dia === hoy
                ? 'hoy'
                : new Intl.DateTimeFormat('es-CO', { weekday: 'short', timeZone: 'UTC' }).format(fecha).replace('.', '');
            numero.className = 'dia__numero';
            numero.textContent = fecha.getUTCDate();
            boton.append(semana, numero);

            boton.addEventListener('click', () => {
                pedido.dia = dia;
                if (cambiando) {
                    pedido.inicio = null;
                    buscar('cambio').hidden = true;
                }
                fila.querySelectorAll('.dia').forEach((otro) => {
                    otro.setAttribute('aria-pressed', String(otro === boton));
                });
                pintarHoras();
            });
            return boton;
        }));
        fila.scrollLeft = corrida;
    }

    function pintarHoras() {
        const suDia = agenda.find(({ dia }) => dia === pedido.dia);
        const cupos = suDia ? suDia.cupos : [];
        buscar('dia-escogido').textContent = suDia ? comoFecha(suDia.dia) : 'No hay cupos por ahora. Escríbanos por WhatsApp.';

        const jornadas = [
            { nombre: 'Mañana', desde: 0, hasta: 12 * 60 },
            { nombre: 'Tarde', desde: 12 * 60, hasta: 18 * 60 },
            { nombre: 'Noche', desde: 18 * 60, hasta: 24 * 60 }
        ];

        buscar('horas').replaceChildren(...jornadas.flatMap((jornada) => {
            const suyos = cupos.filter((cupo) => cupo.inicio >= jornada.desde && cupo.inicio < jornada.hasta);
            if (!suyos.length) return [];

            const grupo = document.createElement('div');
            const titulo = document.createElement('h2');
            const botones = document.createElement('div');
            grupo.className = 'jornada';
            titulo.textContent = jornada.nombre;
            botones.className = 'jornada__horas';
            botones.append(...suyos.map(crearHora));
            grupo.append(titulo, botones);
            return [grupo];
        }));
    }

    function crearHora({ inicio, libre }) {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'hora';
        boton.textContent = comoHora(inicio);
        boton.disabled = !libre;
        if (!libre) boton.setAttribute('aria-label', `${comoHora(inicio)}, ocupada`);
        boton.setAttribute('aria-pressed', String(inicio === pedido.inicio));
        boton.addEventListener('click', () => {
            pedido.inicio = inicio;
            if (cambiando) {
                preguntarCambio();
                return;
            }
            llenarDatos();
            irA('datos');
        });
        return boton;
    }

    /* ===== PASO 3: DATOS DEL CLIENTE ===== */

    function mostrarError(campo, texto) {
        const error = buscar(`error-${campo.id}`);
        error.textContent = texto;
        error.hidden = !texto;
        campo.setAttribute('aria-invalid', String(Boolean(texto)));
        return !texto;
    }

    function revisarPermiso() {
        return mostrarError(formulario.acepta, formulario.acepta.checked ? '' : ERRORES.permiso);
    }

    function revisarNombre() {
        const campo = formulario.nombre;
        return mostrarError(campo, campo.value.trim().length < 2 ? 'Escriba su nombre.' : '');
    }

    // Acepta espacios, guiones y el +57 adelante
    function celularLimpio() {
        return formulario.celular.value.replace(/\D/g, '').replace(/^57(?=3\d{9}$)/, '');
    }

    function revisarCelular() {
        const bien = /^3\d{9}$/.test(celularLimpio());
        return mostrarError(formulario.celular, bien ? '' : 'Escriba un celular de 10 números que empiece por 3.');
    }

    formulario.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        const errados = [
            [revisarNombre(), formulario.nombre],
            [revisarCelular(), formulario.celular],
            [revisarPermiso(), formulario.acepta]
        ].filter(([bien]) => !bien);
        if (errados.length) {
            errados[0][1].focus();
            return;
        }

        const boton = formulario.querySelector('[type="submit"]');
        const texto = boton.textContent;
        avisar('');
        boton.disabled = true; // Para que un doble toque no aparte dos veces
        boton.textContent = 'Apartando…';
        const respuesta = await Agenda.pedir('apartar', {
            servicio: pedido.servicio.id,
            dia: pedido.dia,
            inicio: pedido.inicio,
            nombre: formulario.nombre.value.trim(),
            celular: celularLimpio(),
            acepta: true
        });
        boton.disabled = false;
        boton.textContent = texto;

        if (respuesta.error === 'ocupado') {
            pedido.inicio = null;
            await abrirHoras();
            avisar(ERRORES.ocupado);
            return;
        }
        if (!respuesta.ok) {
            avisar(mensajeDe(respuesta.error));
            return;
        }
        cita = respuesta.cita;
        recuerdo.guardar(cita);
        guardar(MIS_DATOS, { nombre: cita.nombre, celular: cita.celular, servicio: cita.servicio });
        abrirPago();
    });

    formulario.nombre.addEventListener('input', () => {
        if (formulario.nombre.getAttribute('aria-invalid') === 'true') revisarNombre();
    });
    formulario.acepta.addEventListener('change', revisarPermiso);
    formulario.celular.addEventListener('input', () => {
        if (formulario.celular.getAttribute('aria-invalid') === 'true') revisarCelular();
    });

    /* ===== PASO 4: PAGO ===== */

    function abrirPago(opciones) {
        avisar('');
        buscar('pago-valor').textContent = enPesos(cita.valor);
        pintarCuentas();
        prepararWhatsApp();
        irA('pago', opciones);
        arrancarReloj();
    }

    function pintarCuentas() {
        buscar('cuentas').replaceChildren(...PAGOS.filter((cuenta) => cuenta.numero).map((cuenta) => {
            const renglon = document.createElement('li');
            const textos = document.createElement('div');
            const nombre = document.createElement('span');
            const numero = document.createElement('strong');

            renglon.className = 'cuenta';
            nombre.textContent = cuenta.titular ? `${cuenta.nombre}, a nombre de ${cuenta.titular}` : cuenta.nombre;
            numero.textContent = cuenta.numero;
            textos.append(nombre, numero);
            renglon.insertAdjacentHTML('afterbegin', `<svg class="icono" aria-hidden="true"><use href="img/iconos.svg#${cuenta.icono}"/></svg>`);
            renglon.append(textos);

            if (cuenta.numero) {
                const copiar = document.createElement('button');
                copiar.type = 'button';
                copiar.className = 'boton boton--borde';
                copiar.textContent = 'Copiar';
                copiar.setAttribute('aria-label', `Copiar ${cuenta.nombre}: ${cuenta.numero}`);
                copiar.addEventListener('click', async () => {
                    try {
                        await navigator.clipboard.writeText(cuenta.numero);
                        copiar.textContent = 'Copiado';
                    } catch {
                        copiar.textContent = 'Cópielo a mano';
                    }
                    setTimeout(() => { copiar.textContent = 'Copiar'; }, 2000);
                });
                renglon.append(copiar);
            }
            return renglon;
        }));
    }

    function prepararWhatsApp() {
        const mensaje = [
            'Hola, separé una cita en la página.',
            `Código: ${cita.codigo}`,
            `Nombre: ${cita.nombre}`,
            `Celular: ${cita.celular}`,
            `Servicio: ${pedido.servicio.nombre} (${enPesos(pedido.servicio.precio)})`,
            `Cita: ${comoFecha(cita.dia)}, ${comoHora(cita.inicio)}`,
            `Pago: ${enPesos(cita.valor)}`,
            'Ya le mando el comprobante.'
        ].join('\n');

        document.querySelectorAll('[data-whatsapp]').forEach((enlace) => {
            enlace.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
        });

        const efectivo = [
            'Hola, aparté una cita en la página y quiero pagar en efectivo. ¿Me guardan el cupo?',
            `Código: ${cita.codigo}`,
            `Nombre: ${cita.nombre}`,
            `Servicio: ${pedido.servicio.nombre} (${enPesos(pedido.servicio.precio)})`,
            `Cita: ${comoFecha(cita.dia)}, ${comoHora(cita.inicio)}`
        ].join('\n');
        buscar('pago-efectivo').href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(efectivo)}`;
    }

    function arrancarReloj() {
        clearInterval(reloj);

        function actualizar() {
            const faltan = Math.max(0, Math.ceil((cita.vence - Date.now()) / 1000));
            buscar('pago-reloj').textContent = `${Math.floor(faltan / 60)}:${String(faltan % 60).padStart(2, '0')}`;
            buscar('pago-barra').style.transform = `scaleX(${Math.min(1, faltan / (MINUTOS_PARA_PAGAR * 60))})`;
            if (faltan === 0) seAcaboElTiempo();
        }

        reloj = setInterval(actualizar, 1000);
        actualizar();
    }

    // El barbero la pudo confirmar mientras tanto: así pasa con los que pagan en efectivo
    async function yaLaConfirmaron() {
        const suya = cita;
        const respuesta = await Agenda.pedir('mia', suya);
        if (cita !== suya || pasoActual !== 'pago') return true; // Ya está en otra cosa
        if (!respuesta.ok || respuesta.cita.estado !== 'confirmada') return false;
        clearInterval(reloj);
        cita = respuesta.cita;
        pedido.dia = cita.dia;
        pedido.inicio = cita.inicio;
        abrirListo();
        return true;
    }

    async function seAcaboElTiempo() {
        clearInterval(reloj);
        if (await yaLaConfirmaron()) return;
        empezarDeNuevo();
        await abrirHoras();
        avisar('Se acabó el tiempo y el cupo quedó libre. Si ya transfirió, no pague otra vez: mande el comprobante por WhatsApp y le buscamos hora.');
    }

    function empezarDeNuevo() {
        clearInterval(reloj);
        recuerdo.borrar(cita.codigo);
        cita = null;
        pedido.inicio = null;
    }

    buscar('enviar-comprobante').addEventListener('click', async () => {
        const respuesta = await Agenda.pedir('enviada', cita);
        if (respuesta.ok) {
            clearInterval(reloj);
            cita = respuesta.cita;
            abrirListo();
            return;
        }
        avisar(respuesta.error === 'ocupado'
            ? 'El tiempo se acabó y otra persona tomó esa hora. No pague otra vez: por WhatsApp le buscamos otra.'
            : 'No quedó anotado que ya pagó. Revise el internet y toque el botón otra vez.');
    });

    buscar('cambiar-cita').addEventListener('click', async () => {
        const vieja = cita;
        empezarDeNuevo();
        await Agenda.pedir('soltar', vieja);
        abrirHoras();
    });

    /* ===== DESPUÉS DE PAGAR ===== */

    const FINALES = {
        enviada: {
            titulo: ['Falta que', 'revisemos el pago'],
            texto: 'Su cupo está guardado y nadie más lo puede tomar. Apenas veamos la plata, esta página cambia a confirmada. Puede cerrarla y volver a abrirla cuando quiera.'
        },
        confirmada: {
            titulo: ['Todo listo,', 'lo esperamos'],
            texto: 'Su cita está confirmada. Guárdela en el calendario para que no se le pase.'
        },
        libre: {
            titulo: ['Esta cita', 'quedó anulada'],
            texto: 'La barbería soltó este cupo. Si ya había pagado, escríbanos por WhatsApp con el código de la cita.'
        }
    };

    function abrirListo(opciones) {
        avisar('');
        pintarListo();
        irA('listo', opciones);
    }

    function pintarListo() {
        prepararWhatsApp(); // El mensaje del comprobante; más abajo cambia si ya está paga
        const final = FINALES[cita.estado];
        ponerTitulo('listo-titulo', final.titulo);
        buscar('listo-texto').textContent = final.texto;
        buscar('listo-llegar').hidden = cita.estado !== 'confirmada';

        // Mientras se revisa el pago, WhatsApp es para el comprobante. Después, para hablar de la cita
        buscar('listo-whatsapp-texto').textContent = cita.estado === 'enviada' ? 'Mandar comprobante otra vez' : 'Escribirnos';
        if (cita.estado !== 'enviada') {
            const mensaje = `Hola, le escribo por mi cita ${cita.codigo}: ${comoFecha(cita.dia)}, ${comoHora(cita.inicio)}`;
            buscar('listo-whatsapp').href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
        }

        const viva = cita.estado !== 'libre';
        buscar('listo-calendario').hidden = !viva;
        if (viva) Calendario.preparar(buscar('listo-calendario'), cita, pedido.servicio);

        const pero = Reglas.peroCambiar(cita);
        buscar('listo-cambiar').hidden = Boolean(pero);
        buscar('listo-cambio').hidden = !viva;
        buscar('listo-cambio').textContent = {
            sin_cambios: 'La hora de esta cita ya se cambió. Si se le complica otra vez, escríbanos.',
            tarde: 'Ya falta muy poco para cambiar la hora. Si no alcanza a llegar, escríbanos.'
        }[pero] || reglaDeCambio();
    }

    function ponerTitulo(id, [primera, segunda]) {
        const cromo = document.createElement('span');
        cromo.className = 'titulo-cromo';
        cromo.textContent = segunda;
        buscar(id).replaceChildren(`${primera} `, cromo);
    }

    function reglaDeCambio() {
        const veces = MAXIMO_CAMBIOS === 1 ? 'una vez' : `${MAXIMO_CAMBIOS} veces`;
        return `Si no puede venir, cambie la hora aquí mismo: ${veces} y mínimo ${HORAS_PARA_CAMBIAR} horas antes.`;
    }

    /* ===== CAMBIAR LA HORA DE UNA CITA PAGADA ===== */

    buscar('listo-cambiar').addEventListener('click', () => {
        cambiando = true;
        pedido.inicio = null;
        abrirHoras();
    });

    // Antes de cambiarla muestra a qué hora queda: no hay muchas oportunidades
    function preguntarCambio() {
        buscar('horas').querySelectorAll('.hora').forEach((boton) => {
            boton.setAttribute('aria-pressed', String(boton.textContent === comoHora(pedido.inicio)));
        });
        const ultima = cita.cambios + 1 >= MAXIMO_CAMBIOS ? ' Después no la puede cambiar otra vez.' : '';
        buscar('cambio-texto').textContent = `Su cita queda para el ${comoFecha(pedido.dia)}, ${comoHora(pedido.inicio)}${ultima}`;
        buscar('cambio').hidden = false;
        buscar('cambio').scrollIntoView({ block: 'center' });
    }

    function terminarCambio() {
        cambiando = false;
        pedido.dia = cita.dia;
        pedido.inicio = cita.inicio;
        abrirListo();
    }

    buscar('cambio-boton').addEventListener('click', async () => {
        const boton = buscar('cambio-boton');
        boton.disabled = true;
        const respuesta = await Agenda.pedir('cambiar', { codigo: cita.codigo, llave: cita.llave, dia: pedido.dia, inicio: pedido.inicio });
        boton.disabled = false;
        if (respuesta.error === 'ocupado') {
            pedido.inicio = null;
            await abrirHoras();
            avisar(ERRORES.ocupado);
            return;
        }
        if (respuesta.ok) cita = respuesta.cita;
        if (respuesta.error === 'conexion') { // Se queda aquí, para que intente otra vez
            avisar(mensajeDe('conexion'));
            aviso.scrollIntoView({ block: 'center' });
            return;
        }
        terminarCambio();
        avisar(respuesta.ok ? 'Listo, la hora quedó cambiada. Si la tenía en el calendario, guárdela otra vez y borre la vieja.' : mensajeDe(respuesta.error));
    });

    // La que ya tiene sigue guardada en el celular y sale arriba, en "Sus citas"
    buscar('otra-cita').addEventListener('click', () => {
        const actual = cita;
        misCitas = misCitas.filter((una) => una.codigo !== actual.codigo);
        if (actual.estado === 'libre') recuerdo.borrar(actual.codigo);
        else misCitas = [...misCitas, actual].sort(porFecha);
        cita = null;
        pedido.servicio = null;
        pedido.dia = null;
        pedido.inicio = null;
        formulario.reset();
        avisar('');
        pintarServicios();
        pintarInicio();
        irA('servicio');
    });

    /* ===== ESTAR PENDIENTE: vuelve a preguntar por si algo cambió ===== */

    async function revisar() {
        if (document.hidden) return;
        if (pasoActual === 'hora') {
            await traerCupos();
        } else if (pasoActual === 'pago') {
            await yaLaConfirmaron();
        } else if (pasoActual === 'listo' && cita.estado !== 'libre') {
            const respuesta = await Agenda.pedir('mia', cita);
            if (!respuesta.ok || pasoActual !== 'listo' || respuesta.cita.codigo !== cita.codigo) return;
            const igual = ['estado', 'dia', 'inicio'].every((dato) => respuesta.cita[dato] === cita[dato]);
            if (igual) return;
            cita = respuesta.cita;
            pedido.dia = cita.dia; // El barbero la pudo mover desde el panel
            pedido.inicio = cita.inicio;
            pintarListo();
            irA('listo', { enfocar: false });
        }
    }

    setInterval(revisar, CADA_CUANTO);
    document.addEventListener('visibilitychange', revisar);
    window.addEventListener('storage', revisar); // En prueba: el panel abierto en otra pestaña

    /* ===== BOTONES DE VOLVER ===== */

    document.querySelectorAll('[data-volver]').forEach((boton) => {
        boton.addEventListener('click', () => {
            avisar('');
            if (cambiando) {
                terminarCambio();
                return;
            }
            if (boton.dataset.volver === 'hora') abrirHoras();
            else irA(boton.dataset.volver);
        });
    });

    /* ===== AL ABRIR LA PÁGINA ===== */

    async function empezar() {
        // Cinta de prueba: sale mientras falte un número o la agenda no esté conectada
        const faltaAlgo = MODO_PRUEBA || !WHATSAPP || !PAGOS.some((cuenta) => cuenta.numero);
        buscar('cinta-prueba').hidden = !faltaAlgo;
        buscar('regla-cambio').textContent = reglaDeCambio();

        // ¿Viene de la lista de precios con el servicio escogido?
        pedido.servicio = servicioDe(new URLSearchParams(location.search).get('servicio'));
        pintarServicios();
        pintarInicio();
        irA('servicio', { enfocar: false });
        if (await retomar()) return;
        if (pedido.servicio) abrirHoras({ enfocar: false });
    }

    const porFecha = (una, otra) => una.dia.localeCompare(otra.dia) || una.inicio - otra.inicio;

    // ¿Todavía sirve? Las que ya pasaron, se vencieron o se borraron no
    function estaViva(una) {
        const ahora = ahoraEnBuga();
        const yaPaso = una.dia < ahora.dia || (una.dia === ahora.dia && una.inicio + una.minutos <= ahora.minutos);
        return Boolean(servicioDe(una.servicio)) && !yaPaso && una.estado !== 'vencida';
    }

    // Busca las citas de este celular. Si tiene una sola, vuelve derecho a ella;
    // si tiene varias, las muestra para que escoja
    async function retomar() {
        const guardadas = recuerdo.leer();
        if (!guardadas.length) return false;
        const respuestas = await Promise.all(guardadas.map((una) => Agenda.pedir('mia', una)));
        const vivas = [];
        respuestas.forEach((respuesta, i) => {
            if (respuesta.ok && estaViva(respuesta.cita)) vivas.push(respuesta.cita);
            else if (respuesta.ok || respuesta.error === 'no_existe') recuerdo.borrar(guardadas[i].codigo);
        });
        if (pasoActual !== 'servicio') return true; // Ya empezó a separar otra mientras cargaba
        misCitas = vivas.sort(porFecha);
        pintarInicio();
        if (!vivas.length) return false;
        if (vivas.length === 1) abrirCita(vivas[0], { enfocar: false });
        return true;
    }

    function abrirCita(una, opciones) {
        cita = una;
        pedido.servicio = servicioDe(cita.servicio);
        pedido.dia = cita.dia;
        pedido.inicio = cita.inicio;
        if (cita.estado === 'apartada') abrirPago(opciones);
        else abrirListo(opciones);
    }

    empezar();
})();
