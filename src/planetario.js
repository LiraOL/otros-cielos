// La hoja del sistema solar: los soles y los planetas en fila, del más cercano al más lejano, y
// debajo lo que se puede cambiar de cada uno.
//
// Un planeta es su sitio en la fila. Al quitar uno de en medio o cambiarlo de órbita, a los que se
// corren se les apunta todo lo que eran, para que sigan siendo los mismos.
(function (OC) {
  "use strict";
  const $ = id => document.getElementById(id), { pagina } = OC, { nodo } = pagina, { TAU } = OC.astro, L = OC.LIMITES;
  const { LUNA, haz, escucha, enseña, datos, pon, cambia, cambiaLuna, deLuna, aOjo, mayuscula } = OC.taller;
  const hoja = $("hoja-sistema"), fila = $("fila"), suelo = fila.firstElementChild, lienzo = suelo.querySelector("canvas"), retrato = $("retrato"), ficha = $("cuerpo"), hoy = ficha.querySelector("form");
  let elegido = "aqui";                             // "sol", "aqui" o el número del planeta

  const CARDINAL = ["primer", "segundo", "tercer", "cuarto", "quinto", "sexto", "séptimo", "octavo", "noveno"];
  const nombres = o => Object.entries(o).map(([k, v]) => [k, v.nombre ?? v]), TAMAÑOS = Object.keys(OC.TAMAÑOS).map(t => [t, mayuscula(t)]);
  const DE_SOL = [["chica", "Pequeña"], ["mediana", "Mediana"], ["grande", "Grande"], ["enorme", "Enorme"]];
  const TALLAS = Array.from({ length: 10 }, (_, i) => [i + 1, i ? (i === 9 ? "10, el mayor" : String(i + 1)) : "1, el menor"]), cuantos = (n, cero) => Array.from({ length: n + 1 }, (_, i) => [i, i ? String(i) : cero]);

  /* ---- Los astros, en orden ---- */

  /** El nuestro, con lo que se sabe de él, para dibujarlo como a los demás. */
  const elNuestro = ({ m, c }) => ({ ...c.nuestro, aspecto: OC.aspectoDeAqui(m), lunas: c.lunas.map((l, i) => ({ nombre: l.nombre, aspecto: l.aspecto ?? "rocoso", tinte: l.aspecto ? null : l.tono, tamaño: aOjo(l), semilla: l.semilla, radio: (c.nuestro.cinturon === "anillo" ? 2.9 : 2) + 0.8 * i, periodo: 3 + 2.2 * i, fase: l.fase })) });
  const todos = d => { const n = elNuestro(d); return OC.planetas(d.c).map(p => (p === d.c.nuestro ? { q: "aqui", p: n, nombre: d.m.nombre } : { q: p.i, p, nombre: p.nombre })); };
  const elDe = (d, q) => todos(d).find(x => x.q === q);

  /* ---- La fila ---- */

  let puestos = [], pendiente = 0;
  const alto = () => fila.clientHeight || 280, medida = t => (alto() / 280) * (9 + 4.1 * t);
  function ponFila(d) {
    const h = alto(), k = h / 280, astros = todos(d), soles = d.c.soles.length, sol = (soles > 1 ? 250 : 190) * k, l = [{ q: "sol", nombre: soles > 1 ? "Los soles" : "El sol", w: sol }];
    astros.forEach((a, i) => {
      l.push({ ...a, w: Math.max(96 * k + 8, 2 * medida(a.p.tamaño) * (a.p.cinturon === "anillo" ? 1.95 : 1) + 40 * k) });
      const r = d.c.rocas.find(r => r.tras === i); if (r) l.push({ rocas: r, w: 62 * k });
    });
    const falta = Math.max(0, fila.clientWidth - l.reduce((s, x) => s + x.w, 0) - 8), mas = Math.min(70, falta / (l.length - 1));
    let x = 0; l.forEach((o, i) => { if (i) o.w += mas; o.x = x + o.w / 2; x += o.w; });
    puestos = l; suelo.style.width = `${Math.max(x, fila.clientWidth)}px`;
    const tocan = l.filter(o => o.q != null), hay = suelo.querySelectorAll("button");
    if (hay.length !== tocan.length) { hay.forEach(b => b.remove()); suelo.append(...tocan.map(() => { const b = nodo("button", "", ""); b.type = "button"; b.append(nodo("span", "", ""), nodo("small", "", "")); b.addEventListener("click", () => elige(b.q)); return b; })); }
    suelo.querySelectorAll("button").forEach((b, i) => {
      const o = tocan[i]; b.q = o.q; b.style.left = `${o.x - o.w / 2}px`; b.style.width = `${o.w}px`;
      b.firstChild.textContent = o.nombre; b.lastChild.textContent = o.q === "aqui" ? "Estás aquí" : "";
      b.setAttribute("aria-pressed", String(o.q === elegido)); b.setAttribute("aria-label", o.q === "sol" ? o.nombre : `${o.nombre}. ${o.q === "aqui" ? "El mundo donde estás. " : ""}${OC.deCerca(o.p)}`);
    });
    dibujaFila(d);
  }
  const ajustaLienzo = (c, w, h) => { const e = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(w * e) || c.height !== Math.round(h * e)) { c.width = Math.round(w * e); c.height = Math.round(h * e); } const x = c.getContext("2d"); x.setTransform(e, 0, 0, e, 0, 0); x.clearRect(0, 0, w, h); return [x, e]; };

  function dibujaFila(d) {
    const h = alto(), k = h / 280, w = parseFloat(suelo.style.width), [x, e] = ajustaLienzo(lienzo, w, h), cy = h * 0.4, tinta = getComputedStyle(document.documentElement).getPropertyValue("--tinta"), cx = puestos[0].x;
    lienzo.style.width = `${w}px`; lienzo.style.height = `${h}px`;
    // Las órbitas, y los asteroides sobre la suya.
    x.strokeStyle = tinta; x.lineWidth = 1;
    for (const o of puestos.slice(1)) if (o.p) { x.globalAlpha = o.q === elegido ? 0.5 : 0.17; x.beginPath(); x.arc(cx, cy, o.x - cx, -1.2, 1.2); x.stroke(); }
      else { const dado = OC.azar(String(o.x | 0), "fila"); x.fillStyle = "#d8c8ad"; for (let i = 0; i < 260 * k + 60; i++) { const r = o.x - cx + 11 * k * dado.normal(), a = Math.asin(Math.max(-1, Math.min(1, dado.entre(-h, h) / r))), t = dado.entre(0.7, 2.3); x.globalAlpha = dado.entre(0.25, 0.85); x.fillRect(cx + r * Math.cos(a), cy + r * Math.sin(a), t, t); } }
    x.globalAlpha = 1;
    ponSoles(x, d, cx, cy, Math.min(puestos[0].w * 0.36, h * 0.27), 0);
    let falta = false;
    for (const o of puestos) if (o.p) {
      const r = medida(o.p.tamaño); OC.pintaPlaneta(x, o.p, o.x, cy, r, { fondo: 1, giro: Math.PI, llena: 0.82, d: e }); falta ||= OC.bola(o.p).aMedias;
      // Sus lunas, debajo y en fila.
      if (h < 150) continue;
      const ls = o.p.lunas, paso = Math.min(20 * k, (o.w - 8) / Math.max(1, ls.length)), y = cy + Math.max(r, medida(7)) + 17 * k;
      ls.forEach((l, i) => OC.pintaOrbe(x, OC.bola(l, l.tinte), o.x + (i - (ls.length - 1) / 2) * paso, y, { chica: 3, mediana: 4.4, grande: 6.2, enorme: 8.5 }[l.tamaño] * k ** 0.6, { fondo: 1, giro: Math.PI, llena: 0.85, d: e }));
    }
    if (falta && !pendiente) pendiente = requestAnimationFrame(() => { pendiente = 0; if (hoja.open) dibujaFila(datos()); });
  }
  /** Los soles con su baile, para que quepan en un radio. */
  function ponSoles(x, d, cx, cy, cabe, dias) {
    const s = OC.bailan(d.c, dias / d.c.noches), ancho = s.length > 1 ? Math.max(...Array.from({ length: 24 }, (_, i) => OC.bailan(d.c, i / 24 * d.c.vals[s.length > 2 ? 2 : 0].periodo)).flat().map(o => Math.hypot(o.x, o.y) + o.radio)) : 2.6 * OC.astro.G, k = cabe / ancho;
    for (const o of s.sort((a, b) => b.z - a.z)) OC.pintaSol(x, o, cx + o.x * k, cy - o.y * k, Math.max(4, o.radio * k * (s.length > 1 ? 1 : 1.25)));
  }

  /* ---- El retrato del elegido, que se mueve ---- */

  let vuelta = 0;
  function dibujaRetrato(ms) {
    vuelta = 0; if (!hoja.open) return;
    const w = retrato.clientWidth, h = retrato.clientHeight; if (!w || !h) return;
    const d = datos(), [x, e] = ajustaLienzo(retrato, w, h), dias = pagina.vista.calma ? 0 : ms / 1000 * 0.42, cx = w / 2, cy = h / 2;
    if (elegido === "sol") ponSoles(x, d, cx, cy, Math.min(w, h) * 0.36, dias * 0.8);
    else {
      const { p } = elDe(d, elegido) ?? elDe(d, "aqui"), ancho = Math.max(1.15, p.cinturon === "anillo" ? 2.4 : 0, ...p.lunas.map(l => l.radio + 0.5));
      const r = Math.min(w * 0.48 / ancho, h * 0.4, h * (0.13 + 0.028 * p.tamaño)); OC.pintaPlaneta(x, p, cx, cy, r, { dias, fondo: 1, giro: Math.PI, llena: 0.8, d: e, minima: 2 });
    }
    if (!pagina.vista.calma || elegido !== "sol" && OC.bola(elDe(d, elegido)?.p ?? elNuestro(d)).aMedias) vuelta = requestAnimationFrame(dibujaRetrato);
  }
  const retrata = () => { vuelta ||= requestAnimationFrame(dibujaRetrato); };

  /* ---- La ficha ---- */

  let campos = [], hecha = "";
  /** Un campo: `valor` es lo que se ha puesto y `sale`, lo que hay si no se pone nada. */
  function campo(caja, id, nombre, clase, mas, { valor, sale, pon }) {
    const f = nodo("div", `campo ${clase}`, ""), r = nodo("label", "", nombre), e = clase === "color" ? Object.assign(document.createElement("input"), { type: "color" }) : haz(clase, id, mas);
    e.id = r.htmlFor = id; f.append(r, e); caja.append(f); if (mas.nota) caja.append(nodo("p", "nota", mas.nota));
    campos.push({ e, clase, valor, sale }); escucha(e, () => pon(e.value.trim()));
  }
  const grupo = titulo => { const f = document.createElement("fieldset"); f.append(nodo("legend", "", titulo)); hoy.append(f); return f; };

  /** Cambia algo de un planeta, sin tocar a los demás. */
  function cambiaPlaneta(i, parte) { const { a, c } = datos(), l = Array.from({ length: Math.max(c.errantes.length, a.planeta?.length ?? 0) }, (_, j) => ({ ...a.planeta?.[j] })); l[i] = { ...l[i], ...parte }; cambia({ planeta: l }); }
  function cambiaSuLuna(i, j, k, v) { const { a, c } = datos(), l = c.errantes[i].lunas.map((_, n) => ({ ...a.planeta?.[i]?.luna?.[n] })); l[j][k] = v; cambiaPlaneta(i, { lunas: l.length, luna: l }); }

  const DE_PLANETA = [["nombre", "Nombre", "texto", { largo: 24 }], ["aspecto", "Aspecto", "elige", { de: nombres(OC.ASPECTOS) }], ["tamaño", "Tamaño", "elige", { de: TALLAS }], ["cinturon", "Cinturón de asteroides", "elige", { de: nombres(OC.CINTURONES) }], ["lunas", "Lunas", "elige", { de: cuantos(L.lunas[1], "Ninguna") }]];
  const DE_SU_LUNA = [["nombre", "Nombre", "texto", { largo: 24 }], ["aspecto", "Aspecto", "elige", { de: OC.DE_LUNA.map(k => [k, OC.ASPECTOS[k].nombre]) }], ["tamaño", "Tamaño", "elige", { de: TAMAÑOS }]];
  const enPalabras = { aspecto: v => OC.ASPECTOS[v].nombre, cinturon: v => OC.CINTURONES[v], tamaño: v => String(v), lunas: v => (v ? String(v) : "Ninguna") }, dice = (k, v) => enPalabras[k]?.(v) ?? v;

  function haceFicha(d) {
    hoy.replaceChildren(); campos = [];
    if (elegido === "sol") {
      campo(hoy, "s-soles", "Cuántos hay", "elige", { de: [[1, "Uno"], [2, "Dos"], [3, "Tres"], [4, "Cuatro"]] }, { valor: d => d.a.soles, sale: d => ["uno", "dos", "tres", "cuatro"][d.c.soles.length - 1], pon: v => cambia({ soles: v }) });
      d.c.soles.forEach((_, i) => {
        const f = grupo(d.c.soles.length > 1 ? `Sol ${i + 1}` : "Cómo es"), cambiaSol = (k, v) => { const { a, c } = datos(), l = Array.from({ length: Math.max(c.soles.length, a.sol?.length ?? 0) }, (_, j) => ({ ...a.sol?.[j] })); l[i][k] = v; cambia({ soles: a.soles ?? (c.soles.length > 1 ? c.soles.length : null), sol: l }); };
        campo(f, `s-tipo-${i}`, "Tipo de estrella", "elige", { de: nombres(OC.ESTRELLA) }, { valor: d => d.a.sol?.[i]?.tipo, sale: d => OC.ESTRELLA[d.c.soles[i].tipo].nombre, pon: v => cambiaSol("tipo", v) });
        campo(f, `s-talla-${i}`, "Tamaño", "elige", { de: DE_SOL }, { valor: d => d.a.sol?.[i]?.tamaño, sale: d => DE_SOL.find(([k]) => k === d.c.soles[i].tamaño)[1], pon: v => cambiaSol("tamaño", v) });
      });
    } else if (elegido === "aqui") {
      campo(hoy, "s-mundo", "Nombre", "texto", { largo: 40 }, { valor: d => d.m.nombre, sale: d => d.m.nombre, pon: v => { const { a, m } = datos(), n = v.replace(/[,\s]+/g, " ").trim(); if (n && n !== m.nombre) pon({ ...a, semilla: a.semilla ?? m.nombre }, "replaceState", n); } });
      campo(hoy, "s-aqui", "Puesto desde el sol", "elige", { de: Array.from({ length: d.c.errantes.length + 1 }, (_, i) => [i + 1, i ? String(i + 1) : "1, el más cercano"]) }, { valor: d => d.a.aqui && d.c.nuestro.puesto, sale: d => d.c.nuestro.puesto, pon: v => { if (v) coloca(datos().c.errantes, +v); else cambia({ aqui: null }); } });
      campo(hoy, "s-aspecto", "Aspecto", "elige", { de: Object.keys(OC.DE_AQUI).map(k => [k, OC.ASPECTOS[k].nombre]), nota: "Es donde se vive, así que cambia también el mapa y de qué gente es el pueblo principal." }, { valor: d => (d.a.clima || d.a.tierra != null ? OC.aspectoDeAqui(d.m) : null), sale: d => OC.ASPECTOS[OC.aspectoDeAqui(d.m)].nombre, pon: v => apunta(() => cambia(v ? OC.DE_AQUI[v] : { clima: null, tierra: null }, "pushState")) });
      campo(hoy, "s-talla", "Tamaño", "elige", { de: TALLAS }, { valor: d => d.a.talla, sale: d => String(d.c.nuestro.tamaño), pon: v => cambia({ talla: v }) });
      campo(hoy, "s-cinturon", "Cinturón de asteroides", "elige", { de: nombres(OC.CINTURONES).slice(1), vacio: "No", nota: "Alrededor, es un arco que cruza el cielo todas las noches." }, { valor: d => d.a.cinturon, sale: () => "No", pon: v => cambia({ cinturon: v }) });
      campo(hoy, "s-lunas", "Lunas", "elige", { de: cuantos(L.lunas[1], "Ninguna") }, { valor: d => d.a.lunas, sale: d => String(d.c.lunas.length || "Ninguna"), pon: v => cambia({ lunas: v }) });
      d.c.lunas.forEach((l, i) => { const f = grupo(l.nombre); for (const [k, nombre, clase, mas] of LUNA) campo(f, `s-luna-${i}-${k}`, nombre, clase, mas, k === "tono" ? { color: true, valor: d => d.c.lunas[i].tono, sale: () => "", pon: v => cambiaLuna(i, k, v) } : { valor: d => deLuna(d, i).puesto[k], sale: d => deLuna(d, i).sale[k], pon: v => cambiaLuna(i, k, v) }); });
    } else {
      const i = elegido;
      for (const [k, nombre, clase, mas] of DE_PLANETA) campo(hoy, `s-${k}`, nombre, clase, mas, { valor: d => d.a.planeta?.[i]?.[k], sale: d => dice(k, k === "lunas" ? d.c.errantes[i].lunas.length : d.c.errantes[i][k]), pon: v => cambiaPlaneta(i, { [k]: v }) });
      d.c.errantes[i].lunas.forEach((l, j) => { const f = grupo(l.nombre); for (const [k, nombre, clase, mas] of DE_SU_LUNA) campo(f, `s-luna-${j}-${k}`, nombre, clase, mas, { valor: d => d.a.planeta?.[i]?.luna?.[j]?.[k], sale: d => dice(k, d.c.errantes[i].lunas[j][k]), pon: v => cambiaSuLuna(i, j, k, v) }); });
    }
  }

  function ponFicha(d) {
    const { c, m } = d, i = elegido, lunas = i === "sol" ? [] : i === "aqui" ? c.lunas : c.errantes[i].lunas, clave = [i, c.soles.length, c.errantes.length, lunas.length].join();
    if (clave !== hecha) { const foco = document.activeElement?.id; haceFicha(d); hecha = clave; if (foco?.startsWith("s-")) $(foco)?.focus({ preventScroll: true }); }
    for (const { e, clase, valor, sale } of campos) if (clase === "color") e.value = valor(d); else enseña({ e, clase }, valor(d) ?? "", sale(d));
    if (i !== "sol") hoy.querySelectorAll("legend").forEach((l, j) => { l.textContent = lunas[j].nombre; });
    $("s-mundo")?.classList.remove("puesto");
    const lugar = q => { const n = OC.planetas(c).findIndex(p => (q === "aqui" ? p === c.nuestro : p.i === q)); return `Es el ${CARDINAL[n]} planeta desde ${c.soles.length > 1 ? "los soles" : "el sol"}`; };
    ficha.querySelector("h2").textContent = i === "sol" ? (c.soles.length > 1 ? "Los soles" : "El sol") : i === "aqui" ? m.nombre : c.errantes[i].nombre;
    ficha.querySelector(".dice").textContent = i === "sol" ? (c.soles.length > 1 ? "Dan vueltas unos alrededor de otros. Pasan cerca, pero no se tocan." : "Con más de uno, dan vueltas juntos y se ponen casi a la vez.") : i === "aqui" ? `${lugar(i)}, y el mundo donde estás. ${OC.deCerca(elNuestro(d))}` : `${lugar(i)}. ${OC.deCerca(c.errantes[i])}`;
    const planeta = typeof i === "number", orden = OC.planetas(c), n = i === "sol" ? -1 : orden.findIndex(p => (i === "aqui" ? p === c.nuestro : p.i === i));
    for (const id of ["otro-dibujo", "quita-planeta"]) $(id).hidden = !planeta;
    for (const id of ["mas-cerca", "mas-lejos"]) $(id).hidden = i === "sol";
    $("ver-cuerpo").hidden = i === "aqui"; $("ver-cuerpo").textContent = c.soles.length > 1 && i === "sol" ? "Verlos en el cielo" : "Verlo en el cielo";
    $("como-salio").hidden = !(i === "sol" ? d.a.soles || d.a.sol : planeta && d.a.planeta?.[i]);
    $("como-salio").textContent = c.soles.length > 1 && i === "sol" ? "Dejar uno corriente" : "Dejarlo como salió";
    $("mas-cerca").textContent = c.soles.length > 1 ? "Acercarlo a los soles" : "Acercarlo al sol"; $("mas-lejos").textContent = c.soles.length > 1 ? "Alejarlo de los soles" : "Alejarlo del sol";
    $("mas-cerca").disabled = n === 0; $("mas-lejos").disabled = n === orden.length - 1;
    $("mas-planetas").disabled = c.errantes.length >= L.planetas[1]; $("deshace").hidden = !antes.length;
  }

  function pinta() {
    const d = datos(); if (typeof elegido === "number" && !d.c.errantes[elegido]) elegido = "aqui";
    ponFila(d); ponFicha(d); retrata();
  }
  function elige(q) { elegido = q; ficha.scrollTop = 0; pinta(); alLado(); }
  /** Que el elegido se vea, si la fila no cabe entera. */
  function alLado() { const o = puestos.find(o => o.q === elegido); if (o) fila.scrollTo({ left: o.x - fila.clientWidth / 2, behavior: pagina.vista.calma ? "auto" : "smooth" }); }

  /* ---- Mover, quitar y añadir ---- */

  const antes = [];
  /** Guarda cómo estaba, para poder deshacerlo. */
  function apunta(hace) { antes.push([datos().a, elegido]); if (antes.length > 40) antes.shift(); hace(); }

  /** Todo lo que es un planeta, dicho entero. Así puede cambiar de órbita sin volverse otro. */
  const entero = e => ({ nombre: e.nombre, aspecto: e.aspecto, tamaño: e.tamaño, cinturon: e.cinturon, lunas: e.lunas.length, luna: e.lunas.map(({ nombre, aspecto, tamaño }) => ({ nombre, aspecto, tamaño })), dibujo: e.semilla });
  /** Los planetas de la lista, en ese orden, con el nuestro en ese puesto. Un hueco es uno nuevo. */
  function coloca(lista, puesto, elige = elegido) {
    const { a, c } = datos(), sitio = (i, p) => (i < p - 1 ? i - p + 1 : i - p + 2), todas = a.aqui == null && a.planetas != null;       // con el nuestro sin fijar, las órbitas salían de otra tirada
    apunta(() => {
      elegido = elige;
      cambia({ planetas: lista.length, aqui: puesto, planeta: lista.map((e, i) => (!e ? null : todas || sitio(e.i, c.nuestro.puesto) !== sitio(i, puesto) ? entero(e) : e.i !== i ? { ...a.planeta?.[e.i], nombre: e.nombre } : a.planeta?.[i] ?? null)) }, "pushState");
    });
  }
  function mueve(paso) {
    const { c } = datos(), l = OC.planetas(c), i = l.findIndex(p => (elegido === "aqui" ? p === c.nuestro : p.i === elegido)), [p] = l.splice(i, 1); l.splice(i + paso, 0, p);
    const lista = l.filter(x => x !== c.nuestro); coloca(lista, l.indexOf(c.nuestro) + 1, elegido === "aqui" ? "aqui" : lista.indexOf(p)); alLado();
  }
  $("mas-cerca").addEventListener("click", () => mueve(-1));
  $("mas-lejos").addEventListener("click", () => mueve(1));
  $("mas-planetas").addEventListener("click", () => { const { c } = datos(); coloca([...c.errantes, null], c.nuestro.puesto, c.errantes.length); alLado(); });
  $("quita-planeta").addEventListener("click", () => { const { c } = datos(), dentro = elegido < c.nuestro.puesto - 1; coloca(c.errantes.filter(e => e.i !== elegido), c.nuestro.puesto - dentro, c.errantes.length > 1 ? Math.min(elegido, c.errantes.length - 2) : "aqui"); });
  $("otro-dibujo").addEventListener("click", () => cambiaPlaneta(elegido, { dibujo: Math.floor(Math.random() * 1e6) }));
  $("como-salio").addEventListener("click", () => apunta(() => { if (elegido === "sol") cambia({ soles: null, sol: null }, "pushState"); else { const l = [...datos().a.planeta]; l[elegido] = null; cambia({ planeta: l }, "pushState"); } }));
  $("deshace").addEventListener("click", () => { const [a, q] = antes.pop(); elegido = q; pon(a, "pushState"); });

  /* ---- Ir a verlo ---- */

  /** La primera noche, desde la que está puesta, en que ese planeta está alto. */
  function cuando(e) {
    const { cielo, vista } = pagina, N = cielo.noches, hoy = Math.round(vista.año * N), alto = (n, h) => OC.astro.altura(OC.astro.aplica(OC.astro.aHorizonte(OC.astro.tiempoSideral((n / N) % 1, h, cielo.desde), cielo.latitud), OC.errante(e, vista.ciclo + (n + (h - 24) / 24) / N).v));
    let mejor = null;
    // Primero, a buena hora; si es de los que no se separan del sol, cuando se pueda.
    for (const horas of [[23, 21.5, 25, 20.3, 26.5], [20.3, 19.6, 27.6, 28.4]]) for (let n = hoy; n < hoy + (horas.length > 4 ? 1.2 : 2.5) * N; n += 2) for (const h of horas) { const x = alto(n, h); if (!mejor || x > mejor.x + 0.05) mejor = { x, n, h }; if (x > 0.4) return { n, h }; }
    return mejor;
  }
  $("ver-cuerpo").addEventListener("click", () => {
    const { cielo, vista } = pagina; hoja.close();
    if (elegido === "sol") return pagina.acercate({ tipo: "sol", a: cielo.soles[0] });
    const e = cielo.errantes[elegido], { n, h } = cuando(e), N = cielo.noches; pagina.señala({ tipo: "errante", a: e }, { ciclo: vista.ciclo + Math.floor(n / N), año: (n % N) / N, hora: h });
  });

  /* ---- Abrir y cerrar ---- */

  function abre(q) { if (q != null) elegido = q; if (typeof elegido === "number" && !pagina.cielo.errantes[elegido]) elegido = "aqui"; pagina.despeja(); if (!hoja.open) hoja.showModal(); hecha = ""; pinta(); alLado(); }
  pagina.alSistema = abre;
  $("abre-sistema").addEventListener("click", () => abre());
  hoja.querySelector(".fuera").addEventListener("click", () => hoja.close());
  hoy.addEventListener("submit", e => e.preventDefault());
  addEventListener("resize", () => { if (hoja.open) pinta(); });
  // En la fila, las flechas pasan de uno a otro.
  suelo.addEventListener("keydown", e => { const p = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!p || e.target.tagName !== "BUTTON") return; const l = [...suelo.querySelectorAll("button")], b = l[l.indexOf(e.target) + p]; if (b) { e.preventDefault(); b.focus({ preventScroll: true }); elige(b.q); } });

  const cambiaba = pagina.alCambiar; let mundo = pagina.cielo.claveMundo;
  pagina.alCambiar = () => {
    cambiaba();
    // En otro mundo, lo que había para deshacer ya no vale.
    if (pagina.cielo.claveMundo !== mundo) { mundo = pagina.cielo.claveMundo; antes.length = 0; }
    if (hoja.open) pinta();
  };
})(globalThis.OC ??= {});
