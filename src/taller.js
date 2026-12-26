// El taller: ajustar un mundo a lo que ya se sabe de él, y guardarlo para volver.
//
// Cada campo vacío enseña en gris lo que ha salido de la semilla. Lo que se escribe se aplica al
// momento, sin botón: el cielo cambia al lado.
(function (OC) {
  "use strict";
  const $ = id => document.getElementById(id), { pagina } = OC, { nodo } = pagina, L = OC.LIMITES;
  const ajustes = $("ajustes"), guardados = $("guardados"), hoja = ajustes.querySelector("form");
  const noches = n => (n === 1 ? "1 noche" : `${n} noches`), corto = x => String(Math.round(x * 10) / 10).replace(".", ",");
  const LUGARES = { mar: "Junto al mar", montaña: "En la montaña", llano: "En el llano", bosque: "En el bosque", desierto: "En el desierto", hielo: "En el hielo" };

  /* ---- Los campos ---- */

  const mayuscula = t => t[0].toUpperCase() + t.slice(1), hasta = (n, cero) => Array.from({ length: n + 1 }, (_, i) => [i, i ? String(i) : cero]);
  // [clave, cómo se llama, clase, y lo que haga falta]. `sale` dice lo que hay ahora, para enseñarlo en gris.
  const CAMPOS = [
    ["El mundo", [
      ["mundo", "Nombre del mundo", "texto", { sale: ({ m }) => m.nombre, largo: 40 }],
      ["semilla", "Semilla", "texto", { sale: ({ m }) => m.clave, largo: 40, nota: "Con la misma semilla y los mismos ajustes sale siempre el mismo mundo. Puedes cambiarle el nombre sin que cambie nada más." }]
    ]],
    ["El cielo", [
      ["lunas", "Lunas", "elige", { de: hasta(L.lunas[1], "Ninguna"), sale: ({ c }) => c.lunas.length || "ninguna" }],
      ["planetas", "Planetas", "elige", { de: hasta(L.planetas[1], "Ninguno"), sale: ({ c }) => c.errantes.length || "ninguno" }],
      ["planeta", "Cómo se llaman", "lista", { valor: a => (a.planeta?.some(p => p?.nombre) ? a.planeta.map(p => p?.nombre ?? "").join(", ").replace(/[, ]+$/, "") : null), sale: ({ c }) => c.errantes.map(e => e.nombre), nota: "Separados por comas, del más cercano al sol al más lejano. En «Sistema» se cambia todo lo demás, uno a uno." }],
      ["cometa", "Años que tarda el cometa", "numero", { sale: ({ c }) => (c.cometa ? Math.round(c.cometa.periodo) : "sin cometa"), nota: "Con un 0 no hay cometa." }],
      ["cola", "Cómo se llama el cometa", "texto", { sale: ({ c }) => c.cometa?.nombre ?? "sin cometa", largo: 24 }],
      ["lluvias", "Lluvias de estrellas al año", "elige", { de: hasta(L.lluvias[1], "Ninguna"), sale: ({ c }) => c.lluvias.length || "ninguna" }],
      ["figuras", "Constelaciones", "numero", { sale: ({ c }) => c.figuras.length, nota: `De ${L.figuras.join(" a ")}.` }],
      ["polar", "Estrella que señala el norte", "elige", { de: [[1, "Sí"], [0, "No"]], sale: ({ c }) => (c.estrellas.some(e => e.polar) ? "sí" : "no") }]
    ]],
    ["El calendario", [
      ["era", "Año en que estamos", "numero", { sale: ({ c }) => c.añoCero }],
      ["empieza", "El año empieza en", "elige", { de: OC.EMPIEZA.slice(1).map(e => [e, mayuscula(e)]), sale: () => "primavera", vacio: "Primavera" }],
      ["noches", "Noches que tiene el año", "numero", { sale: ({ c }) => c.noches, nota: `De ${L.noches.join(" a ")}. Si pones tus meses, son las que sumen.` }],
      ["meses", "Tus meses", "calendario", { sale: ({ c }) => OC.meses(c).slice(0, 4).map(x => `${x.nombre} ${x.hasta - x.desde}`), nota: "Uno por línea, con los días que tiene: «Enero 31». Las fiestas sueltas, como un mes de 1 día." }],
      ["semana", "Días de la semana", "lista", { sale: ({ c }) => OC.semana(c).dias, nota: "Separados por comas." }]
    ]],
    ["La tierra", [
      ["casa", "Pueblo principal", "texto", { sale: ({ m }) => m.lugares[0].nombre, largo: 40 }],
      ["clima", "Dónde está", "elige", { de: Object.entries(LUGARES), sale: ({ c }) => LUGARES[c.pueblo] }],
      ["latitud", "Latitud norte, en grados", "numero", { sale: ({ c }) => Math.round(c.latitud / OC.astro.G), nota: `De ${L.latitud[0]}, casi en el trópico, a ${L.latitud[1]}, casi en el polo.` }],
      ["tierra", "Tierra firme, de cada cien partes", "numero", { sale: ({ m }) => Math.round(m.tierra.parte * 100), nota: `De ${L.tierra[0]}, casi todo islas, a ${L.tierra[1]}.` }],
      ["pueblos", "Pueblos en el mapa", "numero", { sale: ({ m }) => m.lugares.length, nota: `De ${L.pueblos.join(" a ")}. Si no caben tantos, salen menos.` }],
      ["nombres", "Pueblos que ya tienes", "lineas", { sale: ({ m }) => m.lugares.slice(1, 5).map(l => l.nombre), nota: "Un nombre por línea. Cada uno se le pone a un pueblo del mapa que le vaya. Para elegir a cuál, tócalo en el mapa y cámbiale el nombre." }],
      ["gentes", "Gentes o razas", "lineas", { sale: ({ m }) => m.gentes.map(g => g.nombre), huecos: true, nota: "Uno por línea y en plural: «elfos». Cada gente tiene sus propias constelaciones; la primera es la del pueblo principal." }]
    ]]
  ];

  const campos = {};
  const datos = () => ({ m: pagina.mundo, c: pagina.mundo.casa, a: pagina.cielo.ajustes });

  /** Se escribe el valor y, si está vacío, en gris lo que ha salido. No se toca el campo donde se está escribiendo. */
  function enseña(campo, valor, sale) {
    const { e, clase } = campo;
    if (clase === "elige") { e.options[0].textContent = campo.vacio ?? (valor === "" ? `${mayuscula(String(sale))}, sin fijar` : "Sin fijar"); e.value = String(valor); }
    else { e.placeholder = Array.isArray(sale) ? sale.join(clase === "lista" ? ", " : "\n") : String(sale); if (document.activeElement !== e && !campo.mal) e.value = valor; }
    e.classList.toggle("puesto", valor !== "");
  }
  function haz(clase, id, { de = [], largo, vacio } = {}) {
    if (clase === "elige") { const s = document.createElement("select"); s.id = id; s.append(new Option(vacio ?? "Sin fijar", ""), ...de.map(([v, t]) => new Option(t, v))); return s; }
    const e = document.createElement(["lista", "lineas", "calendario"].includes(clase) ? "textarea" : "input"); e.id = id; e.spellcheck = false; e.autocomplete = "off";
    if (e.tagName === "TEXTAREA") e.rows = clase === "lista" ? 2 : 4; else { e.type = "text"; if (largo) e.maxLength = largo; }
    if (clase === "numero") { e.inputMode = "numeric"; e.addEventListener("keydown", x => { const d = { ArrowUp: 1, ArrowDown: -1 }[x.key], n = parseFloat((e.value || e.placeholder).replace(",", ".")); if (d && Number.isFinite(n)) { x.preventDefault(); e.value = String(n + d).replace(".", ","); e.dispatchEvent(new Event("input")); } }); }
    return e;
  }
  /** Avisa cuando se ha dejado de escribir, o ya, si se sale del campo. */
  function escucha(e, f) {
    let espera; const ya = () => { clearTimeout(espera); espera = null; f(); };
    if (e.tagName === "SELECT") { e.addEventListener("change", ya); return; }
    e.addEventListener("input", () => { clearTimeout(espera); espera = setTimeout(ya, e.type === "color" ? 120 : 500); });
    e.addEventListener("blur", () => { if (espera) ya(); refresca(); });
    if (e.tagName === "INPUT") e.addEventListener("keydown", x => { if (x.key === "Enter") { x.preventDefault(); e.blur(); } });
  }

  for (const [titulo, suyos] of CAMPOS) {
    hoja.append(nodo("h3", "", titulo));
    for (const [k, nombre, clase, mas] of suyos) {
      const id = `a-${k}`, e = haz(clase, id, mas), caja = nodo("div", `campo ${clase}`, ""), rotulo = nodo("label", "", nombre);
      rotulo.htmlFor = id; caja.append(rotulo, e); hoja.append(caja);
      campos[k] = { k, e, clase, ...mas };
      if (mas.nota) { const n = nodo("p", "nota", mas.nota); n.id = `${id}-nota`; e.setAttribute("aria-describedby", n.id); hoja.append(n); campos[k].dice = n; }
      escucha(e, () => lee(campos[k]));
      if (k === "semilla") { const b = nodo("div", "botones", ""); b.append(boton("Otra semilla", otraSemilla), Object.assign(boton("La anterior", semillaAnterior), { id: "atras", hidden: true })); hoja.append(b); }
      if (k === "lunas") hoja.append(Object.assign(nodo("div", "", ""), { id: "mis-lunas" }));
      if (k === "planeta") { const b = nodo("div", "botones", ""); b.append(boton("Diseñar el sistema solar", () => pagina.alSistema())); hoja.append(b); }
    }
  }
  const pie = nodo("div", "botones pie", ""); hoja.append(pie);
  pie.append(boton("Guardar en Mis mundos", () => $("abre-guardados").click(), "fuerte"), Object.assign(boton("Quitar los ajustes", () => { const { semilla } = pagina.cielo.ajustes; for (const c of Object.values(campos)) c.mal = false; pon({ semilla }, "pushState"); }), { id: "quita-ajustes" }));
  hoja.addEventListener("submit", e => e.preventDefault());

  function boton(texto, f, clase = "") { const b = nodo("button", clase, texto); b.type = "button"; b.addEventListener("click", f); return b; }

  /* ---- De los campos al mundo ---- */

  /** Pone unos ajustes, enteros. Si se puede, se sigue en el mismo sitio; si no, en el pueblo principal. */
  function pon(todos, modo, nombre = pagina.mundo.nombre) {
    const { cielo, mundo } = pagina, a = OC.ajusta(todos), igual = a.semilla === cielo.ajustes.semilla;
    if (a.semilla && OC.normaliza(a.semilla) === OC.normaliza(nombre)) delete a.semilla;
    const i = mundo.lugar(cielo.nombre).i; let texto = nombre;
    if (i > 0 && igual) { const l = OC.mundo(nombre, a).lugares[i]; if (l && l.x === mundo.lugares[i].x && l.y === mundo.lugares[i].y) texto = `${l.nombre}, ${nombre}`; }
    else if (i < 0 && igual) texto = `${cielo.nombre}, ${nombre}`;
    pagina.pon(texto, { ajustes: a, escribe: true }); pagina.enlaza(modo);
    refresca();
  }
  const cambia = (parte, modo) => pon({ ...pagina.cielo.ajustes, ...parte }, modo);

  const PARTE = { lista: t => t.split(/[,\n]/).map(x => x.trim()), lineas: t => t.split("\n").map(x => x.trim()), calendario: t => t.split("\n").map(x => /^\s*(.*?)[\s:;,.–-]*(\d+)?\s*$/.exec(x)).filter(m => m[1]).map(m => ({ nombre: m[1], dias: +(m[2] ?? 30) })) };
  function lee(campo) {
    const { k, e, clase } = campo, { m, a } = datos(), v = e.value.trim();
    if (k === "mundo") {
      // Cambiarle el nombre a un mundo no lo mueve: se queda con la semilla que tenía.
      const n = v.replace(/[,\s]+/g, " ").trim(); if (n && n !== m.nombre) pon({ ...a, semilla: a.semilla ?? m.nombre }, "replaceState", n);
      return;
    }
    if (k === "semilla") previas.push(a.semilla ?? "");
    let x = PARTE[clase]?.(v) ?? v;
    if (k === "nombres") { const fijos = new Map(m.puestos.map(n => [OC.normaliza(n.replace(/@\d+$/, "")), n])); x = x.map(n => fijos.get(OC.normaliza(n)) ?? n.replace(/@/g, " ")); }
    // Cambiar los nombres no toca lo demás que se haya dicho de cada planeta.
    if (k === "planeta") x = Array.from({ length: Math.max(x.length, a.planeta?.length ?? 0) }, (_, i) => ({ ...a.planeta?.[i], nombre: x[i] ?? "" }));
    if (k === "meses") {
      const suma = x.reduce((s, y) => s + y.dias, 0); campo.mal = suma > 0 && (suma < L.noches[0] || suma > L.noches[1]);
      campo.dice.textContent = campo.mal ? `Suman ${noches(suma)}, y tienen que ser de ${L.noches.join(" a ")}. Mientras tanto se usan los meses de la semilla.` : suma ? `Suman ${noches(suma)}.` : campo.nota;
      campo.dice.classList.toggle("ojo", campo.mal);
    }
    cambia({ [k]: x });
  }

  const previas = [];
  function otraSemilla() { const { a, m } = datos(); previas.push(a.semilla ?? ""); cambia({ semilla: OC.semillaNueva(a.clima ? "" : m.nombre) }, "pushState"); }
  function semillaAnterior() { if (previas.length) cambia({ semilla: previas.pop() }, "pushState"); }

  /* ---- Una por una, las lunas ---- */

  const LUNA = [["nombre", "Nombre", "texto", { largo: 24 }], ["periodo", "Noches que tarda en dar la vuelta", "numero", {}], ["llena", "Primera noche del año en que está llena", "numero", {}], ["tamaño", "Tamaño", "elige", { de: Object.keys(OC.TAMAÑOS).map(t => [t, mayuscula(t)]) }], ["aspecto", "Aspecto", "elige", { de: OC.DE_LUNA.map(k => [k, OC.ASPECTOS[k].nombre]) }], ["tono", "Color", "color", {}]];
  /** Cambia algo de una luna. Se quedan fijas las que hay, para que no se corran los números. */
  function cambiaLuna(i, k, v) {
    const { c, a } = datos(), l = c.lunas.map((_, j) => ({ ...a.luna?.[j] }));
    if (k === "tono" && v === c.lunas[i].tono) return;
    l[i][k] = v; cambia({ lunas: c.lunas.length, luna: [...l, ...(a.luna ?? []).slice(l.length)] });
  }
  /** El tamaño que más se le parece, para enseñarlo. */
  const aOjo = l => Object.entries(OC.TAMAÑOS).reduce((x, y) => (Math.abs(y[1] - l.radio / OC.astro.G) < Math.abs(x[1] - l.radio / OC.astro.G) ? y : x))[0];
  /** Lo que se enseña de una luna: lo que se ha puesto y lo que ha salido. */
  function deLuna({ c, a }, i) {
    const l = c.lunas[i], puesta = a.luna?.[i] ?? {}, llena = (((0.5 - l.fase) % 1 + 1) % 1) * l.periodo + 1, sale = { nombre: l.nombre, periodo: corto(l.periodo), llena: Math.max(1, Math.round(llena)), tamaño: aOjo(l), aspecto: "rocoso" };
    return { tono: l.tono, sale, puesto: Object.fromEntries(Object.keys(sale).map(k => [k, puesta[k] == null ? "" : typeof puesta[k] === "number" ? String(puesta[k]).replace(".", ",") : puesta[k]])) };
  }
  let lunas = [];
  function ponLunas({ c, a }) {
    if (lunas.length !== c.lunas.length) {
      lunas = c.lunas.map((_, i) => {
        const caja = document.createElement("fieldset"), suyos = {}; caja.append(nodo("legend", "", ""));
        for (const [k, nombre, clase, mas] of LUNA) {
          const id = `luna-${i}-${k}`, fila = nodo("div", `campo ${clase}`, ""), rotulo = nodo("label", "", nombre), e = clase === "color" ? Object.assign(document.createElement("input"), { type: "color", id }) : haz(clase, id, mas);
          rotulo.htmlFor = id; fila.append(rotulo, e); caja.append(fila); suyos[k] = { e, clase };
          escucha(e, () => cambiaLuna(i, k, e.value.trim()));
        }
        return { caja, suyos, titulo: caja.firstChild };
      });
      $("mis-lunas").replaceChildren(...lunas.map(l => l.caja));
    }
    lunas.forEach(({ suyos, titulo }, i) => {
      const { sale, puesto, tono } = deLuna({ c, a }, i); titulo.textContent = sale.nombre;
      for (const k of Object.keys(sale)) enseña(suyos[k], puesto[k], sale[k]);
      suyos.tono.e.value = tono;
    });
  }

  function refresca() {
    if (ajustes.hidden) return;
    const d = datos(), { a, m } = d;
    for (const [k, campo] of Object.entries(campos)) {
      const v = k === "mundo" ? m.nombre : campo.valor ? campo.valor(a) : a[k];
      enseña(campo, v == null ? "" : k === "nombres" ? v.map(n => n.replace(/@\d+$/, "")).join("\n") : k === "gentes" ? v.join("\n") : k === "meses" ? v.map(x => `${x.nombre} ${x.dias}`).join("\n") : Array.isArray(v) ? v.join(", ") : v, campo.sale(d));
    }
    campos.mundo.e.classList.remove("puesto");
    if (!campos.meses.mal) { campos.meses.dice.textContent = a.meses ? `Suman ${noches(d.c.noches)}.` : campos.meses.nota; campos.meses.dice.classList.remove("ojo"); }
    campos.noches.e.disabled = !!a.meses;
    const sobran = (a.nombres?.length ?? 0) - m.lugares.filter(l => l.puesto).length;
    campos.nombres.dice.textContent = sobran > 0 ? `En el mapa caben ${m.lugares.length - 1} y ${sobran === 1 ? "sobra uno, o está repetido" : `sobran ${sobran}, o están repetidos`}. Se puede subir el número de pueblos.` : campos.nombres.nota;
    ponLunas(d);
    $("atras").hidden = !previas.length; $("quita-ajustes").hidden = !Object.keys(a).some(k => k !== "semilla");
  }

  /* ---- Mis mundos ---- */

  const CAJON = "otros-cielos:mundos", estado = guardados.querySelector(".estado");
  /** Uno guardado: la dirección, que lo lleva todo, y el momento en que se dejó. */
  function limpia(x) {
    if (!x || typeof x.enlace !== "string") return null;
    const { texto, ajustes: a } = OC.descifra(x.enlace.slice(0, 20000)), p = OC.parte(texto), num = (v, d) => (Number.isFinite(v) ? v : d);
    if (!p.sitio) return null;
    return { enlace: OC.enlace(texto, a), ciclo: Math.round(num(x.ciclo, 0)), noche: Math.max(0, Math.round(num(x.noche, 0))), hora: Math.max(19, Math.min(29, num(x.hora, 23))), dice: String(x.dice ?? "").slice(0, 120) };
  }
  const trae = () => { try { const l = JSON.parse(localStorage.getItem(CAJON) ?? "[]"); return Array.isArray(l) ? l.map(limpia).filter(Boolean) : []; } catch { return []; } };
  let antes = null;
  function lleva(lista, dice) {
    const era = trae();
    try { localStorage.setItem(CAJON, JSON.stringify(lista)); } catch { di("Este navegador no deja guardar aquí. Copia el enlace: con él se vuelve a este mundo.", true); return false; }
    antes = era; di(dice, true); lista_(); return true;
  }
  function di(texto, deshacer) {
    estado.replaceChildren(texto);
    if (deshacer && antes) estado.append(" ", boton("Deshacer", () => { const l = antes; antes = null; try { localStorage.setItem(CAJON, JSON.stringify(l)); } catch { /* no había dónde */ } di("Deshecho."); lista_(); }));
  }

  /** Lo que lleva fijado, en pocas palabras: así se distinguen dos versiones del mismo mundo. */
  function resume(a) {
    const n = (x, uno, varios, cero) => (x === 0 ? cero : x === 1 ? uno : `${OC.enLetra(x)} ${varios}`), suyos = l => OC.lista(l.filter(Boolean));
    const lunas = suyos((a.luna ?? []).map(l => l?.nombre)), DICE = {
      clima: v => LUGARES[v].toLowerCase(), latitud: v => `latitud ${v}`, tierra: v => `${v} % de tierra`, pueblos: v => `${v} pueblos`, nombres: v => n(v.length, "un pueblo tuyo", "pueblos tuyos"), gentes: suyos,
      lunas: v => n(v, "una luna", "lunas", "sin luna") + (v && lunas ? ` (${lunas})` : ""), planetas: v => n(v, "un planeta", "planetas", "sin planetas"), planeta: v => suyos(v.map(p => p?.nombre)) || "planetas a tu gusto",
      aqui: v => `es el planeta número ${v}`, talla: v => `mundo de tamaño ${v}`, cinturon: v => (v === "anillo" ? "con un anillo de asteroides" : "con asteroides cerca"),
      cometa: v => (v ? `cometa cada ${v} años` : "sin cometa"), cola: v => `cometa ${v}`, lluvias: v => n(v, "una lluvia de estrellas", "lluvias de estrellas", "sin lluvias de estrellas"), figuras: v => `${v} constelaciones`,
      polar: v => (v ? "con estrella del norte" : "sin estrella del norte"), noches: v => `años de ${v} noches`, era: v => `desde el año ${v}`, empieza: v => `el año empieza en ${v}`, meses: v => n(v.length, "un mes tuyo", "meses tuyos"), semana: v => `semanas de ${v.length} días`
    };
    const soles = a.soles || a.sol ? OC.deSoles({ ajustes: a, soles: Array.from({ length: a.soles ?? 1 }, (_, i) => ({ tipo: "amarilla", tamaño: "mediana", ...a.sol?.[i] })) }).replace(/^./, x => x.toLowerCase()).replace(/: (.*)\.$/, " ($1)").replace(/\.$/, "") : "";
    return [soles, ...Object.keys(DICE).filter(k => a[k] != null).map(k => DICE[k](a[k]))].filter(Boolean).join(", ");
  }
  /** Qué mundo es: su nombre y su semilla. Los ajustes pueden ir cambiando y sigue siendo el mismo. */
  const que = enlace => { const { texto, ajustes: a } = OC.descifra(enlace), p = OC.parte(texto); return { ...p, a, mismo: `${OC.normaliza(p.mundo)}|${OC.normaliza(a.semilla ?? p.mundo)}`, codigo: OC.codigo(a) }; };
  function ahora() {
    const { cielo, vista } = pagina, noche = Math.round(vista.año * cielo.noches) % cielo.noches;
    return { enlace: pagina.aqui(), ciclo: vista.ciclo, noche, hora: Math.round(vista.hora * 100) / 100, dice: `${OC.fecha(cielo, noche)}, año ${cielo.añoCero + vista.ciclo}` };
  }
  function guarda(aparte) {
    const este = ahora(), q = que(este.enlace), l = trae(), igual = l.findIndex(x => { const o = que(x.enlace); return o.mismo === q.mismo && o.codigo === q.codigo; });
    const i = igual >= 0 ? igual : aparte ? -1 : l.findIndex(x => que(x.enlace).mismo === q.mismo);
    if (i >= 0) l[i] = este; else l.unshift(este);
    lleva(l, i < 0 ? `${q.mundo} está guardado.` : `${q.mundo} está al día.`);
  }
  $("guarda").addEventListener("click", () => guarda(false));
  $("guarda-otro").addEventListener("click", () => guarda(true));

  function abreMundo(x) {
    const { texto, ajustes: a } = OC.descifra(x.enlace);
    pagina.pon(texto, { ajustes: a, queda: true }); pagina.enlaza("pushState");
    const { cielo } = pagina; pagina.aNoche(x.ciclo, Math.min(x.noche, cielo.noches - 1), x.hora);
    di(`Has vuelto a ${OC.parte(texto).mundo}.`);
  }
  function lista_() {
    if (guardados.hidden) return;
    const l = trae(), q = que(pagina.aqui()), el = l.find(x => que(x.enlace).mismo === q.mismo), clavado = l.some(x => { const o = que(x.enlace); return o.mismo === q.mismo && o.codigo === q.codigo; });
    $("guarda").textContent = clavado ? `Guardar por dónde vas en ${q.mundo}` : el ? `Guardar los cambios de ${q.mundo}` : `Guardar ${q.mundo}`;
    $("guarda-otro").hidden = !el || clavado; $("baja-mundos").hidden = !l.length;
    guardados.querySelector("ol").replaceChildren(...l.map((x, i) => {
      const li = document.createElement("li"), o = que(x.enlace), b = boton("", () => abreMundo(x)), fijo = resume(o.a);
      b.append(nodo("b", "", o.mundo), nodo("span", "", `${o.propio ? "" : `Desde ${o.sitio}. `}${x.dice ? `${mayuscula(x.dice)}.` : ""}`), nodo("span", "nota", `Semilla ${o.a.semilla ?? OC.normaliza(o.mundo)}${fijo ? `: ${fijo}` : ""}.`));
      if (o.mismo === q.mismo && o.codigo === q.codigo) b.setAttribute("aria-current", "true");
      const fuera = boton("Quitar", () => { const m = trae(); m.splice(i, 1); lleva(m, `${o.mundo} ya no está en la lista.`); }); fuera.setAttribute("aria-label", `Quitar ${o.mundo} de la lista`);
      li.append(b, fuera); return li;
    }));
    if (!l.length) guardados.querySelector("ol").append(nodo("li", "nada", "Todavía no hay ninguno."));
  }

  $("copia").addEventListener("click", async () => {
    // Abierta desde el disco, la dirección solo le vale a quien tiene el archivo: se da la pública.
    const url = `${location.protocol === "file:" ? "https://liraol.github.io/otros-cielos/" : location.href.split("#")[0]}#${pagina.aqui()}`;
    try { await navigator.clipboard.writeText(url); di("Enlace copiado. Quien lo abra verá este mismo mundo."); }
    catch { const t = Object.assign(document.createElement("textarea"), { value: url, readOnly: true }); estado.replaceChildren("Cópialo de aquí:", t); t.select(); }
  });

  $("baja-mundos").addEventListener("click", () => {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ "otros-cielos": 1, mundos: trae() }, null, 2)], { type: "application/json" })); a.download = "mis-mundos.json";
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
  $("sube-mundos").addEventListener("click", () => $("archivo").click());
  $("archivo").addEventListener("change", async e => {
    const [f] = e.target.files; e.target.value = ""; if (!f) return;
    let nuevos = null; try { const d = JSON.parse(await f.text()), l = Array.isArray(d) ? d : d?.mundos; if (Array.isArray(l)) nuevos = l.map(limpia).filter(Boolean); } catch { /* se dice abajo */ }
    if (!nuevos?.length) return di("En ese archivo no hay ningún mundo. Tiene que ser uno de los que se descargan aquí.");
    // Los que ya estaban se quedan como están.
    const l = trae(), clave = x => { const o = que(x.enlace); return o.mismo + o.codigo; }, ya = new Set(l.map(clave)), entran = nuevos.filter(x => !ya.has(clave(x)) && ya.add(clave(x)));
    if (entran.length) lleva([...l, ...entran], entran.length === 1 ? `Ha entrado ${que(entran[0].enlace).mundo}.` : `Han entrado ${OC.enLetra(entran.length)} mundos.`); else di("Todos los de ese archivo ya estaban.");
  });

  // Lo que hace falta para poner campos como estos en otra parte.
  OC.taller = { LUNA, haz, escucha, enseña, boton, datos, pon, cambia, cambiaLuna, deLuna, aOjo, mayuscula };

  /* ---- Cuando cambia el mundo ---- */

  pagina.alCambiar = () => {
    const n = Object.keys(pagina.cielo.ajustes).length, b = $("abre-ajustes");
    b.classList.toggle("puesto", n > 0); b.title = n ? "Este mundo lleva ajustes" : "";
    refresca(); lista_();
  };
  pagina.alCambiar();
})(globalThis.OC ??= {});
