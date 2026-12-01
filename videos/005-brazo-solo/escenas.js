// Vídeo 005 — Tu brazo se va a levantar solo (fenómeno de Kohnstamm). Estilo A, serie «Dos personas, un hábito».
// Zona de dibujo: x 40–910, y 560–1500.

const PX = 40, PY = 560, PW = 870, PH = 940;
const IZQ = { x: 40, w: 425, c: 252 }, DER = { x: 485, w: 425, c: 697 };
const ent = u => eout(prog(u, 0, .35));
const sc = k => f(Math.max(.001, k) * 100) / 100;
function clip(id, x, y, w, h) { return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="34"/></clipPath>`; }
function separador() { return `<line x1="475" y1="${PY + 30}" x2="475" y2="${PY + PH - 30}" stroke="${C.tinta}" stroke-width="6" stroke-dasharray="18 14"/>`; }
function marco(x1, x2, ytop, ybot) {   // marco de puerta
  return `<g fill="${C.grisC}" stroke="${C.tinta}" stroke-width="8" stroke-linejoin="round"><rect x="${x1 - 40}" y="${ytop}" width="40" height="${ybot - ytop}"/><rect x="${x2}" y="${ytop}" width="40" height="${ybot - ytop}"/><rect x="${x1 - 40}" y="${ytop - 40}" width="${x2 - x1 + 80}" height="40"/></g>`;
}
function globo(x, y, k, u) {   // globo atado a (x, y)
  if (k <= 0) return '';
  const gx = x + 30 * Math.sin(u * 1.3), gy = y - 230 * k;
  return `<path d="M${f(x)} ${f(y)} Q${f(x + 20)} ${f((y + gy) / 2)} ${f(gx)} ${f(gy + 60)}" fill="none" stroke="${C.tinta}" stroke-width="4"/><ellipse cx="${f(gx)}" cy="${f(gy)}" rx="${f(52 * k)}" ry="${f(62 * k)}" fill="${C.rojo}" stroke="${C.tinta}" stroke-width="6"/><path d="M${f(gx - 16)} ${f(gy - 30)} q8 -12 20 -14" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>`;
}
function reloj(x, y, r, k, n) {   // temporizador circular con número
  const a = 2 * Math.PI * clamp(k), x2 = x + r * Math.sin(a), y2 = y - r * Math.cos(a);
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="8"/>` + (k > 0 ? `<path d="M${x} ${y} L${x} ${y - r} A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${f(x2)} ${f(y2)} Z" fill="${C.acento}"/>` : '') + `<circle cx="${x}" cy="${y}" r="${r * .62}" fill="${C.blanco}"/>` + txt(n, x, y + r * .22, { size: r * .62, w: 700 });
}
function cerebroA(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})" stroke="${C.tinta}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M-62 10 C-80 -30 -50 -70 -10 -62 C10 -84 60 -70 62 -36 C84 -20 76 22 50 30 C40 56 -10 60 -24 40 C-50 50 -72 34 -62 10 Z" fill="#F7C6C0"/><path d="M-30 -30 q14 10 4 26 M12 -46 q-6 18 10 26 M30 0 q-20 6 -14 26 M-40 14 q16 -8 26 6" fill="none" stroke-width="5"/></g>`;
}

const ESCENAS = {
  // 1 · Gancho: el que empujó levanta el brazo solo; el otro, nada.
  s1(u, T, tc) {
    const tB = tc('no ha empujado');
    let s = `<defs>${clip('ci', IZQ.x, PY, IZQ.w, PH)}${clip('cd', DER.x, PY, DER.w, PH)}</defs>`;
    const sube = eio(prog(u, .3, 2.6));
    s += `<g clip-path="url(#ci)">${panel(IZQ.x, PY, IZQ.w, PH, '#EFE8D6')}${linea(IZQ.x, 1430, IZQ.x + IZQ.w, 1430, { w: 7 })}`;
    s += monigote({ x: IZQ.c - 30, y: 1430, s: 1.05, angD: lerp(15, 95, sube), cara: sube > .5 ? 'sorpresa' : null });
    s += globo(IZQ.c - 30 + 112 * 1.05 * Math.sin(rad(lerp(15, 95, sube))), 1430 - (130 + 132 - 22) * 1.05 + 112 * 1.05 * Math.cos(rad(lerp(15, 95, sube))), clamp(sube * 1.3) * .8, u);
    s += '</g>';
    s += `<g clip-path="url(#cd)">${panel(DER.x, PY, DER.w, PH, '#E2DFD9')}${linea(DER.x, 1430, DER.x + DER.w, 1430, { w: 7 })}${monigote({ x: DER.c, y: 1430, s: 1.05, cara: T > tB ? 'duda' : null })}</g>`;
    s += separador();
    s += etiquetaCaja('EMPUJÓ 30 s', IZQ.c, 650, { size: 40 }) + etiquetaCaja('NO EMPUJÓ', DER.c, 650, { size: 40, fill: C.grisC });
    return `<g opacity="${ent(u + 1)}">${s}</g>`;
  },

  // 2 · Instrucciones: empuja el marco 30 s, sal, y el brazo sube solo.
  s2(u, T, tc) {
    const tPu = tc('puerta'), tDo = tc('dorso'), tFu = tc('Fuerte'), t30 = tc('30 segundos'), tSal = tc('Ahora *sal*'.replace(/\*/g, '')), tMi = tc('y *mira*'.replace(/\*/g, '')), tSu = tc('Sube'), tGl = tc('globo'), tPr = tc('primera'), tMa = tc('más de rato');
    let s = panel(PX, PY, PW, PH);
    s += linea(PX + 40, 1440, PX + PW - 40, 1440, { w: 7 });
    s += marco(250, 690, 740, 1440);
    // fases: empujar (hasta tSal), salir (tSal..tMi), subir (desde tMi)
    const sale = eio(prog(T, tSal, tSal + .9));
    const x = lerp(582, 770, sale);
    const empuja = T < tSal + .1;
    const sube = eio(prog(T, tMi + .2, tSu + 1.4));
    const ang = empuja ? 88 : lerp(12, 100, sube);
    s += monigote({ x, y: 1440, s: 1.1, angD: ang, cara: sube > .4 ? 'sorpresa' : (empuja && T > tFu ? 'duda' : null), relleno: C.papel });
    if (empuja && T > tDo - .2) {
      const k = pop(T, tDo - .1);
      for (let i = 0; i < 3; i++) s += flecha(640, 1140 + i * 30, 682 + 6 * Math.abs(Math.sin(u * 20)), 1140 + i * 30, { w: 7, h: 18, c: C.rojo, op: k });
    }
    if (T > t30 - .2 && T < tSal + .4) { const k = prog(T, t30 - .1, tSal - .1); s += g(reloj(0, 0, 90, k, String(Math.round(k * 30))), `translate(160,${700}) scale(${sc(pop(T, t30 - .2))})`); }
    if (T > tSu - .3) s += globo(x + 112 * 1.1 * Math.sin(rad(ang)), 1440 - 240 * 1.1 + 112 * 1.1 * Math.cos(rad(ang)), pop(T, tGl - .1) * .9, u);
    if (T > tSu && T < tPr - .1) for (let i = 0; i < 3; i++) s += flecha(x + 200, 1250 - i * 30, x + 200, 1180 - i * 30, { w: 6, h: 16, op: .5 + .5 * Math.sin(u * 6 + i) });
    if (T > tPr - .1) s += etiquetaCaja('¿no sube? → empuja más', 475, 680, { k: pop(T, tMa - .2), size: 40 });
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 3 · Nombre: fenómeno de Kohnstamm (1915).
  s3(u, T, tc) {
    const tK = tc('Kohnstamm'), tN = tc('neurólogo'), t15 = tc('1915');
    let s = panel(PX, PY, PW, PH);
    let c = `<rect x="-320" y="-200" width="640" height="400" rx="20" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="8"/>` + txt('FENÓMENO DE', 0, -110, { size: 46, w: 600 }) + txt('KOHNSTAMM', 0, -30, { size: 86, w: 700 });
    if (T > t15 - .1) c += etiquetaCaja('1915', 0, 100, { k: pop(T, t15), size: 64, rot: -3 });
    s += g(c, `translate(475,880) scale(${sc(pop(u, .1))}) rotate(-2)`);
    if (T > tN - .2) { s += monigote({ x: 300, y: 1450, s: .85, brazos: 'senalar', mira: 1, cara: 'feliz', op: pop(T, tN - .1) }); s += `<circle cx="318" cy="1112" r="17" fill="none" stroke="${C.tinta}" stroke-width="5" opacity="${pop(T, tN)}"/>`; s += txt('neurólogo alemán', 640, 1330, { size: 42, w: 600, fill: C.gris, op: pop(T, tN + .1) }); }
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 4 · Tú paras, el músculo sigue.
  s4(u, T, tc) {
    const tEm = tc('empujando'), tPC = tc('por su cuenta'), tPa = tc('ya hayas parado');
    let s = panel(PX, PY, PW, PH);
    // izquierda: cerebro con interruptor
    s += cerebroA(250, 900, 1.6);
    const off = T > tPa - .3;
    s += `<g transform="translate(250,1120)"><rect x="-80" y="-40" width="160" height="80" rx="40" fill="${off ? C.grisC : C.acento}" stroke="${C.tinta}" stroke-width="7"/><circle cx="${off ? -38 : 38}" cy="0" r="30" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="6"/></g>` + txt(off ? 'TÚ: PARAS' : 'TÚ: EMPUJAS', 250, 1220, { size: 40, w: 700 });
    // derecha: brazo con músculo que sigue tirando
    const pulso = .5 + .5 * Math.sin(u * 7);
    s += `<g transform="translate(680,1000)"><path d="M-60 -200 Q-110 0 -60 260 H60 Q110 0 60 -200 Z" fill="${C.papel}" stroke="${C.tinta}" stroke-width="8"/><ellipse cx="0" cy="-20" rx="${f(48 + 10 * pulso * (T > tEm ? 1 : 0))}" ry="120" fill="${C.rojo}" opacity=".85" stroke="${C.tinta}" stroke-width="6"/></g>`;
    if (T > tPC - .1) { for (let i = 0; i < 3; i++) s += `<path d="M${770 + i * 14} ${930 + i * 50} l26 -14" stroke="${C.tinta}" stroke-width="6" stroke-linecap="round" opacity="${f((.4 + .6 * pulso) * 100) / 100}"/>`; s += etiquetaCaja('SIGUE', 680, 1380, { k: pop(T, tPC), size: 50 }); }
    s += linea(475, 700, 475, 1420, { w: 5, dash: '14 12' });
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 5 · Analogía: bajar del barco y seguir notando el balanceo.
  s5(u, T, tc) {
    const tBa = tc('barco'), tBl = tc('balanceo');
    let s = panel(PX, PY, PW, PH);
    s += `<path d="M40 1250 q60 -30 120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 V1500 H40 Z" fill="#BFD9F2" stroke="${C.tinta}" stroke-width="6"/>`;
    const bob = 18 * Math.sin(u * 2.2);
    s += `<g transform="translate(250,${f(1230 + bob)}) rotate(${f(4 * Math.sin(u * 2.2))})"><path d="M-180 0 H180 L130 80 H-130 Z" fill="${C.acento}" stroke="${C.tinta}" stroke-width="8"/><line x1="0" y1="0" x2="0" y2="-260" stroke="${C.tinta}" stroke-width="8"/><path d="M0 -250 L120 -60 H0 Z" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="7"/></g>`;
    s += `<rect x="500" y="1200" width="410" height="300" fill="${C.grisC}" stroke="${C.tinta}" stroke-width="7"/>`;
    const sw = T > tBl - .2 ? 7 * Math.sin(u * 2.2) : 0;
    s += monigote({ x: 700, y: 1200, s: 1.0, rot: sw, cara: T > tBl ? 'duda' : 'feliz' });
    if (T > tBl - .2) for (let i = 0; i < 2; i++) s += `<path d="M${600 + i * 200} ${800} q20 -20 40 0 t40 0" fill="none" stroke="${C.tinta}" stroke-width="6" stroke-linecap="round" opacity="${pop(T, tBl)}"/>`;
    if (T > tBa - .1) s += etiquetaCaja('TIERRA FIRME', 705, 1460, { k: pop(T, tBa + .3), size: 38, fill: C.blanco });
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 6 · Se siente ligero: el cerebro no dio la orden.
  s6(u, T, tc) {
    const tLi = tc('ligero'), tCe = tc('Tu *cerebro*'.replace(/\*/g, '')), tOr = tc('no ha dado'), tHT = tc('haces tú');
    let s = panel(PX, PY, PW, PH);
    s += linea(PX + 40, 1440, PX + PW - 40, 1440, { w: 7 });
    const ang = 95 + 6 * Math.sin(u * 1.5);
    s += monigote({ x: 330, y: 1440, s: 1.15, angD: ang, cara: 'sorpresa' });
    const hx = 330 + 112 * 1.15 * Math.sin(rad(ang)), hy = 1440 - 240 * 1.15 + 112 * 1.15 * Math.cos(rad(ang));
    if (T > tLi - .2) { const k = pop(T, tLi); s += `<g transform="translate(${f(hx + 60)},${f(hy - 90 - 10 * Math.sin(u * 2))}) rotate(-30) scale(${sc(k)})"><path d="M0 -70 Q40 0 0 70 Q-40 0 0 -70 Z" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="6"/><line x1="0" y1="-60" x2="0" y2="90" stroke="${C.tinta}" stroke-width="5"/></g>`; }
    if (T > tCe - .2) {
      s += cerebroA(700, 820, 1.4 * pop(T, tCe - .1));
      if (T > tOr - .1) s += g(`<rect x="-80" y="-50" width="160" height="100" rx="8" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="6"/><path d="M-80 -50 L0 10 L80 -50" fill="none" stroke="${C.tinta}" stroke-width="6"/>` + linea(-100, -70, 100, 70, { c: C.rojo, w: 12 }), `translate(700,1050) scale(${sc(pop(T, tOr))})`);
    }
    if (T > tHT - .1) s += bocadillo(700, 1270, 360, 110, txt('¿Esto lo hago yo?', 0, 16, { size: 42, w: 700 }), { k: pop(T, tHT) });
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 7 · Si intentas bajarlo, algo empuja. Todavía se discute por qué.
  s7(u, T, tc) {
    const tBa = tc('bajarlo'), tEm = tc('empujara'), tDi = tc('discute');
    let s = panel(PX, PY, PW, PH);
    s += linea(PX + 40, 1440, PX + PW - 40, 1440, { w: 7 });
    const lucha = T > tBa ? 6 * Math.sin(u * 14) : 0;
    s += monigote({ x: 420, y: 1440, s: 1.2, angD: 80 + lucha, angI: -55, cara: 'duda' });
    if (T > tBa - .1) s += flecha(620, 1000, 620, 1110, { w: 10, h: 26, c: C.tinta, op: pop(T, tBa) });
    if (T > tEm - .1) for (let i = 0; i < 3; i++) s += flecha(680 + i * 40, 1150, 680 + i * 40, 1000 - 20 * Math.sin(u * 8 + i), { w: 8, h: 22, c: C.rojo, op: pop(T, tEm) });
    if (T > tDi - .2) s += sello(475, 760, 'MISTERIO', prog(T, tDi - .1, tDi + .2), C.tinta, -6);
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 8 · Llamada a comentar y cierre.
  s8(u, T, tc, esc) {
    const tFin = esc.b - 1.2;
    let s = panel(PX, PY, PW, PH);
    s += monigote({ x: 300, y: 1440, s: 1.1, angD: 100 + 5 * Math.sin(u * 2), cara: 'feliz' }) + globo(300 + 112 * 1.1, 1440 - 240 * 1.1 - 10, .9, u);
    s += bocadillo(650, 1000, 400, 220, txt('💬', 0, 20, { size: 110 }), { k: pop(u, .2) });
    s += tarjetaFinal(prog(T, tFin, tFin + .4));
    return { svg: `<g opacity="${ent(u)}">${s}</g>`, sinSubs: T > tFin + .2 };
  },
};

ESCENAS.portada = function () {
  let s = `<defs>${clip('pi', IZQ.x, 640, IZQ.w, 860)}${clip('pd', DER.x, 640, DER.w, 860)}</defs>`;
  s += `<g clip-path="url(#pi)">${panel(IZQ.x, 640, IZQ.w, 860, '#EFE8D6')}${linea(IZQ.x, 1430, IZQ.x + IZQ.w, 1430, { w: 7 })}${monigote({ x: IZQ.c - 30, y: 1430, s: 1.05, angD: 100, cara: 'sorpresa' })}${globo(IZQ.c - 30 + 116, 1430 - 252 - 20, .8, 0)}</g>`;
  s += `<g clip-path="url(#pd)">${panel(DER.x, 640, DER.w, 860, '#E2DFD9')}${linea(DER.x, 1430, DER.x + DER.w, 1430, { w: 7 })}${monigote({ x: DER.c, y: 1430, s: 1.05, cara: 'duda' })}</g>` + separador();
  s += txt('Tu brazo se va a', CX, 330, { size: 90, w: 700 }) + etiquetaCaja('LEVANTAR SOLO', CX, 450, { size: 96, rot: -3 });
  return { svg: s, sinSubs: true };
};

function SFX(tc, TI, tramos) {
  const e = [], add = (t, tipo, vol = 1) => e.push({ t: +t.toFixed(3), tipo, vol });
  tramos.slice(1).forEach(x => add(x.a + .02, 'whoosh', .5));
  add(.3, 'estira', .6); add(tc('no ha empujado'), 'tic', .6);
  add(tc('dorso'), 'golpe', .5); add(tc('30 segundos'), 'contador', .6); add(tc('Ahora sal'), 'whoosh', .5); add(tc('Sube'), 'estira', .7); add(tc('globo'), 'pop', .7); add(tc('más de rato'), 'pop', .5);
  add(tc('Kohnstamm'), 'golpe', .6); add(tc('1915'), 'pop', .6);
  add(tc('ya hayas parado'), 'tic', .8); add(tc('por su cuenta'), 'pop', .6);
  add(tc('barco'), 'whoosh', .4); add(tc('balanceo'), 'estira', .4);
  add(tc('ligero'), 'brillo', .6); add(tc('no ha dado'), 'tic', .6); add(tc('haces tú'), 'pop', .7);
  add(tc('bajarlo'), 'golpe', .5); add(tc('empujara'), 'estira', .5); add(tc('discute'), 'sello', .9);
  add(tramos[tramos.length - 1].b - 1.2, 'cierre', .8);
  return e.sort((a, b) => a.t - b.t);
}
if (typeof module !== 'undefined') module.exports = { ESCENAS, SFX };
