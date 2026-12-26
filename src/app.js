// La página: el nombre, los botones, el tiempo y la noche contada. Las hojas (mapa, almanaque,
// libro y carta) están en hojas.js; los ajustes y los mundos guardados, en taller.js.
(function (OC) {
  "use strict";
  const $ = id => document.getElementById(id), { G } = OC.astro, INICIO = "Vadohondo";
  const campo = $("nombre"), campoMundo = $("mundo"), ficha = $("ficha"), cuaderno = $("cuaderno");
  let cielo = null;

  const vista = new OC.Vista($("cielo"), { toca, tiempo: diTiempo }), sonido = new OC.Sonido(vista);
  // Los nombres del cielo no se escriben debajo del título ni de los botones.
  let cajas = [];
  const mide = () => { cajas = [campo, $("linea-mundo"), $("resumen"), $("hacer"), document.querySelector("nav"), document.querySelector("body > footer")].map(e => e.getBoundingClientRect()).filter(c => c.width); };
  vista.tapado = (x, y) => !cuento && !vista.eterna && cajas.some(c => x > c.left - 40 && x < c.right + 40 && y > c.top - 20 && y < c.bottom + 4);
  addEventListener("resize", mide);

  /* ---- Un nombre, un cielo ---- */

  const nombreEntero = () => (cielo.propio ? cielo.nombre : `${cielo.nombre}, ${cielo.nombreMundo}`);
  /** `ajustes` son los del mundo. Si no se dicen, siguen los que haya. */
  function pon(texto, { escribe = true, animado = true, queda = false, ajustes = cielo?.ajustes } = {}) {
    const p = OC.parte(texto.slice(0, 90)), sitio = p.sitio.slice(0, 40).trim(), mundo = p.mundo.slice(0, 40).trim();
    if (!sitio) return false;
    const pide = p.propio ? sitio : `${sitio}, ${mundo}`;
    if (!cielo || nombreEntero() !== pide || OC.codigo(cielo.ajustes) !== OC.codigo(ajustes)) {
      const antes = cielo;
      cielo = OC.genera(pide, ajustes);
      const otro = cielo.clave !== antes?.clave, mismoMundo = antes?.claveMundo === cielo.claveMundo;       // de la misma semilla
      const c = OC.PALETAS[cielo.paleta], raiz = document.documentElement.style;
      for (const k of ["suelo", "tinta", "acento", "lejos"]) raiz.setProperty(`--${k}`, c[k]);
      document.querySelector("meta[name=theme-color]").content = c.alto;
      document.title = `El cielo de ${nombreEntero()}`;
      $("resumen").textContent = `${OC.resumen(cielo)} ${OC.deSoles(cielo)}`.trim();
      ficha.hidden = true;
      vista.pon(cielo, animado && otro);
      if (!mismoMundo) vista.ciclo = 0;
      if (!antes) { const m = vista.mejorVista(); vista.año = m.año; vista.hora = m.hora; vista.mira(m.az, m.alt); } else if (otro && !mismoMundo && !queda) coloca(escribe ? 0 : 1400);
      sonido.pon(cielo);
      $("noche").max = cielo.noches - 1;
      llena(); diTiempo();
    }
    if (escribe) { campo.value = cielo.nombre; ajusta(campo); }
    campoMundo.value = cielo.nombreMundo; $("linea-mundo").hidden = cielo.propio;
    if (!cielo.propio) ajusta(campoMundo);
    mide(); pagina.alCambiar();
    return true;
  }

  /** Se gira hacia lo mejor del cielo nuevo. Mientras alguien escribe, espera a que acabe. */
  let giro;
  function coloca(ms) { clearTimeout(giro); giro = setTimeout(() => { if (vista.elegida == null && !cuento && !vista.eterna) vista.ve({ ...vista.mejorVista(), fov: vista.fov }, 1800); }, ms); }

  /** La dirección lleva el sitio, el mundo, la semilla y los ajustes: con ella se vuelve siempre al mismo cielo. */
  const aqui = () => OC.enlace(nombreEntero(), cielo.ajustes), pedido = () => OC.descifra(location.hash);
  const enlaza = (modo = "replaceState") => { const p = pedido(); if (OC.enlace(p.texto, p.ajustes) !== aqui()) history[modo](null, "", `#${aqui()}`); };
  const ponPedido = opciones => { const p = pedido(); return pon(p.texto || INICIO, { ...opciones, ajustes: p.ajustes }); };

  /** Lo escrito arriba: dentro de un mundo, un nombre sin coma es otro sitio de ese mundo. */
  const escrito = () => { const s = campo.value.trim(), m = campoMundo.value.trim(); return s.includes(",") || $("linea-mundo").hidden || !m ? s : `${s}, ${m}`; };
  let espera;
  campo.addEventListener("input", () => {
    ajusta(campo); clearTimeout(espera);
    if (campo.value.includes(",")) return;             // a medio escribir, «Sitio, M» no es ningún mundo
    espera = setTimeout(() => { if (campo.value.trim()) { pon(escrito(), { escribe: false }); enlaza(); } }, 320);
  });
  campoMundo.addEventListener("input", () => ajusta(campoMundo));
  for (const c of [campo, campoMundo]) c.addEventListener("keydown", e => { if (e.key === "Enter") c.blur(); });
  campo.addEventListener("blur", () => { clearTimeout(espera); if (campo.value.trim()) { pon(escrito()); enlaza(); } else { campo.value = cielo.nombre; ajusta(campo); } });
  campoMundo.addEventListener("blur", () => { const m = campoMundo.value.replace(/,/g, " ").trim(); pon(m ? `${cielo.nombre}, ${m}` : cielo.nombre); enlaza(); });
  addEventListener("hashchange", () => { calla(); ponPedido(); });

  /** El campo mide lo que mide el nombre, también donde no existe field-sizing. */
  const regla = document.createElement("canvas").getContext("2d");
  function ajusta(c) {
    if (CSS.supports("field-sizing", "content")) { c.style.width = "auto"; return; }
    const s = getComputedStyle(c); regla.font = `${s.fontStyle} ${s.fontSize} ${s.fontFamily}`;
    c.style.width = `${Math.ceil(regla.measureText(c.value || " ").width + 14)}px`;
  }

  $("otro").addEventListener("click", () => {
    let n; do n = OC.sitio(); while (n === cielo.nombre);
    pon(n, { ajustes: {} }); enlaza("pushState");
  });

  /** Ir a otro sitio del mismo mundo: las estrellas se quedan y el polo sube o baja. */
  function viaja(lugar, mundo) { pon(lugar.i === 0 ? mundo.nombre : `${lugar.nombre}, ${mundo.nombre}`); enlaza("pushState"); }

  /** Una noche concreta. */
  function aNoche(ciclo, noche, hora = 23, mira = null) { clearTimeout(giro);
    vista.corre = false; suelta();
    vista.ve({ ciclo, año: noche / cielo.noches, hora: Math.max(19, Math.min(29, hora)), ...(mira ?? {}) }, 1800);
  }

  /* ---- Una figura, o cualquier otra luz ---- */

  function ficha_(titulo, leyenda, { aviso = "", explica = "", figura = false, astro = null } = {}) {
    ficha.querySelector("h2").textContent = titulo;
    ficha.querySelector(".leyenda").textContent = leyenda;
    ficha.querySelector(".aviso").textContent = aviso;
    ficha.querySelector(".explica").textContent = explica;
    ficha.querySelector(".pasa").hidden = $("otras").hidden = !figura;
    $("del-astro").hidden = !astro; $("en-sistema").hidden = astro?.tipo === "luna"; deCerca = astro;
    $("otras").open = false; ficha.scrollTop = 0;
    ficha.hidden = paneles.some(p => !p.hidden);
  }
  // Lo que hay en la ficha, si es algo a lo que se pueda acercar uno.
  let deCerca = null;
  function acercate(o) { suelta(); clearTimeout(giro); vista.corre = false; vista.acercate(o); marcaCompleta(); }
  /** Lleva a un momento en que se ve algo, sin cambiar de manera de mirar, y dice lo que es. */
  function señala(o, momento) { suelta(); clearTimeout(giro); vista.corre = false; if (vista.completa) vista.acercate(o, momento); else vista.apunta(o, momento); diAstro(o); }
  function marcaCompleta() { $("completa").setAttribute("aria-pressed", String(vista.completa)); }
  $("completa").addEventListener("click", () => { clearTimeout(giro); vista.ponCompleta(!vista.completa); marcaCompleta(); });
  $("acercate").addEventListener("click", () => acercate(deCerca));
  $("en-sistema").addEventListener("click", () => { const { a, tipo } = deCerca; suelta(); pagina.alSistema(tipo === "sol" ? "sol" : a.i); });

  function elige(i) {
    const f = cielo.figuras[i];
    ficha_(f.nombre.El, f.leyenda, { aviso: f.aviso ?? "", explica: f.explica, figura: true });
    vista.dibujos = true; $("dibujos").setAttribute("aria-pressed", "true");
    vista.enseña(i);
    marca(); sonido.figura(f);
  }
  function suelta() { ficha.hidden = true; vista.elegida = null; vista.sucio = true; marca(); }
  function marca() { cuaderno.querySelectorAll("li button").forEach((b, i) => b.setAttribute("aria-current", String(i === vista.elegida))); }

  function toca(i, luz, astro) {
    if (cuento || vista.eterna) return;
    if (astro) { suelta(); diAstro(astro); }
    else if (luz) { suelta(); ficha_("Una luz", `Alguien sigue despierto en ${cielo.nombre}. No sale en la carta, pero ahí está todas las noches.`); }
    else if (i == null) suelta(); else elige(i);
  }
  function diAstro({ tipo, a, de }) {
    const N = cielo.noches, noches = n => `${n} noches`;
    if (tipo === "luna") {
      const u = OC.luna(cielo, a, vista.t, vista.hora), llena = u.llena > 0.97 ? "Esta noche está llena" : u.llena < 0.03 ? "Esta noche es nueva" : `Esta noche está ${u.crece ? "creciendo" : "menguando"}`;
      let faltan = 0; for (let n = 1; n < 80 && !faltan; n++) { const k = d => OC.luna(cielo, a, vista.t + d / N, 24).llena; if (k(n) > 0.9 && k(n) >= k(n - 1) && k(n) >= k(n + 1)) faltan = n; }
      ficha_(a.nombre, `Da la vuelta entera en ${noches(Math.round(a.periodo))}. ${llena}.`, { explica: `${a.aspecto ? `Es un mundo ${OC.ASPECTOS[a.aspecto].dice}. ` : ""}${faltan ? `Llena otra vez en ${noches(faltan)}.` : ""}`, astro: { tipo, a } });
    } else if (tipo === "errante") {
      const l = d => OC.errante(a, vista.t + d / N).lon, atras = OC.astro.giro(l(1) - l(-1)) < 0, años = a.periodo;
      ficha_(a.nombre, "Es un errante: no titila, y cada noche está un poco más allá entre las estrellas.", { astro: { tipo, a }, explica: `${OC.deCerca(a)} Tarda ${años < 0.95 ? `${Math.round(años * N)} noches` : años < 1.5 ? "algo más de un año" : `${Math.round(años)} años`} en dar la vuelta.${atras ? " Estas semanas va hacia atrás: es el mundo quien lo adelanta." : ""}` });
    } else if (tipo === "sol") {
      const solo = cielo.soles.length === 1;
      ficha_(solo ? "El sol" : "Uno de los soles", `Una estrella ${OC.ESTRELLA[a.tipo].nombre.toLowerCase()}. De noche está debajo del suelo, alumbrando la otra mitad del mundo.`, { explica: solo ? "" : "Da vueltas con los demás alrededor de un punto en el que no hay nada. Pasan cerca, pero no se tocan.", astro: { tipo, a } });
    } else if (tipo === "lunita") ficha_(a.nombre, `Es una de las lunas de ${de.nombre}. A simple vista no se distingue de él.`, { explica: `Un mundo ${OC.ASPECTOS[a.aspecto].dice}.` });
    else ficha_(a.nombre, `El cometa. Vuelve cada ${Math.round(a.periodo)} años y se queda unas semanas.`, { explica: `La cola no señala de dónde viene, sino dónde ${cielo.soles.length > 1 ? "están los soles" : "está el sol"}: siempre apunta al lado contrario.` });
  }

  // Lo que otras gentes ven en las mismas estrellas. Hay que hacer sus cielos, así que solo si se pide.
  $("otras").addEventListener("toggle", () => {
    if (!$("otras").open || vista.elegida == null) return;
    const { mundo } = pagina, f = cielo.figuras[vista.elegida], lista = $("otras").querySelector("ul");
    lista.replaceChildren(...mundo.otrasMiradas(cielo, f).map(({ gente, figuras }) => {
      const li = document.createElement("li"), mejor = figuras.filter(x => x.comunes > 1)[0];
      if (!mejor) { li.textContent = `Los ${gente.nombre}: nada, estrellas sueltas.`; return li; }
      const b = document.createElement("button"), capital = mundo.lugares[gente.capital];
      b.type = "button"; b.textContent = `Los ${gente.nombre}: ${mejor.f.nombre.el}`; b.title = `Ir a ${capital.nombre}`;
      b.addEventListener("click", () => { viaja(capital, mundo); elige(mejor.f.i); });
      li.append(b, ` ${mejor.comunes} de ${f.estrellas.length} estrellas`);
      return li;
    }));
    lista.scrollIntoView({ block: "nearest" });
  });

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
  // Los paneles de la derecha: leyendas, ajustes y mundos guardados. Solo cabe uno.
  const paneles = ["cuaderno", "ajustes", "guardados"].map($), botonDe = p => $(`abre-${p.id}`);
  function abre(si, panel = cuaderno) {
    for (const p of si ? paneles : [panel]) { p.hidden = !si || p !== panel; botonDe(p).setAttribute("aria-expanded", String(!p.hidden)); }
    if (si) { ficha.hidden = true; panel.querySelector(".cierra").focus({ preventScroll: true }); panel.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "center" }); pagina.alCambiar(); }
    else if (vista.elegida != null) ficha.hidden = paneles.some(p => !p.hidden);
  }
  const cierraPaneles = () => { const p = paneles.find(p => !p.hidden); if (p) { abre(false, p); botonDe(p).focus(); } return !!p; };
  for (const p of paneles) { botonDe(p).addEventListener("click", () => abre(p.hidden, p)); p.querySelector(".cierra").addEventListener("click", cierraPaneles); }

  $("dibujos").addEventListener("click", e => {
    vista.dibujos = !vista.dibujos; e.currentTarget.setAttribute("aria-pressed", String(vista.dibujos));
    if (!vista.dibujos) suelta();
    vista.sucio = true;
  });
  addEventListener("keydown", e => {
    if (document.querySelector("dialog[open]")) return;
    if (cuento) {
      if (e.key === "Escape") calla(); else if (e.key === "ArrowRight") sigue(); else if (e.key === " " && e.target.tagName !== "BUTTON") pausa(); else return;
      e.preventDefault(); return;
    }
    if (e.key === "Escape" && !cierraPaneles() && !ficha.hidden) suelta();
  }, true);

  /* ---- El tiempo ---- */

  function diTiempo() {
    const noche = Math.round(vista.año * cielo.noches) % cielo.noches;
    $("dice-hora").textContent = OC.hora(vista.hora);
    $("dice-noche").textContent = `${OC.fecha(cielo, noche)}, año ${cielo.añoCero + vista.ciclo}`;
    if (document.activeElement !== $("hora") || vista.viaje || vista.corre) $("hora").value = vista.hora;
    if (document.activeElement !== $("noche") || vista.viaje) $("noche").value = noche;
    $("hora").setAttribute("aria-valuetext", $("dice-hora").textContent);
    $("noche").setAttribute("aria-valuetext", `${$("dice-noche").textContent}, ${OC.estacion(vista.año + cielo.desde).nombre}`);
    $("corre").setAttribute("aria-pressed", String(!!vista.corre));
    if (cuento) $("cuento").querySelector(".hora").textContent = OC.hora(vista.hora);
  }
  $("hora").addEventListener("input", e => { vista.viaje = null; vista.corre = false; vista.hora = +e.target.value; vista.sucio = true; diTiempo(); });
  $("noche").addEventListener("input", e => { vista.viaje = null; vista.año = +e.target.value / cielo.noches; vista.sucio = true; diTiempo(); });
  $("corre").addEventListener("click", () => {
    vista.corre = !vista.corre; vista.viaje = null;
    if (vista.corre && vista.hora > 28.8) vista.hora = 19;
    vista.sucio = true; diTiempo();
  });

  $("sonido").hidden = !sonido.puede;
  $("sonido").addEventListener("click", e => { if (sonido.vivo) sonido.apaga(); else sonido.enciende(); e.currentTarget.setAttribute("aria-pressed", String(sonido.vivo)); });

  /* ---- La noche contada ---- */

  let cuento = null;
  function empieza() {
    const noche = Math.round(vista.año * cielo.noches) % cielo.noches;
    pagina.despeja(); vista.corre = false;
    cuento = { pasos: OC.noche(cielo, vista.ciclo, noche), i: -1, año: noche / cielo.noches, antes: { fov: vista.fov, dibujos: vista.dibujos, completa: vista.completa }, quieto: false };
    vista.dibujos = true; vista.completa = false;
    document.body.classList.add("contando"); $("cuento").hidden = false; $("calla").textContent = "Pausa";
    sigue(); $("sigue").focus({ preventScroll: true });
  }
  function sigue() {
    if (!cuento) return;
    clearTimeout(cuento.reloj); clearTimeout(cuento.entra);
    const p = cuento.pasos[++cuento.i]; if (!p) return calla();
    const primero = cuento.i === 0, ms = primero ? 1600 : 3600, texto = $("cuento").querySelector(".texto");
    // La frase queda abajo, así que se mira un poco por debajo de lo que se cuenta.
    vista.ve({ hora: p.hora, az: p.az, alt: Math.max(15 * G, p.alt - 7 * G), fov: Math.min(cuento.antes.fov, 78 * G), ...(primero ? { año: cuento.año } : {}) }, ms);
    vista.elegida = null; texto.classList.remove("se-ve");
    cuento.entra = setTimeout(() => {
      cuento.entra = null;
      texto.textContent = p.texto; texto.classList.add("se-ve");
      vista.elegida = p.figura ?? null; vista.sucio = true;
      if (p.figura != null) sonido.figura(cielo.figuras[p.figura]);
      cuento.lee = p.lee; cuento.desde = performance.now(); if (!cuento.quieto) cuento.reloj = setTimeout(sigue, p.lee);
    }, primero ? 500 : 1700);
    $("sigue").hidden = cuento.i === cuento.pasos.length - 1;
  }
  function pausa() {
    cuento.quieto = !cuento.quieto; $("calla").textContent = cuento.quieto ? "Seguir" : "Pausa";
    clearTimeout(cuento.reloj); if (!cuento.quieto && !cuento.entra) cuento.reloj = setTimeout(sigue, 900);
  }
  function calla() {
    if (!cuento) return;
    clearTimeout(cuento.reloj); clearTimeout(cuento.entra);
    const { antes } = cuento; cuento = null;
    vista.elegida = null; vista.dibujos = antes.dibujos; vista.completa = antes.completa; vista.ve({ fov: antes.fov, hora: Math.min(vista.hora, 28.2) }, 1200);
    document.body.classList.remove("contando"); $("cuento").hidden = true; $("cuento").querySelector(".texto").classList.remove("se-ve");
    diTiempo(); $("cuenta").focus({ preventScroll: true });
  }
  $("cuenta").addEventListener("click", empieza);
  $("calla").addEventListener("click", pausa);
  $("sigue").addEventListener("click", sigue);
  $("acaba").addEventListener("click", calla);

  const pagina = OC.pagina = { vista, sonido, get cielo() { return cielo; }, get mundo() { return OC.mundo(cielo.nombreMundo, cielo.ajustes); }, pon, aqui, viaja, aNoche, elige, acercate, señala, entrada, nodo, enlaza, alCambiar() {}, alSistema() {}, despeja() { clearTimeout(giro); for (const p of paneles) abre(false, p); suelta(); } };
  if (!ponPedido({ animado: false })) pon(INICIO, { animado: false });
})(globalThis.OC ??= {});
