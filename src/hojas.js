// Las hojas que se abren encima del cielo: mapa, almanaque, libro y carta.
(function (OC) {
  "use strict";
  const $ = id => document.getElementById(id), { pagina } = OC, { nodo } = pagina, { G } = OC.astro;
  const HOJAS = Object.fromEntries(["carta", "mapa", "almanaque", "libro"].map(n => { const h = $(`hoja-${n}`); return [n, { h, papel: h.querySelector(".papel"), en: c => h.querySelector(c) }]; }));
  const oscura = { carta: false, mapa: true }, imprenta = $("imprenta");

  for (const [n, { h, en }] of Object.entries(HOJAS)) {
    $(`abre-${n}`).addEventListener("click", () => { h.showModal(); abre[n](); });
    en(".fuera").addEventListener("click", () => h.close());
    en(".tono")?.addEventListener("click", e => { oscura[n] = !oscura[n]; e.currentTarget.setAttribute("aria-pressed", String(oscura[n])); dibuja[n](); });
    en(".baja-svg")?.addEventListener("click", () => baja(enSvg[n](), "svg", TITULO[n]()));
    en(".baja-png")?.addEventListener("click", () => {
      const img = new Image(), url = URL.createObjectURL(enSvg[n]());
      img.onload = () => {
        const c = document.createElement("canvas"); c.width = n === "mapa" ? 4000 : 2500; c.height = Math.round(c.width * img.height / img.width);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob(b => baja(b, "png", TITULO[n]()));
      };
      img.src = url;
    });
  }
  const TITULO = { carta: () => `El cielo de ${pagina.cielo.nombre}`, mapa: () => `El mundo de ${pagina.cielo.nombreMundo}` };
  const enSvg = { carta: () => new Blob([OC.carta(pagina.cielo, { oscura: oscura.carta })], { type: "image/svg+xml" }), mapa: () => new Blob([mapa()], { type: "image/svg+xml" }) };
  function baja(blob, extension, nombre) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${nombre.replace(/[\\/:*?"<>|]/g, "-")}.${extension}`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  /** Lo que se imprime se compone aparte y se quita al acabar. */
  function imprime(clase, ...cosas) { imprenta.className = clase; imprenta.replaceChildren(...cosas); print(); }
  addEventListener("afterprint", () => imprenta.replaceChildren());
  const deHtml = html => { const t = document.createElement("template"); t.innerHTML = html; return t.content; };

  /* ---- Carta ---- */

  const dibuja = { carta() { HOJAS.carta.papel.innerHTML = OC.carta(pagina.cielo, { oscura: oscura.carta }); }, mapa: () => ponMapa() };
  HOJAS.carta.en(".imprime").addEventListener("click", () => {
    const lista = document.createElement("ol"); lista.append(...pagina.cielo.figuras.map(f => pagina.entrada(f, "li")));
    imprime("de-carta", deHtml(OC.carta(pagina.cielo)), lista);
  });

  /* ---- Mapa ---- */

  let elegido = null, lupa = null;
  const ruta = () => { const a = pagina.mundo.lugar(pagina.cielo.nombre); return elegido && elegido !== a && elegido.i >= 0 && a.i >= 0 ? pagina.mundo.ruta(a.i, elegido.i) : null; };
  const mapa = () => OC.mapa(pagina.mundo, { oscura: oscura.mapa, cielo: pagina.cielo, viaje: ruta() });
  function ponMapa() {
    const { papel } = HOJAS.mapa, foco = document.activeElement?.closest?.(".sitio")?.dataset.sitio, caja = lupa?.caja;
    papel.innerHTML = mapa();
    lupa = haceLupa(papel.firstElementChild, caja);
    if (foco) papel.querySelector(`[data-sitio="${foco}"]`)?.focus({ preventScroll: true });
    if (elegido) papel.querySelector(`[data-sitio="${lugares().indexOf(elegido)}"]`)?.classList.add("elegido");
  }
  const lugares = () => { const { mundo, cielo } = pagina, a = mundo.lugar(cielo.nombre); return a.i < 0 ? [...mundo.lugares, a] : mundo.lugares; };

  /** Acercar, alejar y arrastrar el mapa moviendo su ventana. */
  function haceLupa(svg, caja) {
    const W = svg.viewBox.baseVal.width, H = svg.viewBox.baseVal.height, l = { caja: caja ?? null };
    const cuadro = () => { const r = svg.getBoundingClientRect(); return [r, r.width / r.height]; };
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    l.pon = (x, y, an) => {
      const [, k] = cuadro(), entero = Math.max(W, H * k); an = Math.max(360, Math.min(entero, an)); const al = an / k;
      const ajusta = (v, lado, todo) => (lado >= todo ? (todo - lado) / 2 : Math.max(0, Math.min(todo - lado, v)));
      l.caja = [ajusta(x, an, W), ajusta(y, al, H), an, al]; svg.setAttribute("viewBox", l.caja.join(" "));
    };
    l.centra = (x, y, an = l.caja[2]) => { const [, k] = cuadro(); l.pon(x - an / 2, y - an / k / 2, an); };
    l.entero = () => l.pon(0, 0, 1e9);
    l.acerca = (f, px, py) => { const [r] = cuadro(), [x, y, an, al] = l.caja, u = (px - r.left) / r.width, v = (py - r.top) / r.height, n = Math.max(360, an * f); l.pon(x + u * (an - n), y + v * (al - n * al / an), n); };
    if (caja) l.pon(...caja);
    const dedos = new Map(); let movido = 0, pinza = 0;
    svg.addEventListener("wheel", e => { e.preventDefault(); l.acerca(Math.exp(e.deltaY * 0.0014), e.clientX, e.clientY); }, { passive: false });
    svg.addEventListener("pointerdown", e => { dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 1) movido = 0; pinza = 0; });
    svg.addEventListener("pointermove", e => {
      const q = dedos.get(e.pointerId); if (!q) return;
      dedos.set(e.pointerId, [e.clientX, e.clientY]);
      const [r] = cuadro();
      if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinza) l.acerca(pinza / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinza = d; movido = 99; return; }
      movido += Math.hypot(e.clientX - q[0], e.clientY - q[1]);
      if (movido < 5) return;
      if (!svg.hasPointerCapture(e.pointerId)) svg.setPointerCapture(e.pointerId);
      const k = l.caja[2] / r.width; l.pon(l.caja[0] - (e.clientX - q[0]) * k, l.caja[1] - (e.clientY - q[1]) * k, l.caja[2]);
    });
    for (const t of ["pointerup", "pointercancel"]) svg.addEventListener(t, e => { dedos.delete(e.pointerId); pinza = 0; });
    const pulsa = e => { const s = e.target.closest(".sitio"); if (s && movido < 5) señala(lugares()[+s.dataset.sitio]); };
    svg.addEventListener("click", pulsa);
    svg.addEventListener("dblclick", e => { if (e.target.closest(".sitio") && movido < 5) $("viaja").click(); });
    svg.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); movido = 0; pulsa(e); } });
    return l;
  }
  addEventListener("resize", () => { if (HOJAS.mapa.h.open && lupa?.caja) lupa.pon(...lupa.caja); });

  function señala(l, centra) {
    elegido = l;
    const { mundo, cielo } = pagina, aqui = mundo.lugar(cielo.nombre), caja = $("destino"), gente = mundo.gentes[l.gente], tipo = { mar: "junto al mar", montaña: "en la montaña", desierto: "en el desierto", bosque: "en el bosque", hielo: "en el hielo", llano: "en el llano" }[l.tipo];
    caja.querySelector("h2").textContent = l.nombre;
    const r = l === aqui ? null : ruta(), frases = [`${l.capital ? "La capital" : "Un pueblo"} de los ${gente.nombre}, ${tipo}.`];
    if (l === aqui) frases.push("Es donde estás.");
    else if (r) {
      const d = r.reduce((s, x) => s + x.s.dias, 0), por = r.slice(0, -1).map(x => mundo.lugares[x.a].nombre), mar = r.filter(x => x.s.embarca).length;
      frases.push(`A ${OC.enLetra(d)} ${d === 1 ? "día" : "días"} de ${aqui.nombre}${por.length ? `, por ${OC.lista(por.length > 4 ? [...por.slice(0, 2), "otros sitios", por.at(-1)] : por)}` : ""}.${mar ? mar === r.length ? " Se va en barco." : " Hay que embarcar." : ""}`);
    } else frases.push(aqui.i < 0 || l.i < 0 ? `A unos ${Math.max(10, Math.round(Math.hypot(l.x - aqui.x, l.y - aqui.y) * OC.tierra.KM / 10) * 10)} kilómetros de ${aqui.nombre}.` : "No hay camino hasta allí.");
    const polo = l.lat - aqui.lat; if (l !== aqui && Math.abs(polo) >= 3) frases.push(`Allí el polo está ${polo > 0 ? "más alto" : "más bajo"} y se ven otras estrellas ${polo > 0 ? "dar la vuelta entera" : "por el sur"}.`);
    caja.querySelector("p").textContent = frases.join(" ");
    $("viaja").hidden = l === aqui;
    $("llama").hidden = true; $("renombra").hidden = l.i < 0;
    ponMapa();
    if (centra) { const [x, y] = sitioEn(l); lupa.centra(x, y); }
  }
  /** Dónde cae un sitio en el dibujo: se lo preguntamos al dibujo. */
  const sitioEn = l => { const c = HOJAS.mapa.papel.querySelector(`[data-sitio="${lugares().indexOf(l)}"] circle`); return [+c.getAttribute("cx"), +c.getAttribute("cy")]; };
  $("viaja").addEventListener("click", () => { HOJAS.mapa.h.close(); pagina.viaja(elegido, pagina.mundo); });
  /** Ponerle a un pueblo el nombre que ya tenía en el mundo de quien mira. Se guarda con los ajustes. */
  $("renombra").addEventListener("click", () => { $("renombra").hidden = true; $("llama").hidden = false; $("nuevo").value = elegido.nombre; $("nuevo").focus(); $("nuevo").select(); });
  $("llama").addEventListener("submit", e => {
    e.preventDefault(); const { mundo, cielo } = pagina, { i } = elegido, nombre = $("nuevo").value.replace(/[,@]/g, " ").replace(/\s+/g, " ").trim(), aqui = mundo.lugar(cielo.nombre).i, a = mundo.ajustes;
    const nuevos = i === 0 ? { ...a, casa: OC.normaliza(nombre) === OC.normaliza(mundo.nombre) ? "" : nombre }
      : { ...a, nombres: [...mundo.puestos.filter(n => !n.endsWith(`@${i}`)), ...(nombre ? [`${nombre}@${i}`] : [])] };
    const otro = OC.mundo(mundo.nombre, nuevos);
    pagina.pon(aqui > 0 ? `${otro.lugares[aqui].nombre}, ${otro.nombre}` : aqui === 0 ? otro.nombre : `${cielo.nombre}, ${otro.nombre}`, { ajustes: nuevos }); pagina.enlaza();
    señala(pagina.mundo.lugares[i]);
  });
  $("funda").addEventListener("submit", e => {
    e.preventDefault(); const n = $("pueblo").value.replace(/,/g, " ").replace(/\s+/g, " ").trim(); if (!n) return;
    const { mundo } = pagina, l = mundo.lugar(n); $("pueblo").value = "";
    if (l.i >= 0) señala(l, true); else { HOJAS.mapa.h.close(); pagina.viaja(l, mundo); }
  });
  HOJAS.mapa.en(".entero").addEventListener("click", () => lupa.entero());
  HOJAS.mapa.en(".imprime").addEventListener("click", () => imprime("de-mapa", deHtml(OC.mapa(pagina.mundo, { cielo: pagina.cielo, viaje: ruta() }))));

  /* ---- Almanaque ---- */

  let ciclo = 0;
  function almanaque(paraPapel) {
    const { cielo, vista } = pagina, caja = document.createElement("div"), hoy = Math.round(vista.año * cielo.noches) % cielo.noches, { dias, luces, puesta } = OC.semana(cielo);
    caja.className = "almanaque";
    caja.append(nodo("h2", "", `Almanaque de ${cielo.nombre}`), nodo("p", "año", `Año ${cielo.añoCero + ciclo}`));
    caja.append(nodo("p", "", `El año tiene ${cielo.noches} noches y empieza en ${OC.EMPIEZA[cielo.desde * 4]}. ${cielo.ajustes.meses ? "" : "Cada mes se llama como la figura que manda a medianoche. "}La semana tiene ${OC.enLetra(dias.length)} días: ${OC.lista(dias)}. ${puesta ? "" : luces === dias.length ? "Hay uno por cada luz que se mueve en el cielo." : `Los primeros son las ${OC.enLetra(luces, true)} luces que se mueven en el cielo. Los demás se pusieron para poder descansar.`}`));
    const meses = nodo("div", "meses", "");
    for (const m of OC.meses(cielo)) { const f = document.createElement("figure"); f.append(nodo("figcaption", "", m.nombre[0].toUpperCase() + m.nombre.slice(1)), deHtml(OC.mesEnSvg(cielo, ciclo, m, { hoy: !paraPapel && ciclo === vista.ciclo ? hoy : -1 }))); meses.append(f); }
    caja.append(meses);
    const lista = (titulo, cosas, saca) => {
      if (!cosas.length) return;
      const ol = document.createElement("ol");
      for (const c of cosas) { const li = document.createElement("li"), b = nodo(paraPapel ? "span" : "button", "cuando", saca.cuando(c)); if (!paraPapel) { b.type = "button"; b.addEventListener("click", () => va(c.ciclo ?? ciclo, c.noche, c.hora, c)); } li.append(b); if (c.nombre) li.append(nodo("b", "", c.nombre)); li.append(nodo("span", "", c.texto)); ol.append(li); }
      caja.append(nodo("h3", "", titulo), ol);
    };
    const f = OC.fiestas(cielo, ciclo), c = OC.cronica(cielo, ciclo), dia = x => OC.fecha(cielo, x.noche);
    lista("Fiestas", f.filter(x => x.grande), { cuando: dia });
    lista("Otras cosas que pasan arriba", f.filter(x => !x.grande), { cuando: dia });
    lista("De lo que todavía se habla", c.notas, { cuando: n => `Año ${n.año}` });
    if (c.vuelve) caja.append(nodo("p", "", c.vuelve.ciclo === ciclo ? `${cielo.cometa.nombre}, el cometa, pasa este año.` : `${cielo.cometa.nombre}, el cometa, volverá el año ${c.vuelve.año}.`));
    return caja;
  }
  /** Del almanaque al cielo, mirando hacia lo que se ha pulsado. */
  function va(año, noche, hora, cosa) {
    const { cielo } = pagina, t = año + noche / cielo.noches, s = cosa?.s ?? cosa, h = Math.max(19.4, Math.min(28.6, hora ?? 23)); let v = null;
    if (s?.luna) v = OC.luna(cielo, s.luna, t, h).v; else if (s?.tipo === "juntas") v = OC.luna(cielo, s.a, t, h).v; else if (s?.tipo === "encuentro" || s?.tipo === "vuelve") v = OC.errante(s.a, t).v;
    else if (s?.tipo === "cometa") v = OC.cometa(cielo.cometa, t)?.v; else if (s?.tipo === "lluvia") v = s.lluvia.origen; else if (cosa?.f) v = cosa.f.centro;
    HOJAS.almanaque.h.close();
    const d = v && pagina.vista.horizontales(v, noche / cielo.noches, h);
    pagina.aNoche(año, noche, h, d && d.alt > 0 ? { az: d.az, alt: d.alt } : null);
  }
  function ponAlmanaque() { HOJAS.almanaque.papel.replaceChildren(almanaque()); }
  HOJAS.almanaque.papel.addEventListener("click", e => { const n = e.target.closest(".noche"); if (n) va(ciclo, +n.dataset.noche, n.dataset.hora ? +n.dataset.hora : 23, OC.fiestas(pagina.cielo, ciclo).filter(f => f.noche === +n.dataset.noche).sort((a, b) => b.grande - a.grande)[0]); });
  const mueveAño = d => { ciclo += d; const y = HOJAS.almanaque.papel.scrollTop; ponAlmanaque(); HOJAS.almanaque.papel.scrollTop = y; };
  $("año-antes").addEventListener("click", () => mueveAño(-1));
  $("año-despues").addEventListener("click", () => mueveAño(1));
  HOJAS.almanaque.en(".imprime").addEventListener("click", () => imprime("de-almanaque", almanaque(true)));

  /* ---- Libro ---- */

  let encuadernado = null;
  function hazLibro() {
    const { mundo } = pagina;
    if (encuadernado?.mundo !== mundo) { const libro = OC.libro(mundo); encuadernado = { mundo, libro, html: libro ? OC.encuaderna(libro) : `<article class="libro"><header class="portada"><p>De ${OC.limpia(mundo.nombre)} todavía no ha salido nadie con un cuaderno.</p></header></article>` }; }
    if (!$("estilo-libro")) { const s = nodo("style", "", OC.CSS_LIBRO); s.id = "estilo-libro"; document.head.append(s); }
    return encuadernado;
  }
  $("baja-libro").addEventListener("click", () => { const { libro } = hazLibro(); if (libro) baja(new Blob([OC.libroSuelto(libro)], { type: "text/html" }), "html", `${libro.titulo}, ${libro.casa.nombre}`); });
  HOJAS.libro.en(".imprime").addEventListener("click", () => imprime("de-libro", deHtml(hazLibro().html)));

  const abre = {
    carta: () => dibuja.carta(),
    mapa() {
      const { mundo, cielo } = pagina, aqui = mundo.lugar(cielo.nombre), { papel } = HOJAS.mapa; lupa = null;
      señala(aqui);
      // De entrada, a un tamaño en que se lean los nombres, con el sitio en medio.
      const cabe = papel.clientWidth / 0.74, an = cabe > 1762 * 0.85 ? 1762 : cabe, [x, y] = sitioEn(aqui); lupa.centra(x, y, an);
    },
    almanaque() { ciclo = pagina.vista.ciclo; ponAlmanaque(); HOJAS.almanaque.papel.scrollTop = 0; HOJAS.almanaque.papel.focus(); },
    libro() {
      const { papel } = HOJAS.libro;
      if (encuadernado && encuadernado.mundo === pagina.mundo && papel.firstChild) { papel.focus(); return; }
      papel.replaceChildren(nodo("p", "espera", "Buscando el cuaderno…"));
      setTimeout(() => { papel.innerHTML = hazLibro().html; papel.scrollTop = 0; papel.focus(); }, 40);
    }
  };
})(globalThis.OC ??= {});
