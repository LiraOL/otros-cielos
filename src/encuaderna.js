// Encuadernar el libro: del texto y las cuentas de libro.js a una página que se lee, se imprime
// o se guarda en un solo archivo.
(function (OC) {
  "use strict";
  const A = OC.astro, { G } = A, n1 = v => Math.round(v * 10) / 10, limpia = t => OC.limpia(t);

  /** Un trozo de cielo en papel, con las líneas de una gente o sin líneas. */
  OC.trozo = function trozo(cielo, centro, { figura = null, marca = null, radio = 15 * G, ancho = 300, alto = 230, limite = 5.2, etiqueta = "" } = {}) {
    const pl = A.plano(centro), k = Math.min(ancho, alto) / 2 / Math.tan(radio), en = v => { const [x, y] = pl(v); return [ancho / 2 + x * k, alto / 2 - y * k]; }, s = [];
    s.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${alto}" class="trozo" role="img" aria-label="${limpia(etiqueta)}">`);
    if (figura) { const q = figura.estrellas.map(e => en(e.v)); s.push(`<path d="${figura.aristas.map(([a, b]) => `M${n1(q[a][0])} ${n1(q[a][1])}L${n1(q[b][0])} ${n1(q[b][1])}`).join("")}" fill="none" stroke="currentColor" stroke-width="1.1" opacity=".6"/>`); }
    for (const e of cielo.estrellas) {
      if (e.m > limite) break;
      if (A.punto(e.v, centro) < 0.5) continue;
      const [x, y] = en(e.v); if (x < 4 || y < 4 || x > ancho - 4 || y > alto - 4) continue;
      s.push(`<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(0.9 + 0.95 * Math.max(0, 4.9 - e.m))}" fill="currentColor"${marca?.has(e.i) ? ' class="marca"' : figura && !figura.estrellas.includes(e) ? ' opacity=".5"' : ""}/>`);
    }
    return s.join("") + `</svg>`;
  };
  const abarca = (centro, estrellas, minimo = 11) => Math.max(minimo * G, Math.max(...estrellas.map(e => A.angulo(e.v, centro))) * 1.22);

  OC.CSS_LIBRO = `
.libro { container-type: inline-size; background: #fbf8f0; color: #23282c; font: 18.5px/1.62 "Palatino Linotype", Palatino, "Iowan Old Style", "Book Antiqua", "URW Palladio L", Georgia, serif; }
.libro * { box-sizing: border-box; margin: 0; }
.libro > * { max-width: 35em; margin-inline: auto; padding-inline: 22px; }
.libro svg { display: block; width: 100%; height: auto; }
.libro .portada { padding-block: 12vh 0; text-align: center; }
.libro .portada h1 { font-size: 54px; font-style: italic; font-weight: 400; line-height: 1.1; color: #a8432f; }
.libro .portada p { margin-top: 14px; }
.libro .cap { padding-top: 72px; }
.libro .ancha { margin: 26px -60px; }
.libro .cap h2, .libro .final h2 { font-size: 36px; font-style: italic; font-weight: 400; line-height: 1.15; color: #a8432f; margin-top: 26px; }
.libro .sub { font-size: 15.5px; line-height: 1.45; opacity: .75; margin: 6px 0 22px; }
.libro .cap p + p:not(.sub) { text-indent: 1.4em; }
.libro .cap .sub + p, .libro .cap .dibujo + p, .libro .cap .ancha + p, .libro .cap .aire + p { text-indent: 0 !important; }
.libro p { text-wrap: pretty; hyphens: auto; }
.libro blockquote { margin: 20px 0; padding: 0; font-style: italic; font-size: 20px; }
.libro .aire { height: 34px; }
.libro .dibujo { margin: 26px auto; width: min(380px, 100%); break-inside: avoid; }
.libro .dibujo figcaption, .libro .ancha figcaption { text-align: center; font-style: italic; font-size: 16px; margin-top: 6px; }
.libro .dibujo.pequeño { width: 260px; }
.libro .marca { color: #a8432f; }
.libro .final { padding-top: 84px; }
.libro .final > p { margin-top: 12px; }
.libro .miradas { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 26px 22px; margin: 26px -60px 0; }
.libro .miradas figure { break-inside: avoid; }
.libro .miradas figcaption { font-size: 16px; line-height: 1.35; margin-top: 6px; }
.libro .miradas i { color: #a8432f; }
.libro .escribe { margin: 26px 0 0; border-bottom: 1px solid #23282c; height: 40px; }
.libro .colofon { font-size: 15.5px; line-height: 1.5; opacity: .75; padding-block: 72px 90px; }
.libro .ancha.mapa { margin-inline: calc(50% - min(48cqw, 620px)); }
@media (max-width: 760px) { .libro { font-size: 17.5px; } .libro .ancha, .libro .miradas { margin-inline: 0; } .libro .portada h1 { font-size: 42px; } .libro .cap h2, .libro .final h2 { font-size: 31px; } .libro .ancha.estampa { margin-inline: -22px; } .libro .miradas { grid-template-columns: 1fr 1fr; gap: 20px 16px; } }
@media print {
  .libro { container-type: normal; background: none; font-size: 11.5pt; line-height: 1.5; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .libro > * { max-width: none; padding-inline: 0; }
  .libro .portada { padding-top: 40mm; } .libro .cap, .libro .final { break-before: page; padding-top: 0; }
  .libro .ancha, .libro .ancha.mapa, .libro .miradas { margin-inline: 0; } .libro .miradas { grid-template-columns: repeat(3, 1fr); }
  .libro .dibujo { width: 78mm; } .libro .dibujo.pequeño { width: 55mm; }
}`;

  OC.encuaderna = function encuaderna(libro) {
    const { mundo, casa, figura, final } = libro, s = [], pon = (...t) => s.push(...t), parrafo = t => `<p>${limpia(t)}</p>`;
    const estampa = (cielo, e, pie) => `<figure class="ancha estampa">${OC.estampa(cielo, e)}${pie ? `<figcaption>${limpia(pie)}</figcaption>` : ""}</figure>`;
    pon(`<article class="libro" lang="es"><header class="portada"><h1>${limpia(libro.titulo)}</h1><p>De ${limpia(casa.nombre)} a ${limpia(final.nombre)}, por el camino largo<br>${libro.desde === libro.hasta ? `Año ${libro.desde}` : `Años ${libro.desde} a ${libro.hasta}`}</p></header>`);
    for (const c of libro.capitulos) {
      pon(`<section class="cap">`);
      if (c.estampa) pon(estampa(c.cielo, c.estampa));
      pon(`<h2>${limpia(c.titulo)}</h2><p class="sub">${limpia(c.sub)}</p>`);
      for (const x of c.texto) {
        if (typeof x === "string") pon(parrafo(x));
        else if (x.cita) pon(`<blockquote>${limpia(x.cita)}</blockquote>`);
        else if (x.pausa) pon(`<div class="aire"></div>`);
        else if (x.estampa) pon(estampa(c.cielo, x.estampa));
        else if (x.forro) pon(`<figure class="dibujo">${OC.forro(libro, x.forro, x.otra)}</figure>`);
        else if (x.figura) pon(`<figure class="dibujo pequeño">${OC.trozo(c.cielo, x.figura.centro, { figura: x.figura, marca: x.marca, radio: abarca(x.figura.centro, x.figura.estrellas), etiqueta: x.figura.nombre.El })}<figcaption>${limpia(x.figura.nombre.El)}</figcaption></figure>`);
      }
      pon(`</section>`);
    }

    // Todo lo que han sido esas estrellas
    const suyas = figura.estrellas, radio = Math.max(abarca(figura.centro, suyas), 15 * G) * 1.12;
    pon(`<section class="final"><h2>Las mismas estrellas</h2><p>En rojo, las que van cosidas en el forro. Lo demás depende de dónde se pregunte.</p><div class="miradas">`);
    for (const m of [...libro.miradas].sort((a, b) => (a.gente === libro.gente) - (b.gente === libro.gente))) {
      const otra = libro.miradas.indexOf(m), nada = !m.f;
      pon(`<figure>${OC.trozo(casa, figura.centro, { figura: m.f, marca: libro.suyas, radio, etiqueta: nada ? "Estrellas sueltas" : m.f.nombre.El })}<figcaption>${nada ? "Nada, estrellas sueltas" : `<i>${limpia(m.f.nombre.El)}</i>`}<br>${otra === 0 ? limpia(m.sitio) : `los ${limpia(m.gente.nombre)}, en ${limpia(m.sitio)}`}</figcaption></figure>`);
    }
    pon(`</div></section>`);
    pon(`<section class="final"><h2>El camino</h2><p>En rojo, por donde se fue. Las líneas de puntos que cruzan el mapa dicen qué estrella pasa justo por encima; las de rayas, dónde empiezan a no ponerse nunca algunas figuras.</p><figure class="ancha mapa">${OC.mapa(mundo, { viaje: libro.recorrido })}</figure></section>`);
    const l = libro.libres;
    if (l.centro && l.estrellas.length > 5) pon(`<section class="final"><h2>Las que quedan</h2><p>Estas ${OC.enLetra(l.estrellas.length, true)} se ven desde ${limpia(casa.nombre)} casi todo el año y no son de nadie. Las líneas y el nombre los pone quien tenga este cuaderno ahora.</p><figure class="ancha">${OC.trozo({ estrellas: l.estrellas }, l.centro.v, { radio: 16 * G, ancho: 640, alto: 560, etiqueta: "Estrellas sin líneas" })}</figure><div class="escribe"></div><div class="escribe"></div></section>`);
    pon(`<footer class="colofon"><p>Este cuaderno lo ha escrito Otros cielos con ${mundo.ajustes.semilla ? `la semilla «${limpia(mundo.ajustes.semilla)}». Con otra` : `el nombre de ${limpia(mundo.nombre)}. Con otro nombre`} habría salido otro viaje. Las distancias, las fechas, las lunas y los eclipses son los de ese mundo y se pueden comprobar noche por noche.</p></footer></article>`);
    return s.join("\n");
  };
  /** El libro entero en un archivo suelto. */
  OC.libroSuelto = libro => `<!doctype html>\n<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${OC.limpia(libro.titulo)}, de ${OC.limpia(libro.casa.nombre)} a ${OC.limpia(libro.final.nombre)}</title><style>body { margin: 0; background: #fbf8f0; }${OC.CSS_LIBRO}\n@page { margin: 18mm 16mm; }</style></head><body>${OC.encuaderna(libro)}</body></html>`;
})(globalThis.OC ??= {});
