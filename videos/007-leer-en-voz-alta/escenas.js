// Vídeo 007 — Leer en voz alta (efecto de producción). Estilo A, serie «Dos personas, un hábito».
// Zona de dibujo: x 40–910, y 560–1500.

const PX = 40, PY = 560, PW = 870, PH = 940;
const IZQ = { x: 40, w: 425, c: 252 }, DER = { x: 485, w: 425, c: 697 };
const ent = u => eout(prog(u, 0, .35));
const sc = k => f(Math.max(.001, k) * 100) / 100;
const SUB = '#FFE066';
function clip(id, x, y, w, h) { return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="34"/></clipPath>`; }
function separador() { return `<line x1="475" y1="${PY + 30}" x2="475" y2="${PY + PH - 30}" stroke="${C.tinta}" stroke-width="6" stroke-dasharray="18 14"/>`; }
function libro(x, y, s = 1) {
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})" stroke="${C.tinta}" stroke-width="6" stroke-linejoin="round"><path d="M0 0 L-110 -20 V60 L0 80 Z" fill="${C.blanco}"/><path d="M0 0 L110 -20 V60 L0 80 Z" fill="${C.blanco}"/><path d="M-90 5 l70 12 M-90 25 l70 12 M20 17 l70 -12 M20 37 l70 -12" stroke-width="4"/></g>`;
}
function ondas(x, y, k, u, dir = 1) {
  if (k <= 0) return ''; let s = '';
  for (let i = 0; i < 3; i++) { const ph = (u * 1.6 + i / 3) % 1; s += `<path d="M${f(x + dir * (20 + ph * 60))} ${f(y - 30 - ph * 20)} q${f(dir * 18)} ${f(30 + ph * 20)} 0 ${f(60 + ph * 40)}" fill="none" stroke="${C.tinta}" stroke-width="6" stroke-linecap="round" opacity="${f(k * (1 - ph) * 100) / 100}"/>`; }
  return s;
}
function cerebroA(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})" stroke="${C.tinta}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M-62 10 C-80 -30 -50 -70 -10 -62 C10 -84 60 -70 62 -36 C84 -20 76 22 50 30 C40 56 -10 60 -24 40 C-50 50 -72 34 -62 10 Z" fill="#F7C6C0"/><path d="M-30 -30 q14 10 4 26 M12 -46 q-6 18 10 26 M30 0 q-20 6 -14 26 M-40 14 q16 -8 26 6" fill="none" stroke-width="5"/></g>`;
}
function barraMemoria(x, y, h, k, color) {
  return `<rect x="${x - 28}" y="${y - h}" width="56" height="${h}" rx="14" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="6"/><rect x="${x - 22}" y="${f(y - 6 - (h - 12) * clamp(k))}" width="44" height="${f((h - 12) * clamp(k))}" rx="10" fill="${color}"/>`;
}
function icono(tipo, x, y, s, k) {
  if (k <= 0) return '';
  let d = '';
  if (tipo === 'ojo') d = `<path d="M-70 0 Q0 -60 70 0 Q0 60 -70 0 Z" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="7"/><circle r="24" fill="${C.tinta}"/>`;
  if (tipo === 'boca') d = `<path d="M-60 -10 Q0 -40 60 -10 Q0 60 -60 -10 Z" fill="${C.rojo}" stroke="${C.tinta}" stroke-width="7"/><path d="M-40 -6 Q0 -20 40 -6" stroke="${C.blanco}" stroke-width="8" fill="none"/>`;
  if (tipo === 'oreja') d = `<path d="M-30 50 C-60 20 -50 -60 0 -60 C50 -60 60 0 30 20 C10 34 20 60 -10 60 Z" fill="${'#F6DCC4'}" stroke="${C.tinta}" stroke-width="7"/><path d="M-8 -20 C20 -24 26 6 6 12" fill="none" stroke="${C.tinta}" stroke-width="6"/>`;
  return `<g transform="translate(${x},${y}) scale(${sc(k * s)})">${d}</g>`;
}
function pagina(x, y, w, n, marcadas, k = 1) {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${n * 70 + 60}" rx="14" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="7"/>`;
  for (let i = 0; i < n; i++) { const yy = y + 50 + i * 70, wl = w - 80 - (i % 3) * 60; if (marcadas.includes(i)) s += `<rect x="${x + 30}" y="${yy - 20}" width="${f(wl * k + 20)}" height="40" rx="8" fill="${SUB}" opacity=".9"/>`; s += linea(x + 40, yy, x + 40 + wl, yy, { w: 10, c: C.grisM }); }
  return s;
}
function subrayador(x, y, ang = -30) { return `<g transform="translate(${f(x)},${f(y)}) rotate(${ang})" stroke="${C.tinta}" stroke-width="6" stroke-linejoin="round"><rect x="-26" y="-200" width="52" height="170" rx="10" fill="${C.acento}"/><path d="M-26 -30 h52 l-10 40 h-32 Z" fill="${SUB}"/></g>`; }

const ESCENAS = {
  // 1 · Dos estudian lo mismo; uno en voz alta recuerda más.
  s1(u, T, tc) {
    const tVA = tc('voz alta'), tMa = tc('de *más*'.replace(/\*/g, '')), tLi = tc('libro'), tRa = tc('rato'), tMe = tc('misma *mesa*'.replace(/\*/g, ''));
    let s = `<defs>${clip('ci', IZQ.x, PY, IZQ.w, PH)}${clip('cd', DER.x, PY, DER.w, PH)}</defs>`;
    const km = eout(prog(T, tMa - .3, tMa + .8));
    for (const [P, id, alto] of [[IZQ, 'ci', true], [DER, 'cd', false]]) {
      s += `<g clip-path="url(#${id})">${panel(P.x, PY, P.w, PH, alto ? '#EFE8D6' : '#E2DFD9')}${linea(P.x, 1430, P.x + P.w, 1430, { w: 7 })}`;
      s += `<rect x="${P.c - 150}" y="1250" width="300" height="20" fill="${C.grisM}" stroke="${C.tinta}" stroke-width="6"/>`;
      s += monigote({ x: P.c - 40, y: 1430, s: .85, angD: 60, cara: alto ? 'feliz' : null });
      s += libro(P.c + 70, 1120, .8);
      if (alto && T > tVA - .3) s += ondas(P.c - 10, 960, pop(T, tVA - .2), u);
      s += barraMemoria(P.x + P.w - 60, 1000, 300, (alto ? .85 : .45) * km, alto ? C.acento : C.grisM) + txt('memoria', P.x + P.w - 60, 1040, { size: 26, w: 600, fill: C.gris });
      s += '</g>';
    }
    s += separador();
    s += etiquetaCaja('EN VOZ ALTA', IZQ.c, 650, { size: 40 }) + etiquetaCaja('EN SILENCIO', DER.c, 650, { size: 40, fill: C.grisC });
    if (T > tLi - .1) s += etiquetaCaja('mismo libro · mismo rato · misma mesa', 475, 1475, { size: 32, fill: C.blanco, k: pop(T, tLi) });
    return `<g opacity="${ent(u + 1)}">${s}</g>`;
  },

  // 2 · Huella extra: ves, pronuncias, te oyes → «esto lo dije yo».
  s2(u, T, tc) {
    const tPr = tc('producción'), tHu = tc('huella extra'), tVe = tc('lo *ves*'.replace(/\*/g, '')), tPn = tc('pronuncias'), tOy = tc('te *oyes*'.replace(/\*/g, '')), tPi = tc('pista'), tDY = tc('esto lo dije yo');
    let s = panel(PX, PY, PW, PH);
    const f2 = eio(prog(T, tVe - .4, tVe));
    if (f2 < 1) {
      let a = etiquetaCaja('EFECTO DE PRODUCCIÓN', 475, 700, { size: 48, k: pop(T, tPr - .1) });
      a += cerebroA(475, 1100, 3.2);
      if (T > tHu - .2) { const k = pop(T, tHu - .1); a += `<g transform="translate(560,1060) rotate(-20) scale(${sc(k)})"><ellipse rx="34" ry="48" fill="${C.acento}" stroke="${C.tinta}" stroke-width="6"/><circle cx="-20" cy="-62" r="10" fill="${C.acento}" stroke="${C.tinta}" stroke-width="4"/><circle cx="2" cy="-70" r="10" fill="${C.acento}" stroke="${C.tinta}" stroke-width="4"/><circle cx="24" cy="-62" r="10" fill="${C.acento}" stroke="${C.tinta}" stroke-width="4"/></g>`; }
      s += `<g opacity="${f(clamp(1 - f2) * 100) / 100}">${a}</g>`;
    }
    if (f2 > 0) {
      let b = '';
      b += icono('ojo', 200, 860, 1.2, pop(T, tVe - .1)) + icono('boca', 475, 860, 1.2, pop(T, tPn - .1)) + icono('oreja', 750, 860, 1.2, pop(T, tOy - .1));
      b += txt('ves', 200, 980, { size: 40, w: 600, op: pop(T, tVe) }) + txt('pronuncias', 475, 980, { size: 40, w: 600, op: pop(T, tPn) }) + txt('te oyes', 750, 980, { size: 40, w: 600, op: pop(T, tOy) });
      if (T > tPi - .2) { const k = eout(prog(T, tPi - .2, tPi + .4)); b += flecha(200, 1010, lerp(200, 440, k), lerp(1010, 1180, k), { w: 6, h: 18, op: k }) + flecha(475, 1010, 475, lerp(1010, 1160, k), { w: 6, h: 18, op: k }) + flecha(750, 1010, lerp(750, 510, k), lerp(1010, 1180, k), { w: 6, h: 18, op: k }); b += cerebroA(475, 1260, 1.5 * pop(T, tPi - .1)); }
      if (T > tDY - .1) b += bocadillo(475, 1430, 440, 100, txt('¡Esto lo dije yo!', 0, 16, { size: 46, w: 700 }), { k: pop(T, tDY) });
      s += `<g opacity="${f(f2 * 100) / 100}">${b}</g>`;
    }
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 3 · 2017, Canadá: cuatro formas de estudiar, de peor a mejor.
  s3(u, T, tc) {
    const t17 = tc('2017'), tCa = tc('Canadá'), t4 = tc('4 formas'), tSi = tc('silencio'), tOP = tc('otra persona'), tGr = tc('grabado'), tVA = tc('leerlo tú');
    let s = panel(PX, PY, PW, PH);
    if (T > t17 - .1) s += etiquetaCaja('2017 · CANADÁ', 475, 680, { size: 46, k: pop(T, t17) });
    const barras = [['silencio', .35, tSi, '🤫'], ['otra persona', .5, tOP, '👂'], ['tu grabación', .78, tGr, '📼'], ['voz alta', .9, tVA, '🗣️']];
    s += linea(90, 1380, 860, 1380, { w: 6 });
    barras.forEach(([lab, v, t, em], i) => {
      const x = 180 + i * 195, k = eout(prog(T, t - .2, t + .6)), h = 520 * v * k;
      if (k <= 0) s += `<rect x="${x - 70}" y="${1380 - 200}" width="140" height="200" rx="14" fill="none" stroke="${C.grisM}" stroke-width="6" stroke-dasharray="14 10"/>` + txt('?', x, 1310, { size: 90, w: 700, fill: C.grisM, op: ent(u) });
      s += `<rect x="${x - 70}" y="${f(1380 - h)}" width="140" height="${f(h)}" rx="14" fill="${i === 3 ? C.acento : C.grisC}" stroke="${C.tinta}" stroke-width="6" opacity="${k > 0 ? 1 : 0}"/>`;
      if (k > 0) s += `<text x="${x}" y="${f(1380 - h - 24)}" font-size="60" text-anchor="middle">${em}</text>` + txt(lab, x, 1440, { size: 30, w: 600, op: k });
    });
    if (T > tVA + .3) s += etiquetaCaja('¡LA MEJOR!', 765, 760, { size: 40, k: pop(T, tVA + .3), rot: 6 });
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 4 · Trampa: como un subrayador. Si todo destaca, nada destaca. Y escribir/teclear/labios también.
  s4(u, T, tc) {
    const tTr = tc('trampa'), tSu = tc('subrayador'), tUna = tc('si subrayas una'), tTo = tc('Si lo subrayas'), tDe = tc('desaparecía'), tGr = tc('gritar'), tEs = tc('escribirlo'), tTe = tc('teclearlo'), tLa = tc('labios');
    let s = panel(PX, PY, PW, PH);
    const f3 = eio(prog(T, tGr - .4, tGr));
    if (f3 < 1) {
      let a = '';
      const todo = T > tTo - .1;
      const marc = todo ? [0, 1, 2, 3, 4, 5, 6] : (T > tUna - .1 ? [3] : []);
      const k = todo ? eout(prog(T, tTo, tTo + .8)) : eout(prog(T, tUna, tUna + .5));
      a += pagina(150, 700, 560, 7, marc, k);
      a += subrayador(lerp(260, 640, k), todo ? lerp(770, 1170, k) : 940, -30);
      if (T > tTr - .1 && T < tSu) a += sello(475, 1300, 'TRAMPA', prog(T, tTr, tTr + .25), C.rojo, -6);
      if (T > tUna + .3 && !todo) a += etiquetaCaja('¡destaca!', 780, 900, { size: 40, k: pop(T, tUna + .3) });
      if (todo && T > tTo + .6) a += etiquetaCaja('nada destaca', 475, 1340, { size: 46, k: pop(T, tTo + .6), fill: C.grisC });
      if (T > tDe - .2) a += sello(475, 1200, 'VENTAJA: 0', prog(T, tDe - .1, tDe + .2), C.tinta, -5);
      s += `<g opacity="${f(clamp(1 - f3) * 100) / 100}">${a}</g>`;
    }
    if (f3 > 0) {
      let b = '';
      b += g(`<rect x="-40" y="-150" width="80" height="230" rx="10" fill="${C.acento}" stroke="${C.tinta}" stroke-width="6"/><path d="M-40 80 L0 140 L40 80 Z" fill="${'#E9CFA0'}" stroke="${C.tinta}" stroke-width="6"/>`, `translate(200,1050) rotate(20) scale(${sc(pop(T, tEs - .1))})`);
      b += g(`<rect x="-130" y="-70" width="260" height="140" rx="16" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="6"/>` + [0, 1, 2].map(r => [0, 1, 2, 3, 4].map(c => `<rect x="${-110 + c * 45}" y="${-50 + r * 40}" width="36" height="30" rx="6" fill="${C.grisC}" stroke="${C.tinta}" stroke-width="3"/>`).join('')).join(''), `translate(475,1060) scale(${sc(pop(T, tTe - .1))})`);
      b += icono('boca', 760, 1060, 1.4, pop(T, tLa - .1));
      if (T > tGr - .1) b += etiquetaCaja('¡GRITAR!', 475, 780, { size: 64, k: pop(T, tGr), fill: C.grisC }) + linea(300, 740, 650, 830, { c: C.rojo, w: 14 });
      b += txt('también ayuda', 475, 1300, { size: 52, w: 700, op: pop(T, tLa + .3) });
      s += `<g opacity="${f(f3 * 100) / 100}">${b}</g>`;
    }
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 5 · Lee en voz alta solo lo importante. Y tu voz vale más que la de otros. Cierre.
  s5(u, T, tc, esc) {
    const tIm = tc('importante'), tDe = tc('último detalle'), tTV = tc('tu voz'), tFin = esc.b - 1.3;
    let s = panel(PX, PY, PW, PH);
    const f2 = eio(prog(T, tDe - .3, tDe + .1));
    if (f2 < 1) s += `<g opacity="${f((1 - f2) * 100) / 100}">${pagina(150, 720, 560, 6, [2], eout(prog(T, tIm - .4, tIm + .3)))}${monigote({ x: 780, y: 1440, s: .75, cara: 'feliz', angD: 50 })}${ondas(800, 1080, pop(T, tIm), u, -1)}</g>`;
    if (f2 > 0) {
      let b = monigote({ x: 300, y: 1440, s: 1.1, cara: 'feliz' }) + ondas(320, 1000, 1, u);
      b += icono('oreja', 300, 860, .9, 1);
      if (T > tTV - .1) b += `<text x="300" y="760" font-size="110" text-anchor="middle" opacity="${pop(T, tTV)}">💛</text>`;
      b += monigote({ x: 700, y: 1440, s: .9, cara: 'duda', op: .6 }) + ondas(720, 1040, .5, u);
      b += etiquetaCaja('TU VOZ', 300, 1490, { size: 40, k: pop(T, tTV) }) + etiquetaCaja('LA DE OTRO', 700, 1490, { size: 36, fill: C.grisC });
      s += `<g opacity="${f(f2 * 100) / 100}">${b}</g>`;
    }
    s += tarjetaFinal(prog(T, tFin, tFin + .4));
    return { svg: `<g opacity="${ent(u)}">${s}</g>`, sinSubs: T > tFin + .2 };
  },
};

ESCENAS.portada = function () {
  let s = `<defs>${clip('pi', IZQ.x, 640, IZQ.w, 860)}${clip('pd', DER.x, 640, DER.w, 860)}</defs>`;
  for (const [P, id, alto] of [[IZQ, 'pi', true], [DER, 'pd', false]]) {
    s += `<g clip-path="url(#${id})">${panel(P.x, 640, P.w, 860, alto ? '#EFE8D6' : '#E2DFD9')}${linea(P.x, 1430, P.x + P.w, 1430, { w: 7 })}<rect x="${P.c - 150}" y="1250" width="300" height="20" fill="${C.grisM}" stroke="${C.tinta}" stroke-width="6"/>${monigote({ x: P.c - 40, y: 1430, s: .85, angD: 60, cara: alto ? 'feliz' : 'duda' })}${libro(P.c + 70, 1120, .8)}${alto ? ondas(P.c - 10, 960, 1, .2) : ''}${barraMemoria(P.x + P.w - 60, 1000, 300, alto ? .85 : .45, alto ? C.acento : C.grisM)}</g>`;
  }
  s += separador() + txt('¿Quién se acuerda', CX, 330, { size: 88, w: 700 }) + etiquetaCaja('DE MÁS?', CX, 450, { size: 100, rot: -3 });
  return { svg: s, sinSubs: true };
};

function SFX(tc, TI, tramos) {
  const e = [], add = (t, tipo, vol = 1) => e.push({ t: +t.toFixed(3), tipo, vol });
  tramos.slice(1).forEach(x => add(x.a + .02, 'whoosh', .5));
  add(tc('voz alta'), 'pop', .5); add(tc('de más'), 'estira', .6); add(tc('libro'), 'tic', .5);
  add(tc('producción'), 'pop', .6); add(tc('huella extra'), 'brillo', .6); add(tc('lo ves'), 'pop', .5); add(tc('pronuncias'), 'pop', .5); add(tc('te oyes'), 'pop', .5); add(tc('esto lo dije yo'), 'ding', .6);
  add(tc('2017'), 'golpe', .5); add(tc('silencio'), 'tic', .6); add(tc('otra persona'), 'tic', .6); add(tc('grabado'), 'tic', .6); add(tc('leerlo tú'), 'brillo', .8);
  add(tc('trampa'), 'sello', .8); add(tc('si subrayas una'), 'lapiz', .5); add(tc('Si lo subrayas'), 'lapiz', .6); add(tc('desaparecía'), 'sello', .8);
  add(tc('escribirlo'), 'pop', .5); add(tc('teclearlo'), 'pop', .5); add(tc('labios'), 'pop', .5);
  add(tc('importante'), 'lapiz', .5); add(tc('tu voz'), 'brillo', .6);
  add(tramos[tramos.length - 1].b - 1.3, 'cierre', .8);
  return e.sort((a, b) => a.t - b.t);
}
if (typeof module !== 'undefined') module.exports = { ESCENAS, SFX };
