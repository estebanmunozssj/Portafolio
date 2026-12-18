// Prueba fidelizacion/Codigo.gs y Wallet.gs en tu computador, imitando Google (no toca la hoja real ni Wallet).
// Uso, desde la carpeta sb-prive:  node fidelizacion/probar-backend.js
const fs = require('fs');
const vm = require('vm');
const crypto = require('crypto');
const codigo = fs.readFileSync(require("path").join(__dirname, "Codigo.gs"), "utf8");
const wallet = fs.readFileSync(require("path").join(__dirname, "Wallet.gs"), "utf8");

// Imitación de Utilities y UrlFetchApp de Google (con criptografía de verdad, para revisar las firmas)
const aBytes = (b) => Array.from(b, (x) => (x > 127 ? x - 256 : x)); // Google devuelve bytes con signo
const deBytes = (d) => (typeof d === 'string' ? Buffer.from(d, 'utf8') : Buffer.from(d.map((x) => x & 0xff)));
const Utilities = {
  getUuid: () => crypto.randomUUID(),
  newBlob: (t) => ({ getBytes: () => aBytes(Buffer.from(t, 'utf8')) }),
  base64EncodeWebSafe: (d) => deBytes(d).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
  computeHmacSha256Signature: (v, k) => aBytes(crypto.createHmac('sha256', k).update(v).digest()),
  computeRsaSha256Signature: (v, pem) => aBytes(crypto.createSign('RSA-SHA256').update(v).sign(pem))
};
const llamadas = [];
let respuestaGoogle = () => ({ codigo: 200, texto: '{}' });
const UrlFetchApp = {
  fetch(url, opciones) {
    llamadas.push({ url, metodo: opciones.method, cuerpo: opciones.payload });
    if (url.includes('oauth2')) return { getResponseCode: () => 200, getContentText: () => '{"access_token":"tok123"}' };
    const r = respuestaGoogle(url, opciones);
    if (r.lanzar) throw new Error('sin internet');
    return { getResponseCode: () => r.codigo, getContentText: () => r.texto };
  }
};

function hojaFalsa(nombre) {
  const filas = [];
  const h = {
    nombre, filas,
    getRange(a, b, c, d) {
      if (typeof a === 'string') return { setNumberFormat() {} };
      const fila = a, col = b, nf = c || 1, nc = d || 1;
      return {
        setValues(v) { for (let i = 0; i < nf; i++) { filas[fila - 1 + i] = filas[fila - 1 + i] || []; for (let j = 0; j < nc; j++) filas[fila - 1 + i][col - 1 + j] = v[i][j]; } return { setFontWeight() {} }; },
        setValue(v) { filas[fila - 1][col - 1] = v; }
      };
    },
    setFrozenRows() {},
    appendRow(r) { filas.push([...r]); },
    getDataRange() { return { getValues: () => filas.map((r) => [...r]) }; }
  };
  return h;
}
const hojas = {};
const memoria = {};
const props = {};
const ctx = {
  console, Date, JSON, String, Number, Math, Error,
  SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: (n) => hojas[n] || null, insertSheet: (n) => (hojas[n] = hojaFalsa(n)) }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
  CacheService: { getScriptCache: () => ({ get: (k) => memoria[k] || null, put: (k, v) => { memoria[k] = v; } }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ setMimeType: () => ({ texto: t }) }) },
  Logger: { log() {} },
  Utilities, UrlFetchApp
};
vm.createContext(ctx);
vm.runInContext(codigo, ctx);
vm.runInContext(wallet, ctx);

const pedir = (datos) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(datos) } }).texto);
let fallas = 0;
function revisar(nombre, condicion, detalle) {
  console.log(`${condicion ? '✅' : '❌'} ${nombre}${condicion ? '' : '  → ' + JSON.stringify(detalle)}`);
  if (!condicion) fallas++;
}

ctx.instalar();
revisar('instalar crea Clientes e Historial', hojas.Clientes && hojas.Historial && hojas.Clientes.filas[0][0] === 'Celular');
let r = pedir({ accion: 'entrar', pin: '123456' });
revisar('sin PIN configurado avisa', r.error === 'sin_pin', r);
try { ctx.cambiarPin(); revisar('cambiarPin rechaza 000000', false); } catch (e) { revisar('cambiarPin rechaza 000000', true); }
props.PIN = '482913';

r = pedir({ accion: 'inscribir', nombre: 'Laura Gómez', celular: '316 555 1234', acepta: false });
revisar('sin autorización no inscribe', r.error === 'falta_autorizacion', r);
r = pedir({ accion: 'inscribir', nombre: 'L', celular: '3165551234', acepta: true });
revisar('nombre muy corto', r.error === 'nombre_invalido', r);
r = pedir({ accion: 'inscribir', nombre: 'Laura Gómez', celular: '12345', acepta: true });
revisar('celular inválido', r.error === 'celular_invalido', r);
r = pedir({ accion: 'inscribir', nombre: '  Laura   Gómez ', celular: '+57 316-555-1234', acepta: true });
revisar('inscribe con +57 y guiones', r.ok && r.tarjeta.nombre === 'Laura' && r.tarjeta.sellos === 0, r);
revisar('guarda celular limpio y nombre ordenado', hojas.Clientes.filas[1][0] === '3165551234' && hojas.Clientes.filas[1][1] === 'Laura Gómez', hojas.Clientes.filas[1]);
r = pedir({ accion: 'inscribir', nombre: 'Otra Persona', celular: '3165551234', acepta: true });
revisar('no duplica ni cambia el nombre', r.yaExistia && hojas.Clientes.filas.length === 2 && hojas.Clientes.filas[1][1] === 'Laura Gómez', r);

r = pedir({ accion: 'tarjeta', celular: '3165551234' });
revisar('tarjeta pública solo da primer nombre', r.ok && r.tarjeta.nombre === 'Laura' && !('celular' in r.tarjeta), r);
revisar('sin llave de Wallet no hay enlace ni llamadas', r.wallet === null && llamadas.length === 0, r);
r = pedir({ accion: 'tarjeta', celular: '3000000000' });
revisar('tarjeta de celular desconocido', r.error === 'no_existe', r);

r = pedir({ accion: 'sellar', celular: '3165551234', pin: '000001' });
revisar('PIN equivocado no sella', r.error === 'pin_incorrecto' && hojas.Clientes.filas[1][2] === 0, r);
r = pedir({ accion: 'sellar', celular: '3165551234', pin: '482913' });
revisar('sella con PIN correcto', r.ok && r.cliente.sellos === 1 && r.cliente.nombre === 'Laura Gómez', r);
r = pedir({ accion: 'sellar', celular: '3165551234', pin: '482913' });
revisar('segundo sello seguido pide confirmar', r.error === 'muy_pronto' && r.cliente.sellos === 1, r);
r = pedir({ accion: 'sellar', celular: '3165551234', pin: '482913', forzar: true });
revisar('con confirmación sí sella', r.ok && r.cliente.sellos === 2, r);
r = pedir({ accion: 'quitar', celular: '3165551234', pin: '482913' });
revisar('quitar sello', r.ok && r.cliente.sellos === 1, r);
r = pedir({ accion: 'canjear', celular: '3165551234', pin: '482913' });
revisar('no canjea con tarjeta incompleta', r.error === 'faltan_sellos', r);
for (let i = 0; i < 5; i++) pedir({ accion: 'sellar', celular: '3165551234', pin: '482913', forzar: true });
r = pedir({ accion: 'buscar', celular: '3165551234', pin: '482913' });
revisar('llega a 6', r.cliente.sellos === 6, r);
r = pedir({ accion: 'sellar', celular: '3165551234', pin: '482913', forzar: true });
revisar('tarjeta llena no suma más', r.error === 'tarjeta_llena' && r.cliente.sellos === 6, r);
r = pedir({ accion: 'canjear', celular: '3165551234', pin: '482913' });
revisar('canjea: vuelve a 0 y suma premio', r.ok && r.cliente.sellos === 0 && r.cliente.premios === 1, r);
r = pedir({ accion: 'quitar', celular: '3165551234', pin: '482913' });
revisar('no quita bajo 0', r.error === 'sin_sellos', r);

const acciones = hojas.Historial.filas.slice(1).map((f) => f[3]);
revisar('historial anota todo', acciones[0] === 'Inscripción' && acciones.includes('Sello (confirmado)') && acciones.includes('Sello quitado') && acciones.at(-1) === 'Premio canjeado', acciones);

r = pedir({ accion: 'borrar_todo' });
revisar('acción desconocida', r.error === 'accion_desconocida', r);
r = JSON.parse(ctx.doPost({ postData: { contents: 'no es json' } }).texto);
revisar('petición basura', r.error === 'peticion_invalida', r);

for (let i = 0; i < 7; i++) pedir({ accion: 'entrar', pin: '111111' });
r = pedir({ accion: 'entrar', pin: '482913' });
revisar('tras 8 fallos bloquea incluso el PIN correcto', r.error === 'bloqueado', r);

// ===== GOOGLE WALLET =====
console.log('\nGoogle Wallet');
delete memoria.fallos_pin; // Termina el bloqueo de la prueba anterior
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
props.WALLET_LLAVE = JSON.stringify({
  client_email: 'club-prive-wallet@club-prive-wallet.iam.gserviceaccount.com',
  private_key: privateKey.export({ type: 'pkcs8', format: 'pem' })
});
const leerJwt = (enlace) => {
  const jwt = enlace.replace('https://pay.google.com/gp/v/save/', '');
  const [c, d, f] = jwt.split('.');
  const valida = crypto.createVerify('RSA-SHA256').update(c + '.' + d).verify(publicKey, Buffer.from(f, 'base64url'));
  return { valida, datos: JSON.parse(Buffer.from(d, 'base64url').toString('utf8')) };
};

r = pedir({ accion: 'tarjeta', celular: '3165551234' });
const jwt = r.wallet && leerJwt(r.wallet);
revisar('con llave la tarjeta trae enlace de Wallet', r.ok && /^https:\/\/pay\.google\.com\/gp\/v\/save\//.test(r.wallet), r);
revisar('el enlace está bien firmado', jwt && jwt.valida, jwt);
const obj = jwt.datos.payload.loyaltyObjects[0];
revisar('enlace para Google, tipo savetowallet, solo sbprive.com', jwt.datos.aud === 'google' && jwt.datos.typ === 'savetowallet' && jwt.datos.origins.every((o) => o.includes('sbprive.com')), jwt.datos);
revisar('la tarjeta lleva primer nombre, sellos y regalos', obj.accountName === 'Laura' && obj.loyaltyPoints.balance.string === '0 de 6' && obj.secondaryLoyaltyPoints.balance.int === 1, obj);
revisar('el celular no viaja a Google', !JSON.stringify(jwt.datos).includes('3165551234') && !JSON.stringify(jwt.datos).includes('Gómez'), jwt.datos);
revisar('ID con el emisor y sin caracteres raros', /^3388000000023273582\.cp[0-9a-f]{32}$/.test(obj.id), obj.id);
const r2 = pedir({ accion: 'tarjeta', celular: '316 555 1234' });
revisar('el mismo cliente siempre tiene el mismo ID', leerJwt(r2.wallet).datos.payload.loyaltyObjects[0].id === obj.id);
r = pedir({ accion: 'inscribir', nombre: 'Andrés Ruiz', celular: '3001112233', acepta: true });
revisar('al inscribirse también llega el enlace', r.ok && leerJwt(r.wallet).valida && leerJwt(r.wallet).datos.payload.loyaltyObjects[0].accountName === 'Andrés', r);
revisar('ver o sacar la tarjeta no llama a Google', llamadas.length === 0, llamadas);

respuestaGoogle = () => ({ codigo: 200, texto: '{}' });
r = pedir({ accion: 'sellar', celular: '3165551234', pin: '482913', forzar: true });
let parche = llamadas.find((l) => l.metodo === 'patch');
revisar('sellar actualiza la tarjeta del celular', r.ok && parche && parche.url.endsWith('/loyaltyObject/' + obj.id) && JSON.parse(parche.cuerpo).loyaltyPoints.balance.string === '1 de 6', llamadas);
revisar('pide permiso a Google con la llave', llamadas[0].url.includes('oauth2.googleapis.com/token'), llamadas[0]);
r = pedir({ accion: 'sellar', celular: '3165551234', pin: '482913', forzar: true });
revisar('el permiso se reutiliza (una sola vez)', llamadas.filter((l) => l.url.includes('oauth2')).length === 1, llamadas.length);
respuestaGoogle = () => ({ codigo: 404, texto: 'no existe' });
r = pedir({ accion: 'quitar', celular: '3165551234', pin: '482913' });
revisar('si no la ha guardado en Wallet, igual quita el sello', r.ok && r.cliente.sellos === 1, r);
respuestaGoogle = () => ({ lanzar: true });
r = pedir({ accion: 'sellar', celular: '3165551234', pin: '482913', forzar: true });
revisar('si Google falla, el sello queda igual', r.ok && r.cliente.sellos === 2 && hojas.Clientes.filas[1][2] === 2, r);
respuestaGoogle = () => ({ codigo: 200, texto: '{}' });
for (let i = 0; i < 4; i++) pedir({ accion: 'sellar', celular: '3165551234', pin: '482913', forzar: true });
llamadas.length = 0;
r = pedir({ accion: 'canjear', celular: '3165551234', pin: '482913' });
parche = JSON.parse(llamadas.find((l) => l.metodo === 'patch').cuerpo);
revisar('canjear deja la tarjeta en 0 y suma el regalo', r.ok && parche.loyaltyPoints.balance.string === '0 de 6' && parche.secondaryLoyaltyPoints.balance.int === 2, parche);
llamadas.length = 0;
r = pedir({ accion: 'sellar', celular: '3165551234', pin: '000001' });
revisar('PIN equivocado no toca Wallet', !r.ok && llamadas.length === 0, llamadas);

llamadas.length = 0;
respuestaGoogle = (url, o) => ({ codigo: o.method === 'get' ? 404 : 200, texto: '{}' });
ctx.crearClaseWallet();
let clase = llamadas.find((l) => l.metodo === 'post');
revisar('crearClaseWallet la crea si no existe', clase && clase.url.endsWith('/loyaltyClass') && JSON.parse(clase.cuerpo).id === '3388000000023273582.club_prive', llamadas);
llamadas.length = 0;
respuestaGoogle = () => ({ codigo: 200, texto: '{}' });
ctx.crearClaseWallet();
revisar('si ya existe, la actualiza', llamadas.some((l) => l.metodo === 'patch' && l.url.endsWith('/loyaltyClass/3388000000023273582.club_prive')), llamadas);
respuestaGoogle = () => ({ codigo: 400, texto: 'malo' });
try { ctx.crearClaseWallet(); revisar('crearClaseWallet avisa si Google la rechaza', false); } catch (e) { revisar('crearClaseWallet avisa si Google la rechaza', /400/.test(e.message)); }

props.WALLET_LLAVE = 'no es json';
r = pedir({ accion: 'tarjeta', celular: '3165551234' });
revisar('llave dañada: la tarjeta sigue funcionando sin enlace', r.ok && r.wallet === null, r);

console.log(fallas ? `\n${fallas} pruebas fallaron` : '\nTodas las pruebas pasaron');
process.exit(fallas ? 1 : 0);
