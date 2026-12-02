'use strict';

/* =========================================================
   MUNDOS EN LIENZOS - Entrada
   Se carga antes de pintar la página: avisa al CSS que hay JavaScript
   para preparar la entrada de la portada y los revelados al bajar.
   ========================================================= */

document.documentElement.classList.add("mov-entrada");
setTimeout(() => document.documentElement.classList.add("mov-entrada-lista"), 700);
document.documentElement.classList.add("con-js");
setTimeout(() => document.documentElement.classList.add("mov-seguro"), 2500);
