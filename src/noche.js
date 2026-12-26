// La noche contada: de que se pone el sol a que vuelve a salir, lo que pasa esa noche en ese
// sitio, por orden y a su hora.
(function (OC) {
  "use strict";
  const A = OC.astro, { G, TAU } = A;

  const RUMBO = az => ["por el norte", "por el nordeste", "por el este", "por el sudeste", "por el sur", "por el sudoeste", "por el oeste", "por el noroeste"][Math.round(az / TAU * 8) % 8];
  const EMPIEZA = {
    mar: "Se amarran las barcas y alguien cuenta los remos.", montaña: "Se llama a las cabras por su nombre y vienen casi todas.", desierto: "Se abren las puertas para que entre el fresco.",
    bosque: "Los pájaros discuten un rato por las ramas y luego se callan todos a la vez.", hielo: "Se echa otro leño y se cierra la puerta de dentro.", llano: "Vuelve la gente del campo, con las sombras muy largas delante."
  };
  const ACABA = {
    mar: "Sale la primera barca.", montaña: "Canta un gallo, y otro le contesta desde la ladera de enfrente, siempre lo mismo.", desierto: "Se cierran las puertas para que no se escape el fresco.",
    bosque: "Empieza un pájaro solo, equivocándose.", hielo: "Alguien abre la puerta de dentro, mira y vuelve a cerrarla.", llano: "Ya se ve el camino."
  };
  const LUZ = [n => `En ${n} duerme todo el mundo. Casi. Queda una luz.`, n => `Sigue habiendo una luz encendida en ${n}. A estas horas ya no se pregunta de quién es.`, n => `Se apagan las casas de ${n}, una a una. Una no.`];

  OC.noche = function noche(cielo, ciclo, n) {
    const N = cielo.noches, año = n / N, dado = OC.azar(`${cielo.clave}|${ciclo}|${n}`, "noche"), t = ciclo + año, pasos = [];
    const donde = (v, hora) => { const w = A.aplica(A.aHorizonte(A.tiempoSideral(año, hora, cielo.desde), cielo.latitud), v); return { az: A.acimut(w), alt: A.altura(w) }; };
    const pon = (hora, texto, mira, extra) => pasos.push({ hora, texto, ...mira, ...extra });

    // Las lunas: cuáles hay, cuándo salen y cuándo se van
    const lunas = cielo.lunas.map(l => {
      const alt = h => donde(OC.luna(cielo, l, t, h).v, h).alt, u = OC.luna(cielo, l, t, 24); let sale = null, pone = null, arriba = false;
      for (let h = 19.1; h < 28.9; h += 0.1) { const a = alt(h) > 0, b = alt(h + 0.1) > 0; arriba ||= a; if (!a && b) sale ??= h + 0.1; if (a && !b) pone ??= h + 0.1; }
      return { l, u, sale, pone, arriba: arriba || sale != null, alt };
    });
    const fase = u => (u.llena > 0.96 ? "llena" : u.llena < 0.04 ? "nueva" : u.llena > 0.6 ? (u.crece ? "casi llena" : "un poco gastada") : u.llena > 0.4 ? "a medias" : u.crece ? "en un hilo, creciendo" : "en un hilo, acabándose");
    const visibles = lunas.filter(x => x.arriba && x.u.llena > 0.03);

    // Atardecer
    const dia = OC.semana(cielo).dias[OC.diaSemana(cielo, ciclo, n)];
    pon(19.05, `Es el ${OC.fecha(cielo, n)}, año ${cielo.añoCero + ciclo}, ${OC.diaDe(cielo, dia)}. ${cielo.soles.length > 1 ? "Los soles se han puesto" : "El sol se ha puesto"} en ${cielo.nombre}. ${EMPIEZA[cielo.pueblo]}`, { az: 1.5 * Math.PI, alt: 14 * G });

    // La primera luz
    const luces = [...cielo.errantes.map(e => { const q = OC.errante(e, t); return { e, v: q.v, m: q.m, errante: true }; }), ...cielo.estrellas.slice(0, 30).map(e => ({ e, v: e.v, m: e.m }))]
      .map(x => ({ ...x, ...donde(x.v, 19.7) })).filter(x => x.alt > 12 * G && x.alt < 70 * G && !(!x.errante && !x.e.nombre)).sort((a, b) => a.m - b.m);
    if (luces[0]) { const x = luces[0]; pon(19.75, x.errante ? `La primera luz que se ve es ${x.e.nombre}, ${RUMBO(x.az)}. No tiembla, porque no es una estrella: es un errante, y mañana estará un poco más allá.` : `La primera estrella es ${x.e.nombre}, ${RUMBO(x.az)}. Quien la ve antes que nadie pide algo, y no lo dice.`, x); }

    // La luna, o su falta
    if (!visibles.length) pon(20.4, cielo.lunas.length > 1 ? "Esta noche no hay ninguna luna. Mejor para las demás luces." : "Esta noche no hay luna. Mejor para las estrellas.", { az: Math.PI, alt: 45 * G });
    // Las que ya estaban se presentan juntas; las que salen, a su hora.
    const puestas = visibles.filter(x => x.sale == null && x.alt(20.4) > 0); let retira = true;
    if (puestas.length > 1) {
      const d = donde(OC.luna(cielo, puestas[0].l, t, 20.4).v, 20.4), primera = puestas.filter(x => x.pone).sort((a, b) => a.pone - b.pone)[0];
      pon(20.4, `Hay ${OC.enLetra(puestas.length, true)} lunas en el cielo: ${OC.lista(puestas.map(x => `${x.l.nombre}, ${fase(x.u)}`)).replace(/, (?=[^,]+, [^,]+ y )/g, "; ")}.${primera ? ` La primera en irse será ${primera.l.nombre}, a las ${OC.hora(primera.pone)}.` : " No se irá ninguna hasta el alba."}`, d);
    }
    for (const x of visibles) {
      if (puestas.length > 1 && puestas.includes(x)) continue;
      const h = x.sale ?? 20.4, ahora = Math.min(28.6, Math.max(20.2, h + 0.35)), d = donde(OC.luna(cielo, x.l, t, ahora).v, ahora); if (d.alt < 0) continue;
      pon(ahora, x.sale ? `A las ${OC.hora(x.sale)} sale ${x.l.nombre}, ${fase(x.u)}, ${RUMBO(d.az)}.${x.u.llena > 0.9 && retira ? (retira = false, " Las estrellas pequeñas se retiran.") : ""}` : `${x.l.nombre} ya estaba ahí, ${fase(x.u)}${x.pone ? `. Se irá a las ${OC.hora(x.pone)}` : ". No se irá en toda la noche"}.`, d);
    }

    // Lo que trae la noche
    const fiestas = OC.fiestas(cielo, ciclo).filter(f => f.noche === n && !["sol"].includes(f.tipo));
    for (const f of fiestas) {
      const h = Math.max(20, Math.min(28.4, f.hora)), s = f.s ?? {}, v = f.f?.centro ?? (s.luna ? OC.luna(cielo, s.luna, t, h).v : f.tipo === "juntas" ? OC.luna(cielo, s.a, t, h).v : f.tipo === "encuentro" || f.tipo === "vuelve" ? OC.errante(s.a, t).v : f.tipo === "cometa" ? OC.cometa(cielo.cometa, t)?.v : f.tipo === "lluvia" ? s.lluvia.origen : null);
      const d = v && donde(v, h);
      pon(h, `${f.grande ? `Hoy es ${/^(La|El|Las|Los) /.test(f.nombre) ? f.nombre : f.nombre[0].toLowerCase() + f.nombre.slice(1)}. ` : ""}${f.texto}`, d && d.alt > 0 ? d : { az: Math.PI, alt: 40 * G }, { fiesta: true, quieta: f.tipo === "lluvia" || f.tipo === "eclipse" });
    }

    // Las figuras, cada una cuando mejor está
    const buenas = cielo.figuras.map(f => {
      let mejor = null;
      for (let h = 20.6; h <= 28.2; h += 0.2) { const d = donde(f.centro, h), a = d.alt / G; if (a < 18) continue; const k = Math.abs(a - 42) / 12 + Math.min(...pasos.map(p => Math.abs(p.hora - h))) * -1.2; if (!mejor || k < mejor.k) mejor = { k, h, ...d }; }
      return mejor && { f, ...mejor, nota: (f.hechos.brilla ? 3 : 0) + (f.hecho && f.hecho !== "ninguno" ? 1.4 : 0) - f.clara.m * 0.5 + dado.r() * 2.4 };
    }).filter(Boolean).sort((a, b) => b.nota - a.nota);
    const elegidas = [];
    for (const x of buenas) {
      if (elegidas.length >= 6) break;
      let h = x.h; const cerca = [...elegidas.map(e => e.h), ...pasos.map(p => p.hora)];
      // Que no caiga todo a la misma hora
      for (let k = 0; k < 40 && cerca.some(c => Math.abs(c - h) < 0.45); k++) h = 20.7 + ((h - 20.7 + 0.37) % 7.4);
      const d = donde(x.f.centro, h); if (d.alt < 16 * G || cerca.some(c => Math.abs(c - h) < 0.3)) continue;
      elegidas.push({ ...x, ...d, h });
    }
    for (const x of elegidas) {
      const antes = donde(x.f.centro, x.h - 0.5), sube = x.alt > antes.alt;
      const entrada = x.alt > 68 * G ? `${x.f.corto.El} está justo encima.` : x.alt < 27 * G ? sube ? `${x.f.corto.El} sube ${RUMBO(x.az)}.` : `${x.f.corto.El} se va ${RUMBO(x.az)}.` : "";
      pon(x.h, `${entrada ? `${entrada} ` : ""}${x.f.leyenda}`, x, { figura: x.f.i });
    }

    // La luz, el alba
    const tierra = OC.horizonte(cielo);
    pon(27.1 + dado.r() * 0.6, dado.elige(LUZ)(cielo.nombre), { az: tierra.luz.a, alt: 14 * G }, { luz: true });
    const sol = (año + cielo.desde) % 1, mañana = sol < 0.23 || sol > 0.77 ? "un pelo más a la izquierda" : sol > 0.27 && sol < 0.73 ? "un pelo más a la derecha" : "por el mismo sitio";
    pon(28.95, `Se borran las pequeñas, luego las medianas y al final las que tienen nombre. ${ACABA[cielo.pueblo]} Mañana ${cielo.soles.length > 1 ? "los soles saldrán" : "el sol saldrá"} ${mañana}.`, { az: Math.PI / 2, alt: 14 * G }, { fin: true });

    pasos.sort((a, b) => a.hora - b.hora);
    for (const p of pasos) p.lee = Math.max(4200, 1900 + p.texto.length * 58);
    return pasos;
  };
})(globalThis.OC ??= {});
