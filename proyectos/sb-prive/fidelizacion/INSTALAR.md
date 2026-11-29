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
| `fidelizacion/probar-backend.js` | Prueba `Codigo.gs` en tu computador sin tocar la hoja real |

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
