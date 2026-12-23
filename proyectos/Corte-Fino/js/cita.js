'use strict';

/* =========================================================
   SEPARAR CITA: servicio → día y hora → datos → pago → listo
   Usa los datos de datos.js y pide los cupos a agenda.js.
   El celular recuerda su cita: si vuelve a abrir la página, ve cómo va
   ========================================================= */

(() => {
    const buscar = (id) => document.getElementById(id);

    const pasos = [...document.querySelectorAll('[data-paso]')];
    const orden = ['servicio', 'hora', 'datos', 'pago', 'listo'];
    const avance = buscar('avance');
    const formulario = buscar('formulario');
    const aviso = buscar('aviso');

    // Lo que el cliente va escogiendo
    const pedido = { servicio: null, dia: null, inicio: null };
    let cita = null;    // La cita ya apartada
    let reloj = null;   // El contador del pago
    let agenda = [];    // Los días y sus horas, como los mandó la agenda
    let pasoActual = 'servicio';

    const CADA_CUANTO = 30 * 1000; // Cada cuánto se vuelve a preguntar si algo cambió
    const SVG = 'http://www.w3.org/2000/svg';

    // La cita de este celular: su código y su llave
    const MI_CITA = 'corte-fino-mi-cita';
    const recuerdo = {
        leer() { try { return JSON.parse(localStorage.getItem(MI_CITA)); } catch { return null; } },
        guardar({ codigo, llave }) { try { localStorage.setItem(MI_CITA, JSON.stringify({ codigo, llave })); } catch { /* modo privado */ } },
        borrar() { try { localStorage.removeItem(MI_CITA); } catch { /* modo privado */ } }
    };

    const servicioDe = (id) => SERVICIOS.find((servicio) => servicio.id === id) || null;

    /* ===== CAMBIAR DE PASO ===== */

    function irA(nombre, { enfocar = true } = {}) {
        pasoActual = nombre;
        pasos.forEach((paso) => { paso.hidden = paso.dataset.paso !== nombre; });

        const numero = orden.indexOf(nombre) + 1;
        buscar('avance-texto').textContent = nombre === 'listo' ? (cita.estado === 'libre' ? 'Cupo anulado' : 'Cupo separado') : `Paso ${numero} de 4`;
        avance.style.setProperty('--avance', (numero - 0.5) / 4.5);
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

    const SELLOS = { enviada: 'Por revisar', confirmada: 'Pagada', libre: 'Anulada' };

    function pintarResumen() {
        const estado = cita ? cita.estado : '';
        buscar('tiquete').classList.toggle('esta-vacio', !pedido.servicio); // En celular no estorba mientras no diga nada
        buscar('tiquete').dataset.estado = estado;
        buscar('resumen-servicio').textContent = pedido.servicio ? pedido.servicio.nombre : 'Por escoger';
        buscar('resumen-hora').textContent = pedido.inicio !== null
            ? `${comoFecha(pedido.dia)}, ${comoHora(pedido.inicio)}`
            : 'Por escoger';
        buscar('resumen-valor').textContent = pedido.servicio ? enPesos(pedido.servicio.precio) : '';
        buscar('tiquete-codigo').textContent = cita ? cita.codigo : '';
        buscar('tiquete-sello').textContent = SELLOS[estado] || '';
        buscar('tiquete-sello').hidden = !SELLOS[estado];
    }

    /* ===== PASO 1: SERVICIO ===== */

    function pintarServicios() {
        buscar('servicios').replaceChildren(...SERVICIOS.map((servicio) => {
            // La misma tecla de la lista de precios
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

    // Pide los cupos y muestra el paso. Mientras llegan, dice que está buscando
    async function abrirHoras(opciones) {
        avisar('');
        agenda = [];
        buscar('dias').replaceChildren();
        buscar('horas').replaceChildren();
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
        buscar('dia-escogido').textContent = suDia ? comoFecha(suDia.dia) : 'No hay cupos por ahora. Escríbanos por Instagram.';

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
        abrirPago();
    });

    // Si ya había un error, se quita apenas lo corrige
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
        buscar('cuentas').replaceChildren(...PAGOS.map((cuenta) => {
            const renglon = document.createElement('li');
            const textos = document.createElement('div');
            const nombre = document.createElement('span');
            const numero = document.createElement('strong');

            renglon.className = 'cuenta';
            nombre.textContent = cuenta.titular ? `${cuenta.nombre}, a nombre de ${cuenta.titular}` : cuenta.nombre;
            numero.textContent = cuenta.numero || 'Número pendiente';
            textos.append(nombre, numero);
            renglon.append(textos);

            if (cuenta.numero) {
                const copiar = document.createElement('button');
                copiar.type = 'button';
                copiar.className = 'boton boton--borde';
                copiar.textContent = 'Copiar';
                copiar.setAttribute('aria-label', `Copiar el número de ${cuenta.nombre}`);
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

    // Deja escrito el mensaje; el cliente solo adjunta la foto del comprobante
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

    async function seAcaboElTiempo() {
        empezarDeNuevo();
        await abrirHoras();
        avisar('Se acabó el tiempo y el cupo quedó libre. Si ya transfirió, no pague otra vez: mande el comprobante por WhatsApp y le buscamos hora.');
    }

    // Olvida la cita de este celular
    function empezarDeNuevo() {
        clearInterval(reloj);
        recuerdo.borrar();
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
            texto: 'Su cupo está guardado y nadie más lo puede tomar. Apenas veamos la plata, esta página cambia a pagada. Puede cerrarla y volver a abrirla cuando quiera.'
        },
        confirmada: {
            titulo: ['Todo listo,', 'lo esperamos'],
            texto: 'Ya vimos su pago. Si algo se le complica, escríbanos con tiempo.'
        },
        libre: {
            titulo: ['Esta cita', 'quedó anulada'],
            texto: 'La barbería soltó este cupo. Si ya había pagado, escríbanos por WhatsApp con el código de la cita.'
        }
    };

    function abrirListo(opciones) {
        avisar('');
        pintarListo();
        prepararWhatsApp();
        irA('listo', opciones);
    }

    function pintarListo() {
        const final = FINALES[cita.estado];
        const cromo = document.createElement('span');
        cromo.className = 'titulo-cromo';
        cromo.textContent = final.titulo[1];
        buscar('listo-titulo').replaceChildren(`${final.titulo[0]} `, cromo);
        buscar('listo-texto').textContent = final.texto;
        buscar('listo-whatsapp').hidden = cita.estado === 'confirmada';
        buscar('listo-llegar').hidden = cita.estado !== 'confirmada';
    }

    buscar('otra-cita').addEventListener('click', () => {
        empezarDeNuevo();
        pedido.servicio = null;
        pedido.dia = null;
        pintarServicios();
        irA('servicio');
    });

    /* ===== ESTAR PENDIENTE: vuelve a preguntar por si algo cambió ===== */

    async function revisar() {
        if (document.hidden) return;
        if (pasoActual === 'hora') {
            await traerCupos();
        } else if (pasoActual === 'listo' && cita.estado !== 'libre') {
            const respuesta = await Agenda.pedir('mia', cita);
            if (!respuesta.ok || pasoActual !== 'listo' || respuesta.cita.estado === cita.estado) return;
            cita = respuesta.cita;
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
            if (boton.dataset.volver === 'hora') abrirHoras();
            else irA(boton.dataset.volver);
        });
    });

    /* ===== AL ABRIR LA PÁGINA ===== */

    async function empezar() {
        // Cinta de prueba: sale mientras falte un número o la agenda no esté conectada
        const faltaAlgo = MODO_PRUEBA || !WHATSAPP || PAGOS.some((cuenta) => !cuenta.numero);
        buscar('cinta-prueba').hidden = !faltaAlgo;

        // ¿Viene de la lista de precios con el servicio escogido?
        pedido.servicio = servicioDe(new URLSearchParams(location.search).get('servicio'));
        pintarServicios();
        irA('servicio', { enfocar: false });
        if (await retomar()) return;
        if (pedido.servicio) abrirHoras({ enfocar: false });
    }

    // Si este celular ya tiene una cita viva, vuelve derecho a ella
    async function retomar() {
        const guardada = recuerdo.leer();
        if (!guardada) return false;
        const respuesta = await Agenda.pedir('mia', guardada);
        if (respuesta.error === 'conexion') return false;
        const suya = respuesta.cita;
        const viva = suya && servicioDe(suya.servicio) && suya.dia >= ahoraEnBuga().dia && suya.estado !== 'vencida';
        if (!viva) {
            recuerdo.borrar();
            return false;
        }
        cita = suya;
        pedido.servicio = servicioDe(cita.servicio);
        pedido.dia = cita.dia;
        pedido.inicio = cita.inicio;
        if (cita.estado === 'apartada') abrirPago({ enfocar: false });
        else abrirListo({ enfocar: false });
        return true;
    }

    empezar();
})();
