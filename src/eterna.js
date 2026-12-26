// La noche eterna: el cielo gira despacio, no amanece y la pantalla no se apaga. Para dejarla
// puesta en un proyector y dormirse debajo.
(function (OC) {
  "use strict";
  const $ = id => document.getElementById(id), { pagina } = OC, { vista, sonido, nodo } = pagina;
  const raiz = document.body, mandos = $("eterna"), velo = $("velo"), aviso = mandos.querySelector(".nota"), CAJON = "otros-cielos:eterna";

  /* ---- Cómo se quiere ---- */

  const OPCIONES = [
    ["vuelta", "El cielo da una vuelta cada", [[1200, "20 minutos"], [3600, "hora"], [10800, "3 horas"], [86400, "24 horas, como de verdad"]]],
    ["donde", "Se proyecta en", [["pared", "la pared"], ["techo", "el techo"]]],
    ["brillo", "Brillo", [[1, "entero"], [0.55, "medio"], [0.25, "poco"]]],
    ["dibujos", "Constelaciones", [["una", "de una en una"], ["todas", "todas"], ["ninguna", "ninguna"]]],
    ["vision", "Visión", [["realista", "realista"], ["completa", "completa, sin aire"]]]
  ];
  const quiere = { vuelta: 3600, donde: "pared", brillo: 1, dibujos: "una", vision: "realista" };
  try { const g = JSON.parse(localStorage.getItem(CAJON) ?? "{}"); for (const [k, , valores] of OPCIONES) if (valores.some(([v]) => v === g?.[k])) quiere[k] = g[k]; } catch { /* se queda lo de siempre */ }

  const botones = [];
  for (const [k, nombre, valores] of OPCIONES) {
    const fila = nodo("div", "", ""), rotulo = nodo("span", "", nombre); rotulo.id = `eterna-${k}`;
    fila.setAttribute("role", "group"); fila.setAttribute("aria-labelledby", rotulo.id); fila.append(rotulo);
    for (const [v, texto] of valores) {
      const b = nodo("button", "", texto); b.type = "button"; botones.push([b, k, v]); fila.append(b);
      b.addEventListener("click", () => {
        if (quiere[k] === v) return;
        quiere[k] = v; marca();
        try { localStorage.setItem(CAJON, JSON.stringify(quiere)); } catch { /* no se recordará */ }
        if (k === "donde") aOscuras(aplica); else aplica();
      });
    }
    $("opciones").append(fila);
  }
  function marca() {
    for (const [b, k, v] of botones) b.setAttribute("aria-pressed", String(quiere[k] === v));
    $("eterna-sonido").setAttribute("aria-pressed", String(sonido.vivo)); $("sonido").setAttribute("aria-pressed", String(sonido.vivo));
  }
  function aplica() {
    vista.eterniza({ vuelta: quiere.vuelta, techo: quiere.donde === "techo", dibujos: quiere.dibujos, completa: quiere.vision === "completa" });
    velo.style.transitionDuration = "1.8s"; velo.style.opacity = 1 - quiere.brillo;
  }
  $("eterna-sonido").hidden = !sonido.puede;
  $("eterna-sonido").addEventListener("click", () => { if (sonido.vivo) sonido.apaga(); else sonido.enciende(); marca(); });

  /* ---- Empezar y acabar ---- */

  let activa = false, plena = false, espera;
  /** Los cambios bruscos se hacen con el cielo tapado. */
  function aOscuras(hace) { velo.style.transitionDuration = ".6s"; velo.style.opacity = 1; clearTimeout(espera); espera = setTimeout(hace, vista.calma ? 0 : 700); }

  function empieza() {
    if (activa) return;
    activa = true; plena = false; pagina.despeja(); sonido.quedo = true;
    raiz.classList.add("eterna");
    aOscuras(() => { mandos.hidden = false; aplica(); enseña(7000); $("acaba-eterna").focus({ preventScroll: true }); });
    marca(); enVela();
    // En un iPhone no hay pantalla completa. Se ve igual, con la barra del navegador.
    document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).then(() => { plena = true; if (!activa) document.exitFullscreen(); }, () => {});
  }
  function acaba() {
    if (!activa) return;
    activa = false; sonido.quedo = false; clearTimeout(esconde); vela?.release();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    aOscuras(() => { vista.amanece(); mandos.hidden = true; raiz.classList.remove("eterna", "quieta"); velo.style.opacity = 0; $("abre-eterna").focus({ preventScroll: true }); });
  }
  $("abre-eterna").addEventListener("click", empieza);
  $("acaba-eterna").addEventListener("click", acaba);
  // Escape saca de la pantalla completa sin avisar a la página: se entiende que se quiere salir de todo.
  document.addEventListener("fullscreenchange", () => { if (document.fullscreenElement) plena = true; else if (plena) acaba(); });

  /* ---- Los mandos salen si alguien se mueve ---- */

  let esconde, camino = 0, ultimo = 0;
  function enseña(ms = 4500) {
    raiz.classList.remove("quieta"); clearTimeout(esconde);
    esconde = setTimeout(() => raiz.classList.add("quieta"), ms);
  }
  // El temblor de un ratón en la cama no cuenta: hace falta moverlo un poco.
  addEventListener("pointermove", e => {
    if (!activa || e.pointerType !== "mouse") return;
    if (e.timeStamp - ultimo > 500) camino = 0;
    ultimo = e.timeStamp; camino += Math.abs(e.movementX) + Math.abs(e.movementY);
    if (camino > 24 || !raiz.classList.contains("quieta")) enseña();
  });
  addEventListener("pointerdown", () => { if (activa) enseña(); });
  addEventListener("keydown", e => {
    if (!activa) return;
    if (e.key === "Escape") { acaba(); e.preventDefault(); return; }
    // Con los mandos escondidos, la primera tecla solo los enseña.
    if (raiz.classList.contains("quieta") && !["Shift", "Control", "Alt", "Meta"].includes(e.key)) { e.preventDefault(); e.stopPropagation(); }
    enseña();
  }, true);

  /* ---- Que no se apague la pantalla ---- */

  let vela = null;
  async function enVela() {
    if (!activa || document.hidden || vela) return;
    try {
      const v = await navigator.wakeLock.request("screen");
      if (!activa) { v.release(); return; }
      vela = v; aviso.hidden = true;
      // El sistema la suelta al cambiar de pestaña o con poca batería: se vuelve a pedir.
      v.addEventListener("release", () => { vela = null; if (activa) setTimeout(enVela, 1000); });
    } catch { aviso.hidden = !activa; if (activa) setTimeout(enVela, 60000); }
  }
  document.addEventListener("visibilitychange", enVela);
})(globalThis.OC ??= {});
