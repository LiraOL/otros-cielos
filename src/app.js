// La página: el nombre, los botones y el tiempo.
(function (OC) {
  "use strict";
  const $ = id => document.getElementById(id), INICIO = "Vadohondo";
  const campo = $("nombre"), ficha = $("ficha"), cuaderno = $("cuaderno"), hoja = $("hoja");
  let cielo = null, oscura = false;

  const vista = new OC.Vista($("cielo"), { toca, tiempo: diTiempo });
  // Los nombres del cielo no se escriben debajo del título ni de los botones.
  let cajas = [];
  const mide = () => { cajas = [campo, $("resumen"), document.querySelector("nav")].map(e => e.getBoundingClientRect()); };
  vista.tapado = (x, y) => cajas.some(c => x > c.left - 40 && x < c.right + 40 && y > c.top - 20 && y < c.bottom + 4);
  addEventListener("resize", mide);

  /* ---- Un nombre, un cielo ---- */

  function pon(nombre, { escribe = true, animado = true } = {}) {
    const limpio = nombre.replace(/\s+/g, " ").trim().slice(0, 40);
    if (!limpio) return;
    if (escribe) { campo.value = limpio; ajusta(); }
    if (cielo?.nombre === limpio) return;
    const otro = OC.normaliza(limpio) !== cielo?.clave;
    cielo = OC.genera(limpio);
    const p = OC.PALETAS[cielo.paleta], raiz = document.documentElement.style;
    for (const c of ["suelo", "tinta", "acento", "lejos"]) raiz.setProperty(`--${c}`, p[c]);
    document.querySelector("meta[name=theme-color]").content = p.alto;
    document.title = `El cielo de ${limpio}`;
    $("resumen").textContent = OC.resumen(cielo);
    ficha.hidden = true;
    const primera = !vista.cielo;
    vista.pon(cielo, animado && otro);
    if (primera) { const m = vista.mejorVista(); vista.año = m.año; vista.hora = m.hora; vista.mira(m.az, m.alt); } else if (otro) coloca(escribe ? 0 : 1400);
    $("noche").max = cielo.noches - 1;
    llena(); diTiempo(); mide();
  }

  /** Se gira hacia lo mejor del cielo nuevo. Mientras alguien escribe, espera a que acabe. */
  let giro;
  function coloca(ms) { clearTimeout(giro); giro = setTimeout(() => { if (vista.elegida == null) vista.ve({ ...vista.mejorVista(), fov: vista.fov }, 1800); }, ms); }

  const enlaza = (modo = "replaceState") => { const h = `#${encodeURIComponent(cielo.nombre)}`; if (location.hash !== h) history[modo](null, "", h); };
  const pedido = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ""; } };

  let espera;
  campo.addEventListener("input", () => {
    ajusta(); clearTimeout(espera);
    espera = setTimeout(() => { if (campo.value.trim()) { pon(campo.value, { escribe: false }); enlaza(); } }, 320);
  });
  campo.addEventListener("keydown", e => { if (e.key === "Enter") campo.blur(); });
  campo.addEventListener("blur", () => { if (!campo.value.trim()) { campo.value = cielo.nombre; ajusta(); } });
  addEventListener("hashchange", () => pon(pedido() || INICIO));

  /** El campo mide lo que mide el nombre, también donde no existe field-sizing. */
  const regla = document.createElement("canvas").getContext("2d");
  function ajusta() {
    if (CSS.supports("field-sizing", "content")) { campo.style.width = "auto"; return; }
    const s = getComputedStyle(campo); regla.font = `${s.fontStyle} ${s.fontSize} ${s.fontFamily}`;
    campo.style.width = `${Math.ceil(regla.measureText(campo.value || " ").width + 14)}px`;
  }

  $("otro").addEventListener("click", () => {
    let n; do n = OC.sitio(); while (n === cielo.nombre);
    pon(n); enlaza("pushState");
  });

  /* ---- Una figura ---- */

  function elige(i) {
    const f = cielo.figuras[i];
    ficha.querySelector("h2").textContent = f.nombre.El;
    ficha.querySelector(".leyenda").textContent = f.leyenda;
    ficha.querySelector(".aviso").textContent = f.aviso ?? "";
    ficha.querySelector(".explica").textContent = f.explica;
    ficha.querySelector(".pasa").hidden = false;
    ficha.hidden = !cuaderno.hidden;
    vista.dibujos = true; $("dibujos").setAttribute("aria-pressed", "true");
    vista.enseña(i);
    marca();
  }
  function suelta() { ficha.hidden = true; vista.elegida = null; vista.sucio = true; marca(); }
  function marca() { cuaderno.querySelectorAll("li button").forEach((b, i) => b.setAttribute("aria-current", String(i === vista.elegida))); }

  function toca(i, luz) {
    if (luz) {
      suelta();
      ficha.querySelector("h2").textContent = "Una luz";
      ficha.querySelector(".leyenda").textContent = `Alguien sigue despierto en ${cielo.nombre}. No sale en la carta, pero ahí está todas las noches.`;
      ficha.querySelector(".aviso").textContent = ficha.querySelector(".explica").textContent = "";
      ficha.querySelector(".pasa").hidden = true;
      ficha.hidden = !cuaderno.hidden;
    } else if (i == null) suelta(); else elige(i);
  }
  const pasa = d => elige(((vista.elegida ?? 0) + d + cielo.figuras.length) % cielo.figuras.length);
  $("antes").addEventListener("click", () => pasa(-1));
  $("despues").addEventListener("click", () => pasa(1));
  ficha.querySelector(".cierra").addEventListener("click", suelta);

  /* ---- Todas ---- */

  const nodo = (t, clase, texto) => { const n = document.createElement(t); if (clase) n.className = clase; n.textContent = texto; return n; };
  function entrada(f, etiqueta) {
    const caja = document.createElement(etiqueta);
    caja.innerHTML = OC.dibujito(f);
    caja.append(nodo("b", "", f.nombre.El), nodo("span", "leyenda", f.leyenda));
    if (f.aviso) caja.append(nodo("span", "aviso", f.aviso));
    return caja;
  }
  function llena() {
    $("franja").textContent = `La franja blanca es ${cielo.franja.el}. ${cielo.franja.porque}`;
    cuaderno.querySelector("ol").replaceChildren(...cielo.figuras.map((f, i) => {
      const li = document.createElement("li"), b = entrada(f, "button");
      b.type = "button";
      b.addEventListener("click", () => { if (innerWidth <= 860) abre(false); elige(i); });
      li.append(b);
      return li;
    }));
    cuaderno.scrollTop = 0;
  }
  function abre(si) {
    cuaderno.hidden = !si; $("abre-cuaderno").setAttribute("aria-expanded", String(si));
    if (si) { ficha.hidden = true; cuaderno.querySelector(".cierra").focus(); cuaderno.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "center" }); }
    else if (vista.elegida != null) ficha.hidden = false;
  }
  $("abre-cuaderno").addEventListener("click", () => abre(cuaderno.hidden));
  cuaderno.querySelector(".cierra").addEventListener("click", () => { abre(false); $("abre-cuaderno").focus(); });

  $("dibujos").addEventListener("click", e => {
    vista.dibujos = !vista.dibujos; e.currentTarget.setAttribute("aria-pressed", String(vista.dibujos));
    if (!vista.dibujos) suelta();
    vista.sucio = true;
  });
  addEventListener("keydown", e => {
    if (e.key !== "Escape" || hoja.open) return;
    if (!cuaderno.hidden) abre(false); else if (!ficha.hidden) suelta();
  });

  /* ---- El tiempo ---- */

  function diTiempo() {
    const m = Math.round(vista.hora * 60 / 5) * 5, noche = Math.round(vista.año * cielo.noches) % cielo.noches;
    $("dice-hora").textContent = `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, "0")}`;
    $("dice-noche").textContent = `Noche ${noche + 1} de ${cielo.noches}, ${OC.estacion(vista.año).nombre}`;
    if (document.activeElement !== $("hora") || vista.viaje || vista.corre) $("hora").value = vista.hora;
    if (document.activeElement !== $("noche") || vista.viaje) $("noche").value = noche;
    $("hora").setAttribute("aria-valuetext", $("dice-hora").textContent);
    $("noche").setAttribute("aria-valuetext", $("dice-noche").textContent);
    $("corre").setAttribute("aria-pressed", String(!!vista.corre));
  }
  $("hora").addEventListener("input", e => { vista.viaje = null; vista.corre = false; vista.hora = +e.target.value; vista.sucio = true; diTiempo(); });
  $("noche").addEventListener("input", e => { vista.viaje = null; vista.año = +e.target.value / cielo.noches; vista.sucio = true; diTiempo(); });
  $("corre").addEventListener("click", () => {
    vista.corre = !vista.corre; vista.viaje = null;
    if (vista.corre && vista.hora > 28.8) vista.hora = 19;
    vista.sucio = true; diTiempo();
  });

  /* ---- La carta ---- */

  const dibuja = () => { $("papel").innerHTML = OC.carta(cielo, { oscura }); $("tono").setAttribute("aria-pressed", String(oscura)); };
  $("abre-carta").addEventListener("click", () => { dibuja(); hoja.showModal(); });
  $("cierra-carta").addEventListener("click", () => hoja.close());
  $("tono").addEventListener("click", () => { oscura = !oscura; dibuja(); });

  function baja(blob, extension) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `El cielo de ${cielo.nombre.replace(/[\\/:*?"<>|]/g, "-")}.${extension}`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  const enSvg = () => new Blob([OC.carta(cielo, { oscura })], { type: "image/svg+xml" });
  $("baja-svg").addEventListener("click", () => baja(enSvg(), "svg"));
  $("baja-png").addEventListener("click", () => {
    const img = new Image(), url = URL.createObjectURL(enSvg());
    img.onload = () => {
      const c = document.createElement("canvas"); c.width = 2500; c.height = Math.round(2500 * img.height / img.width);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob(b => baja(b, "png"));
    };
    img.src = url;
  });
  $("imprime").addEventListener("click", () => {
    const lista = document.createElement("ol");
    lista.append(...cielo.figuras.map(f => entrada(f, "li")));
    $("imprenta").innerHTML = OC.carta(cielo);
    $("imprenta").append(lista);
    print();
  });

  pon(pedido() || INICIO, { animado: false });
})(globalThis.OC ??= {});
