(function() {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var DIBUJO = 1500;
  var ENTRE = 70;
  var RELLENO = 900;
  var INICIO = 500;
  var ems = Array.prototype.slice.call(document.querySelectorAll("[data-trazo] em"));
  if (!ems.length) return;
  ems.forEach(function(em) {
    em.style.color = "transparent";
  });
  function montar(em) {
    var estilo = getComputedStyle(em);
    var texto = em.textContent;
    var colorRelleno = em.getAttribute("data-relleno") || estilo.getPropertyValue("--trazo-color") || "";
    em.style.color = "";
    colorRelleno = colorRelleno.trim() || getComputedStyle(em).color;
    em.style.color = "transparent";
    var colorTrazo = em.getAttribute("data-trazo-color") || "#FFF2E0";
    var fuente = estilo.fontStyle + " " + estilo.fontWeight + " " + estilo.fontSize + " " + estilo.fontFamily;
    var caja = em.getBoundingClientRect();
    var pad = 12;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var lienzo = document.createElement("canvas");
    lienzo.setAttribute("aria-hidden", "true");
    lienzo.width = Math.ceil((caja.width + pad * 2) * dpr);
    lienzo.height = Math.ceil((caja.height + pad * 2) * dpr);
    lienzo.style.cssText = "position:absolute;left:" + -pad + "px;top:" + -pad + "px;width:" + (caja.width + pad * 2) + "px;height:" + (caja.height + pad * 2) + "px;pointer-events:none";
    em.style.position = "relative";
    em.style.display = "inline-block";
    em.appendChild(lienzo);
    var g = lienzo.getContext("2d");
    g.scale(dpr, dpr);
    g.font = fuente;
    g.textBaseline = "alphabetic";
    var m = g.measureText(texto);
    var base = pad + (m.fontBoundingBoxAscent || caja.height * 0.8);
    var x0 = pad;
    var letras = Array.from(texto).map(function(ch, i, arr) {
      return { ch, x: x0 + g.measureText(arr.slice(0, i).join("")).width };
    });
    var largo = parseFloat(estilo.fontSize) * 7;
    var ancho = m.width + pad;
    var fin = INICIO + (letras.length - 1) * ENTRE + DIBUJO;
    var t0 = null;
    function cuadro(ahora) {
      if (t0 === null) t0 = ahora;
      var t = ahora - t0;
      g.clearRect(0, 0, lienzo.width, lienzo.height);
      var r = Math.min(1, Math.max(0, (t - (fin - 500)) / RELLENO));
      r = r < 0.5 ? 2 * r * r : 1 - Math.pow(-2 * r + 2, 2) / 2;
      if (r > 0) {
        g.save();
        g.beginPath();
        g.rect(0, 0, pad + ancho * r, lienzo.height);
        g.clip();
        g.fillStyle = colorRelleno;
        g.fillText(texto, x0, base);
        g.restore();
      }
      g.lineWidth = 1.6;
      g.lineJoin = "round";
      g.lineCap = "round";
      g.strokeStyle = colorTrazo;
      letras.forEach(function(l, i) {
        var p = Math.min(1, Math.max(0, (t - INICIO - i * ENTRE) / DIBUJO));
        if (p <= 0) return;
        p = 1 - Math.pow(1 - p, 3);
        g.setLineDash([largo, largo]);
        g.lineDashOffset = largo * (1 - p);
        g.strokeText(l.ch, l.x, base);
      });
      if (t < fin + RELLENO) {
        requestAnimationFrame(cuadro);
        return;
      }
      em.style.color = "";
      em.removeChild(lienzo);
      em.style.position = "";
      em.style.display = "";
    }
    requestAnimationFrame(cuadro);
  }
  var listo = false;
  function iniciar() {
    if (listo) return;
    listo = true;
    ems.forEach(function(em) {
      try {
        montar(em);
      } catch (e) {
        em.style.color = "";
      }
    });
  }
  setTimeout(iniciar, 2500);
  if (document.fonts && document.fonts.load) {
    document.fonts.load('700 40px "Dancing Script"').then(iniciar, iniciar);
  } else {
    window.addEventListener("load", iniciar);
  }
})();
