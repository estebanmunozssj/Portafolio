/* =========================================
   S. B. PRIVÉ - Club Privé en Google Wallet
   Va en el MISMO Apps Script que Codigo.gs, como un segundo archivo (Wallet.gs).
   Hace tres cosas:
   1. crearClaseWallet(): crea el diseño de la tarjeta en Google (se ejecuta UNA vez)
   2. enlaceWallet(): arma el enlace "Agregar a Google Wallet" de cada cliente
   3. actualizarWallet(): cuando el equipo sella, quita o canjea, la tarjeta del celular cambia sola
   Si Wallet no está configurado o Google falla, la tarjeta de la página sigue funcionando igual.
   La guía está en fidelizacion/INSTALAR.md (sección Google Wallet)
   ========================================= */

// ===== DATOS DE LA CUENTA DE WALLET (consola de Google Pay y Wallet) =====
const WALLET_EMISOR = '3388000000023273582';             // "ID de la entidad emisora"
const WALLET_CLASE = WALLET_EMISOR + '.club_prive';       // El diseño de la tarjeta (uno solo para todos)
const WALLET_SITIO = 'https://sbprive.com';
const WALLET_ORIGENES = ['https://sbprive.com', 'https://www.sbprive.com'];

// ===== CÓMO SE VE LA TARJETA =====
const WALLET_COLOR = '#0E2A1C';                                     // Verde de la marca
const WALLET_LOGO = WALLET_SITIO + '/img/wallet/logo.png';          // 660 x 660, va en círculo
const WALLET_PORTADA = WALLET_SITIO + '/img/wallet/portada.png';    // 1032 x 336, franja de abajo
const WALLET_PREMIO = 'un decant de 10 ml del perfume que elijas';  // Si cambia el premio, cámbialo aquí y en la página

const WALLET_API = 'https://walletobjects.googleapis.com/walletobjects/v1';

// ===== 1. CREAR (O ACTUALIZAR) EL DISEÑO: ejecutar desde el editor =====
// La primera vez lo crea. Si cambias colores, textos o imágenes, ejecútala otra vez y lo actualiza
function crearClaseWallet() {
  const clase = {
    id: WALLET_CLASE,
    issuerName: 'S. B. Privé',
    programName: 'Club Privé',
    programLogo: imagen(WALLET_LOGO, 'Monograma de S. B. Privé'),
    heroImage: imagen(WALLET_PORTADA, 'Club Privé, alta perfumería'),
    hexBackgroundColor: WALLET_COLOR,
    countryCode: 'CO',
    reviewStatus: 'UNDER_REVIEW',
    // Varias personas pueden guardar la misma tarjeta: así nadie le "aparta" la tarjeta a otro
    // escribiendo su celular primero. Solo se ve el primer nombre y los sellos, igual que en la página
    multipleDevicesAndHoldersAllowedStatus: 'MULTIPLE_HOLDERS',
    linksModuleData: {
      uris: [
        { uri: WALLET_SITIO + '/fidelidad.html', description: 'Ver mi tarjeta en sbprive.com', id: 'tarjeta' },
        { uri: WALLET_SITIO + '/catalogo.html', description: 'Catálogo', id: 'catalogo' },
        { uri: 'https://wa.me/573158599499', description: 'Escribir por WhatsApp', id: 'whatsapp' }
      ]
    }
  };

  const existe = llamarWallet('get', '/loyaltyClass/' + WALLET_CLASE);
  const respuesta = existe.codigo === 200
    ? llamarWallet('patch', '/loyaltyClass/' + WALLET_CLASE, clase)
    : llamarWallet('post', '/loyaltyClass', clase);
  if (respuesta.codigo !== 200) throw new Error('Google respondió ' + respuesta.codigo + ': ' + respuesta.texto);
  Logger.log((existe.codigo === 200 ? 'Diseño actualizado: ' : 'Diseño creado: ') + WALLET_CLASE);
}

// ===== 2. ENLACE "AGREGAR A GOOGLE WALLET" =====
// Devuelve null si Wallet todavía no está configurado (la página entonces no muestra el botón)
function enlaceWallet(fila) {
  const llave = llaveWallet();
  if (!llave) return null;
  const ahora = Math.floor(Date.now() / 1000);
  const jwt = firmar({
    iss: llave.client_email,
    aud: 'google',
    typ: 'savetowallet',
    iat: ahora,
    origins: WALLET_ORIGENES,
    // Si la tarjeta ya existe en Google, Google usa la que tiene y no estos datos
    payload: { loyaltyObjects: [objetoWallet(fila)] }
  }, llave);
  return 'https://pay.google.com/gp/v/save/' + jwt;
}

// ===== 3. ACTUALIZAR LA TARJETA DEL CELULAR =====
// Se llama después de sellar, quitar o canjear. Nunca rompe el sello: si falla, solo lo anota
function actualizarWallet(fila) {
  try {
    if (!llaveWallet()) return;
    const objeto = objetoWallet(fila);
    const respuesta = llamarWallet('patch', '/loyaltyObject/' + objeto.id, objeto);
    // 404: el cliente todavía no la ha guardado en su Wallet. No pasa nada: al guardarla sale al día
    if (respuesta.codigo !== 200 && respuesta.codigo !== 404) {
      console.error('Wallet no se actualizó (' + respuesta.codigo + '): ' + respuesta.texto);
    }
  } catch (err) {
    console.error('Wallet no se actualizó: ' + err);
  }
}

// La tarjeta de un cliente: solo primer nombre y sellos (nunca el celular)
function objetoWallet(fila) {
  const sellos = Number(fila.valores[2]) || 0;
  const premios = Number(fila.valores[3]) || 0;
  const faltan = SELLOS_PARA_PREMIO - sellos;
  const estado = sellos >= SELLOS_PARA_PREMIO
    ? 'Tarjeta llena. Escríbenos y tu próximo pedido lleva ' + WALLET_PREMIO + '.'
    : 'Te ' + (faltan === 1 ? 'falta 1 sello' : 'faltan ' + faltan + ' sellos') + ' para tu decant de regalo.';

  return {
    id: idWallet(String(fila.valores[0])),
    classId: WALLET_CLASE,
    state: 'ACTIVE',
    accountName: primerNombre(fila.valores[1]),
    loyaltyPoints: { label: 'Sellos', balance: { string: sellos + ' de ' + SELLOS_PARA_PREMIO } },
    secondaryLoyaltyPoints: { label: 'Regalos', balance: { int: premios } },
    textModulesData: [
      { id: 'estado', header: 'Tu tarjeta', body: estado },
      { id: 'como', header: 'Cómo funciona',
        body: 'Cada pedido suma un sello cuando confirmamos tu pago. Al completar ' + SELLOS_PARA_PREMIO +
              ', tu próximo pedido lleva ' + WALLET_PREMIO + '.' }
    ]
  };
}

// El ID de la tarjeta en Google no lleva el celular: es una huella que no se puede devolver al número
function idWallet(celular) {
  const props = PropertiesService.getScriptProperties();
  let sal = props.getProperty('WALLET_SAL');
  if (!sal) {
    sal = Utilities.getUuid();
    props.setProperty('WALLET_SAL', sal); // Se crea sola la primera vez. No la borres: cambiaría todos los ID
  }
  const huella = Utilities.computeHmacSha256Signature(celular, sal)
    .map((b) => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
  return WALLET_EMISOR + '.cp' + huella.slice(0, 32);
}

// ===== CONEXIÓN CON GOOGLE =====

// La llave del robot (el archivo .json), guardada en Propiedades del script como WALLET_LLAVE
function llaveWallet() {
  const texto = PropertiesService.getScriptProperties().getProperty('WALLET_LLAVE');
  if (!texto) return null;
  try {
    const llave = JSON.parse(texto);
    return llave.client_email && llave.private_key ? llave : null;
  } catch (err) {
    console.error('WALLET_LLAVE no es un JSON válido');
    return null;
  }
}

function llamarWallet(metodo, ruta, cuerpo) {
  const opciones = {
    method: metodo,
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + tokenWallet() },
    muteHttpExceptions: true
  };
  if (cuerpo) opciones.payload = JSON.stringify(cuerpo);
  const respuesta = UrlFetchApp.fetch(WALLET_API + ruta, opciones);
  return { codigo: respuesta.getResponseCode(), texto: respuesta.getContentText() };
}

// Permiso de 1 hora para hablar con la API (se guarda 50 minutos para no pedirlo en cada sello)
function tokenWallet() {
  const memoria = CacheService.getScriptCache();
  const guardado = memoria.get('wallet_token');
  if (guardado) return guardado;

  const llave = llaveWallet();
  if (!llave) throw new Error('Falta WALLET_LLAVE en Propiedades del script');
  const ahora = Math.floor(Date.now() / 1000);
  const jwt = firmar({
    iss: llave.client_email,
    scope: 'https://www.googleapis.com/auth/wallet_object.issuer',
    aud: 'https://oauth2.googleapis.com/token',
    iat: ahora,
    exp: ahora + 3600
  }, llave);
  const respuesta = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', {
    method: 'post',
    payload: { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt },
    muteHttpExceptions: true
  });
  const datos = JSON.parse(respuesta.getContentText());
  if (!datos.access_token) throw new Error('Google no dio permiso: ' + respuesta.getContentText());
  memoria.put('wallet_token', datos.access_token, 50 * 60);
  return datos.access_token;
}

// Firma un JWT con la llave privada del robot (RS256)
function firmar(datos, llave) {
  const base64 = (texto) => Utilities.base64EncodeWebSafe(texto).replace(/=+$/, '');
  const cabeza = base64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const cuerpo = base64(Utilities.newBlob(JSON.stringify(datos)).getBytes());
  const firma = Utilities.computeRsaSha256Signature(cabeza + '.' + cuerpo, llave.private_key);
  return cabeza + '.' + cuerpo + '.' + base64(firma);
}

function imagen(url, descripcion) {
  return {
    sourceUri: { uri: url },
    contentDescription: { defaultValue: { language: 'es', value: descripcion } }
  };
}

// ===== PRUEBA DESDE EL EDITOR =====
// Ejecútala después de crearClaseWallet: crea un enlace de prueba (no toca la hoja)
// y lo muestra en el registro. Ábrelo en tu celular Android para ver la tarjeta
function probarWallet() {
  if (!llaveWallet()) throw new Error('Falta WALLET_LLAVE en Propiedades del script');
  const prueba = { valores: ['3000000000', 'Prueba Privé', 2, 0] };
  Logger.log(enlaceWallet(prueba));
}
