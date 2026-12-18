# Club Privé (tarjeta de sellos de S. B. Privé): instalación

Guía para conectar la tarjeta de sellos con Google el día de la entrega. Toma unos 30 minutos.
Hazla **con la cuenta de Google de la tienda** (priveexclusividad@gmail.com, no la tuya): la hoja con los datos de los clientes es de ellos.

## Cómo funciona (para entender qué estás instalando)

```
Cliente (fidelidad.html) ─┐
                          ├─► Google Apps Script ─► Hoja de Google Sheets
Equipo (panel.html) ──────┘   (revisa PIN y reglas)   (Clientes + Historial)
```

| Archivo | Qué es |
|---|---|
| `fidelidad.html` + `js/fidelidad.js` | Página del cliente: sacar su tarjeta y ver sus sellos |
| `panel.html` + `js/panel.js` | Panel del equipo con PIN (entrada: "Equipo Privé" en el pie de fidelidad.html) |
| `js/fidelidad-api.js` | Conexión con Google. Aquí van la dirección, el dominio y los mensajes de la tarjeta |
| `css/fidelidad.css` | Estilos de las dos páginas (usa los colores y letras de `css/estilos.css`) |
| `fidelizacion/Codigo.gs` | El programa que se pega en Google Apps Script |
| `fidelizacion/Wallet.gs` | Segundo archivo del mismo Apps Script: la tarjeta en Google Wallet (ver la sección al final) |
| `img/wallet/` | Logo (660 × 660) y portada (1032 × 336) que Google muestra en la tarjeta de Wallet, y el botón oficial "Agregar a la Billetera de Google" |
| `fidelizacion/probar-backend.js` | Prueba `Codigo.gs` y `Wallet.gs` en tu computador sin tocar la hoja real ni Wallet |

**Modo demo:** mientras `URL_TARJETA` esté vacía, o la página no esté en un dominio de `DOMINIOS_REALES`,
todo se guarda en el navegador y sale "Demo". Así el portafolio funciona como muestra sin escribir en la hoja de la tienda.

**Cómo se usa en una tienda por WhatsApp:** el cliente pide por WhatsApp como siempre. Cuando Sebastián confirma el pago,
abre el panel, busca el celular del cliente y toca **+1 sello**. Con **Avisarle por WhatsApp** le manda el mensaje
de su tarjeta y el enlace. Al llenar la tarjeta, el panel muestra **Entregar decant de regalo**: se toca cuando el decant
sale con el pedido, y la tarjeta vuelve a cero.

---

## Antes de empezar, define con Sebastián

- [ ] Cuántos sellos y cuál es el regalo (hoy: 6 pedidos → decant de 10 ml del perfume que elija)
- [ ] Si un pedido de solo decants también da sello, o si hay un valor mínimo
- [ ] Si el pedido en el que se entrega el regalo también da sello
- [ ] Si los sellos se vencen (hoy: no)
- [ ] El PIN de 6 números (que no sea una fecha de cumpleaños ni 123456)

Si cambia la cantidad de sellos: cambia `SELLOS_PARA_PREMIO` en `Codigo.gs`, `DEMO.meta` en `js/fidelidad-api.js`,
los mensajes de `MENSAJES_SELLOS` en ese mismo archivo, y los textos "Seis pedidos" / "Al completar seis" / "0/6" en `fidelidad.html`.

---

## Paso 1. Crear la hoja

1. Entra a [sheets.google.com](https://sheets.google.com) con la cuenta de la tienda.
2. Crea una hoja en blanco y llámala **S. B. Privé · Club Privé**.

## Paso 2. Pegar el programa

1. En la hoja: **Extensiones → Apps Script**.
2. Borra lo que trae el editor y pega **todo** el contenido de `fidelizacion/Codigo.gs`.
3. Arriba a la izquierda, cambia "Proyecto sin título" por **Club Privé**.
4. Guarda (ícono del disquete o Cmd + S).

## Paso 3. Crear las pestañas

1. En la lista de funciones de arriba (junto a "Ejecutar"), elige **instalar** y toca **Ejecutar**.
2. Google pide permisos. Aparece **"Google no ha verificado esta aplicación"**: es normal, porque el programa es
   de la misma tienda y no está publicado en una tienda de apps. Toca **Configuración avanzada → Ir a Club Privé (no seguro)**
   y luego **Permitir**.
3. Vuelve a la hoja: deben aparecer las pestañas **Clientes** e **Historial** con sus títulos.

## Paso 4. Poner el PIN

1. En el editor, busca la función `cambiarPin` y cambia `'000000'` por el PIN que eligió Sebastián.
2. Elige **cambiarPin** en la lista y toca **Ejecutar**. En el registro debe salir "PIN guardado".
3. **Vuelve a poner `'000000'`** en el código y guarda: el PIN ya quedó guardado en Google y no debe verse en el código.

## Paso 5. Publicar el programa

1. Arriba a la derecha: **Implementar → Nueva implementación**.
2. En el engranaje de "Seleccionar tipo", elige **Aplicación web**.
3. Llena así:
   - Descripción: `Club Privé`
   - Ejecutar como: **Yo** (la cuenta de la tienda)
   - Quién tiene acceso: **Cualquier usuario**
4. **Implementar** y copia la **URL de la aplicación web** (termina en `/exec`).
5. Pruébala: pégala en el navegador. Debe salir `{"ok":true,"mensaje":"Club Privé funcionando"}`.

> "Cualquier usuario" significa que la página puede hablar con el programa sin que el cliente inicie sesión.
> Nadie ve la hoja: el programa solo responde lo que está en `Codigo.gs`, y todo lo del equipo pide el PIN.

## Paso 6. Conectar la página

En `js/fidelidad-api.js`:

```js
const URL_TARJETA = 'https://script.google.com/macros/s/.../exec'; // La URL del paso 5
const DOMINIOS_REALES = ['sbprive.com', 'www.sbprive.com'];        // Ya está puesto
```

## Paso 7. Probar de verdad antes de publicar

1. En tu computador, abre `http://localhost:8765/fidelidad.html?real` (el `?real` usa Google aunque estés en localhost).
   No debe salir "Demo".
2. Saca una tarjeta con tu celular.
3. Abre `http://localhost:8765/panel.html?real`, entra con el PIN, búscate y ponte un sello.
4. Mira la hoja: tu fila en **Clientes** y las líneas en **Historial**.
5. Prueba un PIN equivocado una vez: debe decir "PIN incorrecto".
6. **Borra tus filas de prueba** de las dos pestañas (deja los títulos).

La primera respuesta de Google puede tardar 2 o 3 segundos. Después es más rápida.

## Paso 8. Publicar

1. En la carpeta del portafolio: commit y push de `Portafolio Web` (rama `pruebas`, después `main`).
   En estebandev.online la tarjeta sigue en modo demo (el dominio no está en `DOMINIOS_REALES`).
2. Copia los archivos al repositorio `Web sbprive.com`, revisa con `diff -rq` que queden iguales, y commit + push allá.
3. Abre `https://sbprive.com/fidelidad.html`: no debe salir "Demo".

## Paso 9. Con Sebastián

1. **Celular de la tienda:** abre `https://sbprive.com/panel.html`, entra con el PIN y agrégalo a la pantalla de inicio
   (iPhone: Compartir → Agregar a inicio. Android: ⋮ → Agregar a pantalla principal). Queda como "Club Privé".
2. Haz una prueba con él: saca su tarjeta desde su celular y desde el panel ponle el primer sello.
3. Que agregue el enlace `sbprive.com/fidelidad.html` a sus respuestas rápidas de WhatsApp Business y a la bio de Instagram.

---

## Google Wallet (tarjeta en el celular)

El cliente toca **Agregar a Google Wallet** en su tarjeta y queda guardada en la billetera de su Android.
Cada vez que el equipo sella, quita un sello o entrega el regalo, `Wallet.gs` le avisa a Google y la tarjeta
del celular cambia sola. En iPhone el botón no sale (Google Wallet no existe allá; Apple Wallet es otro proyecto).

```
Panel (+1 sello) ─► Apps Script ─► Hoja de Google
                         └──────► Google Wallet API ─► la tarjeta en el celular del cliente
```

Si Wallet falla o no está configurado, **la tarjeta de la página y los sellos siguen funcionando igual**: el botón
simplemente no aparece.

### Lo que ya está hecho (18 de diciembre de 2026, con la cuenta de la tienda)

- Cuenta de emisor en la consola de Google Pay y Wallet (`pay.google.com/business/console`): **S. B. Privé**,
  ID de la entidad emisora `3388000000023273582` (ya está en `Wallet.gs`).
- Proyecto de Google Cloud `club-prive-wallet` con la **Google Wallet API** habilitada. Sin facturación.
- Cuenta de servicio (el "robot") `club-prive-wallet@club-prive-wallet.iam.gserviceaccount.com`, agregada como
  **Desarrollador** en **Usuarios** de la consola de Wallet.
- Su llave `.json` está en `Clientes/S. B. Privé (perfumería)/Privado/`. **Nunca va en la web ni en GitHub**:
  quien la tenga puede cambiar las tarjetas del Club Privé.

### W1. Publicar la página primero

Google descarga el logo y la portada desde `sbprive.com/img/wallet/`, así que tienen que estar en línea antes del paso W4.
Publica como siempre (paso 8). Es seguro: mientras Apps Script no tenga `Wallet.gs`, el botón no aparece.

### W2. Pegar el código nuevo en Apps Script

1. Abre la hoja del Club Privé → **Extensiones → Apps Script**.
2. Reemplaza todo el contenido de `Código.gs` por el `fidelizacion/Codigo.gs` nuevo.
3. Al lado de "Archivos", toca **+ → Secuencia de comandos**, llámalo `Wallet` y pega `fidelizacion/Wallet.gs`.
4. **Guardar** (el disquete).

### W3. Guardar la llave del robot

1. Abre el `.json` de la carpeta `Privado` con TextEdit, **Cmd + A** y **Cmd + C** (todo, con las llaves `{ }`).
2. En Apps Script: **Configuración del proyecto** (el engranaje de la izquierda) → abajo, **Propiedades de la secuencia de comandos** →
   **Agregar propiedad**.
3. Propiedad: `WALLET_LLAVE`. Valor: pega todo el contenido. **Guardar propiedades de la secuencia de comandos**.

Ahí queda guardada en la cuenta de la tienda y nadie la ve desde la página.

### W4. Crear el diseño de la tarjeta

1. En el editor, arriba, elige la función **crearClaseWallet** y toca **Ejecutar**.
2. Google pide un permiso nuevo ("Conectarse a un servicio externo"): **Revisar permisos → la cuenta de la tienda →
   Configuración avanzada → Ir a … (no seguro) → Permitir**. Es el mismo aviso del paso 3: sale porque el programa es tuyo, no de Google.
3. En el registro debe salir `Diseño creado: 3388000000023273582.club_prive`.

Si cambias colores, textos o imágenes en `Wallet.gs`, vuelve a ejecutar **crearClaseWallet**: actualiza el diseño.

### W5. Probar en tu celular

Mientras Google no apruebe la cuenta (W8), **solo las cuentas de prueba** pueden guardar la tarjeta.

1. En la consola de Wallet → **Usuarios**, invita tu Gmail personal (el de tu Android) como **Desarrollador**.
2. En Apps Script ejecuta **probarWallet**. En el registro sale un enlace largo `https://pay.google.com/gp/v/save/...`.
3. Mándatelo y ábrelo en tu Android con tu cuenta: debe salir la tarjeta verde "Club Privé", "Prueba", **2 de 6**.

### W6. Publicar la versión nueva (sin cambiar la URL)

**Implementar → Gestionar implementaciones → lápiz → Versión: Nueva versión → Implementar.**
(No "Nueva implementación": cambiaría la URL de la página.)

### W7. Prueba completa

1. En tu Android abre `https://sbprive.com/fidelidad.html`, busca tu tarjeta y toca **Agregar a Google Wallet**.
2. Desde el panel ponte un sello. En uno o dos minutos la tarjeta del Wallet dice el número nuevo.
3. Quítate el sello de prueba desde el panel.

### W8. Pedir acceso de publicación (para que funcione con todos los clientes)

En la consola de Wallet → **API de la Billetera de Google → Administrar → Solicitar acceso de publicación**.
Google responde por correo en 2 o 3 días. Cuando lo apruebe, cualquier cliente con Android puede guardar su tarjeta.
Google revisa que el botón sea el oficial: ya lo es (`img/wallet/agregar-a-billetera-google.svg`, versión
en español de Latinoamérica, descargada de sus guías de marca). No le cambies colores, texto ni proporción.

### Si algo no sale

- **El botón no aparece:** falta `WALLET_LLAVE` (W3), no se publicó la versión nueva (W6), o es un iPhone.
- **Google dice que no puede agregar la tarjeta:** la cuenta del celular no es de prueba (W5) o falta la aprobación (W8).
- **La tarjeta del Wallet no cambia:** en Apps Script → **Ejecuciones** busca "Wallet no se actualizó" y el motivo.
- **Cambió el premio o el número de sellos:** cambia `SELLOS_PARA_PREMIO` en `Codigo.gs` y `WALLET_PREMIO` en `Wallet.gs`,
  corre las pruebas, pégalos, ejecuta **crearClaseWallet** y publica una versión nueva. Las tarjetas se ponen al día
  con el siguiente sello de cada cliente.
- **No borres la propiedad `WALLET_SAL`** (se crea sola): con ella se arma el ID de cada tarjeta. Si se borra,
  las tarjetas ya guardadas dejan de actualizarse.

---

## Después de la entrega

**Cambiar una regla o el código de Google:** edita `fidelizacion/Codigo.gs`, corre `node fidelizacion/probar-backend.js`
(deben pasar todas las pruebas), pega el código nuevo en Apps Script y publica así para que **no cambie la URL**:
**Implementar → Gestionar implementaciones → lápiz → Versión: Nueva versión → Implementar**.
(Si haces "Nueva implementación" sale otra URL y tendrías que cambiarla en la página.)

**Cambiar el PIN** (por ejemplo, si alguien del equipo se va): repite el paso 4.

**Un cliente pide borrar sus datos (Ley 1581):** borra su fila en **Clientes**. Sus líneas en **Historial** también,
o reemplaza su nombre y celular por "Borrado".

**Un cliente cambió de número:** cambia el celular en su fila de **Clientes** (10 números, sin espacios).

**"Demasiados intentos" en el panel:** alguien falló el PIN 8 veces. Se desbloquea solo en 10 minutos.
Si pasa seguido, alguien está intentando adivinarlo: cambia el PIN.
