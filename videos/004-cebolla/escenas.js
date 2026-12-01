// Vídeo 004 — ¿Por qué la cebolla te hace llorar? Estilo C (plano técnico), serie «Por dentro».
// Zona de dibujo: x 40–910, y 560–1500. Subtítulos arriba (modo oscuro).

const OSC = svg => ({ svg, oscuro: true, fondo: P.fondo });
const ent = u => eout(prog(u, 0, .35));
const CEB = '#E9C9A0', CEB2 = '#D9A86C', LUZ = '#B8FF6A';
const sc = k => f(Math.max(.001, k) * 100) / 100;

function cebolla(x, y, s = 1, o = {}) {
  let c = '';
  if (o.corte) {   // media cebolla en corte, con anillos
    c += `<path d="M-180 0 A180 170 0 0 1 180 0 Z" fill="${CEB}" stroke="${P.linea}" stroke-width="8"/>`;
    for (let i = 1; i < 5; i++) c += `<path d="M${-180 + i * 34} 0 A${180 - i * 34} ${170 - i * 32} 0 0 1 ${180 - i * 34} 0" fill="none" stroke="${CEB2}" stroke-width="6"/>`;
    c += ln(-190, 0, 190, 0, { w: 8 });
  } else {
    c += `<path d="M0 -230 C30 -170 170 -120 170 10 C170 120 90 170 0 170 C-90 170 -170 120 -170 10 C-170 -120 -30 -170 0 -230 Z" fill="${CEB}" stroke="${P.linea}" stroke-width="8"/>`;
    for (const dx of [-80, 0, 80]) c += `<path d="M0 -200 Q${dx * 1.4} -20 ${dx * .5} 160" fill="none" stroke="${CEB2}" stroke-width="5"/>`;
    c += `<path d="M-30 170 l-14 40 M0 172 v44 M30 170 l14 40" stroke="${P.linea}" stroke-width="6" stroke-linecap="round"/>`;
    if (o.cara) c += `<circle cx="-50" cy="10" r="12" fill="${P.fondo}"/><circle cx="50" cy="10" r="12" fill="${P.fondo}"/><path d="M-60 60 Q0 120 60 60" fill="none" stroke="${P.fondo}" stroke-width="10" stroke-linecap="round"/>`;
  }
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s}) rotate(${o.rot || 0})">${c}</g>`;
}
function cuchillo(x, y, s = 1, ang = 0) {
  return `<g transform="translate(${f(x)},${f(y)}) rotate(${f(ang)}) scale(${s})" stroke="${P.linea}" stroke-width="7" stroke-linejoin="round"><path d="M0 0 L320 0 Q330 40 300 60 L0 60 Z" fill="${P.suave}"/><rect x="-170" y="6" width="175" height="48" rx="16" fill="${P.fondo}"/><circle cx="-120" cy="30" r="6" fill="${P.linea}"/><circle cx="-50" cy="30" r="6" fill="${P.linea}"/></g>`;
}
function ojo(x, y, s = 1, o = {}) {
  const irr = o.irr || 0, lag = o.lagrima || 0, ab = o.abierto ?? 1;
  let e = `<path d="M-170 0 Q0 ${-140 * ab} 170 0 Q0 ${140 * ab} -170 0 Z" fill="${mezclaColor('#FFFFFF', '#FFC4BC', irr)}" stroke="${P.linea}" stroke-width="8"/>`;
  if (ab > .25) e += `<circle r="${f(62 * Math.min(1, ab * 1.3))}" fill="${P.frio}" stroke="${P.linea}" stroke-width="6"/><circle r="${f(28 * Math.min(1, ab * 1.3))}" fill="${P.fondo}"/><circle cx="16" cy="-18" r="10" fill="${P.linea}"/>`;
  if (irr > 0) for (let i = 0; i < 3; i++) e += `<path d="M${-130 + i * 30} ${20 + i * 6} l25 8" stroke="${P.caliente}" stroke-width="4" opacity="${irr}"/>`;
  if (lag > 0) for (let i = 0; i < 2; i++) { const ph = (lag + i * .5) % 1; e += `<path transform="translate(${130 - i * 20},${f(50 + ph * 260)}) scale(${f(.9 - ph * .3)})" d="M0 -34 C14 -14 24 0 24 12 A24 24 0 0 1 -24 12 C-24 0 -14 -14 0 -34 Z" fill="${P.frio}" stroke="${P.linea}" stroke-width="5" opacity="${f((1 - ph) * 100) / 100}"/>`; }
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})">${e}</g>`;
}
function azufre(x, y, s = 1, op = 1) { return `<g transform="translate(${f(x)},${f(y)}) scale(${s})" opacity="${op}"><circle r="34" fill="${P.acento}" stroke="${P.linea}" stroke-width="5"/>${txt('S', 0, 14, { size: 40, w: 700, fill: P.fondo })}</g>`; }
function enzima(x, y, s = 1, boca = .5, o = {}) {
  const a = 10 + 35 * boca;
  const x1 = 40 * Math.cos(rad(a)), y1 = 40 * Math.sin(rad(a));
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s}) rotate(${o.rot || 0})"><path d="M0 0 L${f(x1)} ${f(-y1)} A40 40 0 1 0 ${f(x1)} ${f(y1)} Z" fill="${o.fill || P.caliente}" stroke="${P.linea}" stroke-width="5"/><circle cx="-6" cy="-20" r="5" fill="${P.fondo}"/></g>`;
}
function nubeGas(x, y, s, u, op = 1) {
  let g2 = ''; for (let i = 0; i < 9; i++) { const ox = Math.sin(i * 2.3 + u * 1.5) * 50 + (i % 3 - 1) * 50, oy = Math.cos(i * 1.7 + u) * 30 + Math.floor(i / 3) * -45; g2 += `<circle cx="${f(ox)}" cy="${f(oy)}" r="${f(14 + (i % 3) * 5)}" fill="#D9F2A0" stroke="${P.linea}" stroke-width="3" opacity=".9"/>`; }
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})" opacity="${op}">${g2}</g>`;
}
function trofeo(x, y, s) {
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})" stroke="${P.linea}" stroke-width="7" stroke-linejoin="round"><path d="M-90 -150 H90 V-80 Q90 10 0 20 Q-90 10 -90 -80 Z" fill="${P.acento}"/><path d="M-90 -130 Q-150 -130 -140 -80 Q-130 -40 -80 -40 M90 -130 Q150 -130 140 -80 Q130 -40 80 -40" fill="none"/><rect x="-18" y="20" width="36" height="60" fill="${P.acento}"/><rect x="-70" y="80" width="140" height="40" rx="8" fill="${P.fondo}"/>${txt('Ig', 0, -60, { size: 56, w: 700, fill: P.fondo })}</g>`;
}
function camaraLenta(x, y, s) {
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})" stroke="${P.linea}" stroke-width="7" stroke-linejoin="round"><rect x="-120" y="-70" width="200" height="140" rx="18" fill="${P.fondo}"/><path d="M80 -30 L150 -70 V70 L80 30 Z" fill="${P.fondo}"/><circle cx="-20" cy="0" r="40" fill="${P.suave}"/><circle cx="-90" cy="-45" r="10" fill="${P.caliente}" stroke="none"/></g>`;
}

const ESCENAS = {
  // 1 · Gancho: cortas cebolla y lloras.
  s1(u, T, tc) {
    const tLl = tc('lloras'), tNa = tc('nada');
    let s = fondoPlano() + lamina(1, 'CEBOLLA Y OJO');
    const cut = eio(prog(u, .1, 1.2));
    s += cebolla(300, 1240, 1.0, { corte: true });
    s += cuchillo(lerp(180, 120, cut), lerp(980, 1170, cut), .9, -6);
    s += nubeGas(470, lerp(1100, 880, prog(u, .6, 3)), .9, u, prog(u, .5, 1));
    s += ojo(650, 760, .95, { irr: prog(T, tLl, tLl + .8), lagrima: T > tLl ? (T - tLl) * .9 : 0, abierto: 1 - .35 * prog(T, tLl, tLl + .5) });
    if (T > tNa - .1) s += txt('?', 820, 1300, { size: 220, w: 700, fill: P.acento, op: pop(T, tNa) });
    return OSC(`<g opacity="${ent(u + 1)}">${s}</g>`);
  },

  // 2 · Dentro de la célula: azufre y enzima, separados.
  s2(u, T, tc) {
    const tAr = tc('arma'), tDos = tc('dos piezas'), tAz = tc('azufre'), tEn = tc('y una *enzima*'.replace(/\*/g, '')), tNo = tc('no se tocan');
    let s = fondoPlano() + lamina(2, 'CÉLULA DE CEBOLLA');
    const k = ent(u);
    s += `<rect x="90" y="700" width="770" height="720" rx="60" fill="${CEB}" fill-opacity=".18" stroke="${P.linea}" stroke-width="8" opacity="${k}"/>`;
    s += `<rect x="455" y="730" width="40" height="660" rx="12" fill="${P.suave}" opacity="${f(k * 100) / 100}"/>`;
    if (T > tNo - .1) s += `<rect x="447" y="722" width="56" height="676" rx="16" fill="none" stroke="${P.acento}" stroke-width="8" opacity="${f(pop(T, tNo) * (.6 + .4 * Math.sin(u * 8)) * 100) / 100}"/>`;
    for (let i = 0; i < 6; i++) { const kk = pop(T, tAr + i * .08); if (kk > 0) s += azufre(180 + (i % 2) * 120 + Math.sin(u * 2 + i) * 10, 820 + Math.floor(i / 2) * 200 + Math.cos(u * 2 + i) * 10, kk); }
    for (let i = 0; i < 4; i++) { const kk = pop(T, tAr + .5 + i * .08); if (kk > 0) s += enzima(620 + (i % 2) * 130 + Math.sin(u * 2 + i) * 10, 860 + Math.floor(i / 2) * 260, 1.3 * kk, .5 + .5 * Math.sin(u * 5 + i)); }
    if (T > tDos - .1) s += etiquetaCaja('1', 270, 1340, { k: pop(T, tDos), size: 56, tc: P.fondo }) + etiquetaCaja('2', 690, 1340, { k: pop(T, tDos + .5), size: 56, fill: P.caliente, tc: P.linea });
    if (T > tAz) s += tx('azufre', 270, 1440, { size: 40, w: 600, fill: P.suave, op: pop(T, tAz) });
    if (T > tEn) s += tx('enzima', 690, 1440, { size: 40, w: 600, fill: P.suave, op: pop(T, tEn) });
    return OSC(s);
  },

  // 3 · Al cortar se rompe la pared y se mezclan.
  s3(u, T, tc) {
    const tCo = tc('cortarla'), tMe = tc('mezclan');
    let s = fondoPlano() + lamina(3, 'AL CORTAR');
    const kc = eio(prog(T, tCo - .1, tCo + .5)), km = eio(prog(T, tMe - .8, tMe + .5));
    s += `<rect x="90" y="700" width="770" height="720" rx="60" fill="${CEB}" fill-opacity=".18" stroke="${P.linea}" stroke-width="8"/>`;
    // pared rota en dos trozos que se separan
    s += `<rect x="455" y="${f(730 - 200 * kc)}" width="40" height="${f(300)}" rx="12" fill="${P.suave}" transform="rotate(${f(-20 * kc)} 475 ${f(730 - 200 * kc)})" opacity="${f((1 - kc * .6) * 100) / 100}"/>`;
    s += `<rect x="455" y="${f(1090 + 200 * kc)}" width="40" height="${f(300)}" rx="12" fill="${P.suave}" transform="rotate(${f(20 * kc)} 475 ${f(1390 + 200 * kc)})" opacity="${f((1 - kc * .6) * 100) / 100}"/>`;
    s += cuchillo(lerp(-200, 980, kc), 1040, .9, 0);
    for (let i = 0; i < 6; i++) { const x0 = 180 + (i % 2) * 120, y0 = 820 + Math.floor(i / 2) * 200; const x = lerp(x0, 420 + (i % 2) * 120, km), y = lerp(y0, 860 + Math.floor(i / 2) * 170, km); s += azufre(x + Math.sin(u * 3 + i) * 8, y, 1); }
    for (let i = 0; i < 4; i++) { const x0 = 620 + (i % 2) * 130, y0 = 860 + Math.floor(i / 2) * 260; const x = lerp(x0, 500 + (i % 2) * 120, km), y = lerp(y0, 900 + Math.floor(i / 2) * 260, km); s += enzima(x - 70 * km, y, 1.3, .5 + .5 * Math.sin(u * 9 + i), { rot: 180 * km }); }
    if (km > .8) for (let i = 0; i < 4; i++) s += chispa(470 + (i % 2) * 120, 900 + Math.floor(i / 2) * 250, 1.3, f(((u * 3 + i * .3) % 1) * 100) / 100);
    return OSC(s);
  },

  // 4 · Analogía: pulsera luminosa.
  s4(u, T, tc) {
    const tDo = tc('doblas'), tTu = tc('tubito'), tJu = tc('se juntan'), tEn = tc('encienden');
    let s = fondoPlano() + lamina(4, 'ANALOGÍA · PULSERA DE LUZ');
    const kb = eio(prog(T, tDo - .1, tDo + .5)), kj = eio(prog(T, tJu, tEn)), kl = eio(prog(T, tEn - .1, tEn + .4));
    const curva = 260 * kb;
    const d = `M120 1060 Q475 ${f(1060 + curva)} 830 1060`;
    if (kl > 0) s += `<path d="${d}" fill="none" stroke="${LUZ}" stroke-width="${f(90 + 30 * Math.sin(u * 4))}" stroke-linecap="round" opacity="${f(kl * .35 * 100) / 100}"/>`;
    s += `<path d="${d}" fill="none" stroke="${P.linea}" stroke-width="72" stroke-linecap="round"/>`;
    s += `<path d="${d}" fill="none" stroke="${kl > 0 ? mezclaColor('#3B6EA5', LUZ, kl) : '#3B6EA5'}" stroke-width="58" stroke-linecap="round"/>`;
    // tubito interior
    if (kj < 1) s += `<path d="M260 ${f(1060 + curva * .55)} Q475 ${f(1060 + curva)} 690 ${f(1060 + curva * .55)}" fill="none" stroke="${P.acento}" stroke-width="16" stroke-linecap="round" opacity="${f((1 - kj) * 100) / 100}" ${T > tTu ? 'stroke-dasharray="40 18"' : ''}/>`;
    if (T > tTu && T < tJu + .6) s += chispa(475, 1060 + curva, 1.6, f((1 - prog(T, tTu, tTu + .6)) * 100) / 100);
    s += tx('líquido A', 300, 920, { size: 36, w: 600, fill: P.suave, op: 1 - kj }) + tx('líquido B (dentro)', 600, 1290 + curva * .4, { size: 36, w: 600, fill: P.acento, op: 1 - kj });
    return OSC(s);
  },

  // 5 · El gas sube al ojo, irrita y salen lágrimas que lo lavan.
  s5(u, T, tc) {
    const tGa = tc('es un *gas*'.replace(/\*/g, '')), tOj = tc('hasta tus'), tNe = tc('irrita'), tLa = tc('lágrimas'), tLv = tc('lavar');
    let s = fondoPlano() + lamina(5, 'EL GAS Y EL OJO');
    s += cebolla(300, 1360, .9, { corte: true });
    const kg = prog(T, tGa - .2, tNe + .4), lav = eio(prog(T, tLv - .2, tLv + .9));
    for (let i = 0; i < 3; i++) { const ph = (kg * 1.2 + i * .33) % 1; s += nubeGas(lerp(320, 600, ph), lerp(1240, 860, ph), .7, u + i, f(clamp(kg * 3) * (1 - ph * .5) * (1 - lav) * 100) / 100); }
    s += ojo(650, 780, .95, { irr: prog(T, tNe, tNe + .5) * (1 - lav * .7), lagrima: T > tLa ? (T - tLa) * .9 : 0, abierto: 1 - .4 * prog(T, tNe, tNe + .5) * (1 - lav) });
    if (T > tNe - .1 && T < tLa) for (let i = 0; i < 3; i++) s += chispa(560 + i * 90, 680 + (i % 2) * 40, 1.2, f(((u * 4 + i * .3) % 1) * 100) / 100);
    if (T > tLv - .1) s += etiquetaCaja('lavado', 650, 1000, { k: pop(T, tLv), size: 46, fill: P.frio, tc: P.fondo });
    return OSC(s);
  },

  // 6 · 2002: hacía falta otra enzima. Ig Nobel.
  s6(u, T, tc) {
    const t02 = tc('2002'), tSo = tc('salía *solo*'.replace(/\*/g, '')), tJa = tc('japonesa'), tOE = tc('otra enzima'), tIg = tc('Ig Nobel');
    let s = fondoPlano() + lamina(6, 'HISTORIA');
    if (T > t02 - .1) s += etiquetaCaja('2002', 475, 690, { k: pop(T, t02), size: 60, rot: -3, tc: P.fondo });
    const kt = 1 - eio(prog(T, tIg - .3, tIg + .1));
    if (kt > 0) {
      let a = azufre(170, 1000, 1.3) + flecha(230, 1000, 400, 1000, { c: P.linea, w: 8 });
      if (T > tOE - .1) a += enzima(320, 900, 1.2 * pop(T, tOE), .5 + .5 * Math.sin(u * 6), { fill: P.acento }) + tx('¡otra!', 320, 840, { size: 38, w: 700, fill: P.acento, op: pop(T, tOE) });
      a += nubeGas(560, 1000, .9, u, 1);
      if (T > tSo - .1) a += ln(470, 900, 650, 1100, { c: P.caliente, w: 12, op: pop(T, tSo) * (T < tOE ? 1 : .3) }) + ln(650, 900, 470, 1100, { c: P.caliente, w: 12, op: pop(T, tSo) * (T < tOE ? 1 : .3) });
      if (T > tJa - .1) a += etiquetaCaja('EMPRESA JAPONESA', 475, 1330, { k: pop(T, tJa), size: 44, fill: P.suave, tc: P.fondo });
      s += `<g opacity="${f(kt * 100) / 100}">${a}</g>`;
    }
    if (T > tIg - .3) { s += trofeo(475, 1120, 1.6 * pop(T, tIg - .1)); s += tx('IG NOBEL · 2013', 475, 1400, { size: 50, w: 700, fill: P.acento, op: pop(T, tIg + .2) }); }
    return OSC(s);
  },

  // 7 · La cebolla que no hace llorar (Smile Ball) y otra lograda con 30 años de cruces.
  s7(u, T, tc) {
    const tNL = tc('no hace llorar'), tSB = tc('Smile Ball'), tSo = tc('sonriente'), tOt = tc('En otros países'), t30 = tc('30 años');
    let s = fondoPlano() + lamina(7, 'CEBOLLAS SIN LÁGRIMAS');
    const otra = eio(prog(T, tOt - .3, tOt + .3));
    s += cebolla(lerp(475, 280, otra), 1150, lerp(1.25, .85, otra) * ent(u), { cara: T > tSo - .2 });
    if (T > tNL - .1 && otra < 1) s += g(ojo(0, 0, .55, { abierto: 1 }), `translate(730,760) scale(${sc(pop(T, tNL) * (1 - otra))})`) + g(cruz(0, 0, 0, 0), '');
    if (T > tSB - .1) s += etiquetaCaja('Smile Ball', lerp(475, 280, otra), 1440, { k: pop(T, tSB), size: 50, tc: P.fondo });
    if (otra > 0) {
      s += `<g opacity="${f(otra * 100) / 100}">` + cebolla(690, 1150, .85, {}) + etiquetaCaja('otros países', 690, 1440, { size: 42, fill: P.suave, tc: P.fondo }) + '</g>';
      if (T > t30 - .1) s += etiquetaCaja('30 años de cruces', 690, 760, { k: pop(T, t30), size: 44, tc: P.fondo });
    }
    return OSC(s);
  },

  // 8 · Estudio 2025 a cámara superlenta: cuchillo afilado y despacio = menos gotitas.
  s8(u, T, tc) {
    const t25 = tc('2025'), tSl = tc('superlenta'), tAf = tc('afilado'), tDe = tc('despacio'), tGo = tc('gotitas');
    let s = fondoPlano() + lamina(8, 'A CÁMARA SUPERLENTA');
    if (T < tSl - .2) s += cebolla(475, 1150, 1.1 * ent(u), {}) + txt('?', 760, 900, { size: 200, w: 700, fill: P.acento, op: ent(u) });
    if (T > t25 - .1 && T < tAf) s += etiquetaCaja('ESTUDIO 2025', 475, 700, { k: pop(T, t25), size: 50, tc: P.fondo });
    if (T > tSl - .2 && T < tAf) s += camaraLenta(475, 1050, 1.4 * pop(T, tSl - .1));
    if (T > tAf - .2) {
      const k = ent(T - tAf + .2);
      s += ln(475, 640, 475, 1480, { c: P.suave, w: 5, dash: '16 12', op: k });
      for (const [cx, muchas, lab] of [[257, true, 'romo y rápido'], [693, false, 'afilado y despacio']]) {
        s += `<g opacity="${f(k * 100) / 100}">${cebolla(cx, 1260, 1.0, { corte: true })}${cuchillo(cx - 60, 1030 + (muchas ? 150 * ((u * 1.6) % 1) : 120 * prog(T, tAf, tDe + 1.5)), .5, 90)}</g>`;
        const n = muchas ? 16 : 4;
        if (T > tDe - .3) for (let i = 0; i < n; i++) { const ph = ((u * (muchas ? 1.2 : .7)) + i / n) % 1, a = rad(-160 + rnd(i + (muchas ? 0 : 40)) * 140); s += `<circle cx="${f(cx + Math.cos(a) * ph * (muchas ? 220 : 120))}" cy="${f(1200 + Math.sin(a) * ph * (muchas ? 360 : 160))}" r="${muchas ? 9 : 8}" fill="${P.frio}" opacity="${f((1 - ph) * 100) / 100}"/>`; }
        s += etiquetaCaja(lab, cx, 760, { size: 40, fill: muchas ? P.suave : P.acento, tc: P.fondo, k });
      }
      if (T > tGo - .1) s += etiquetaCaja('menos gotitas', 693, 1440, { k: pop(T, tGo), size: 42, tc: P.fondo });
    }
    return OSC(s);
  },

  // 9 · Remate: no es pena, es química. Cierre.
  s9(u, T, tc, esc) {
    const tPe = tc('pena'), tQu = tc('química'), tFin = esc.b - 1.0;
    let s = fondoPlano();
    { const k = pop(u, .05); s += `<g transform="translate(300,1050) scale(${sc(k)})"><path d="M0 70 C-120 -10 -110 -110 -40 -110 C-10 -110 0 -80 0 -70 C0 -80 10 -110 40 -110 C110 -110 120 -10 0 70 Z" fill="${P.caliente}" stroke="${P.linea}" stroke-width="8"/></g>` + cruz(300, 1030, 110, prog(T, tPe, tPe + .3)); }
    if (T > tQu - .2) { const k = pop(T, tQu - .1); s += `<g transform="translate(670,1050) scale(${sc(k)})" stroke="${P.linea}" stroke-width="8" stroke-linejoin="round"><path d="M-30 -130 H30 V-40 L100 90 Q110 120 80 120 H-80 Q-110 120 -100 90 L-30 -40 Z" fill="${P.fondo}"/><path d="M-62 40 H62 L95 100 Q100 112 85 112 H-85 Q-100 112 -95 100 Z" fill="${LUZ}" stroke="none"/></g>`; }
    const kf = prog(T, tFin, tFin + .35);
    if (kf > 0) s += `<rect width="1080" height="1920" fill="${P.fondo}" opacity="${f(kf * .94 * 100) / 100}"/>` + g(`<rect x="-330" y="-110" width="660" height="220" rx="40" fill="${C.acento}" stroke="${P.linea}" stroke-width="10"/>` + txt('¿Y eso cómo va?', 0, 26, { size: 78, w: 700 }), `translate(${CX},1000) scale(${f(back(kf) * 100) / 100}) rotate(-3)`);
    return { svg: `<g opacity="${ent(u)}">${s}</g>`, oscuro: true, fondo: P.fondo, sinSubs: kf > .5 };
  },
};
function cruz(x, y, r, k) { return k <= 0 || r <= 0 ? '' : ln(x - r * k, y - r * k, x + r * k, y + r * k, { c: P.caliente, w: 14 }) + ln(x + r * k, y - r * k, x - r * k, y + r * k, { c: P.caliente, w: 14 }); }

ESCENAS.portada = function () {
  let s = fondoPlano();
  s += tx('¿Por qué la cebolla', CX, 330, { size: 88, w: 700 }) + tx('te hace', CX - 245, 470, { size: 88, w: 700 });
  s += etiquetaCaja('LLORAR?', CX + 175, 440, { size: 100, rot: -3, tc: P.fondo });
  s += cebolla(300, 1300, 1.05, { corte: true }) + nubeGas(470, 1000, 1, 1, 1) + ojo(650, 780, 1, { irr: .8, lagrima: .35, abierto: .7 });
  return { svg: s, sinSubs: true, oscuro: true };
};

function SFX(tc, TI, tramos) {
  const e = [], add = (t, tipo, vol = 1) => e.push({ t: +t.toFixed(3), tipo, vol });
  tramos.slice(1).forEach(x => add(x.a + .02, 'whoosh', .5));
  add(.3, 'tic', .9); add(.7, 'tic', .7); add(tc('lloras'), 'gota', .8); add(tc('nada'), 'pop', .6);
  add(tc('dos piezas'), 'pop', .6); add(tc('azufre'), 'pop', .5); add(tc('y una enzima'), 'pop', .5); add(tc('no se tocan'), 'tic', .7);
  add(tc('cortarla'), 'whoosh', .7); add(tc('cortarla') + .2, 'golpe', .6); add(tc('mezclan'), 'brillo', .5);
  add(tc('doblas'), 'estira', .5); add(tc('tubito'), 'tic', 1); add(tc('encienden'), 'brillo', .8);
  add(tc('es un gas'), 'zumbido', .3); add(tc('irrita'), 'bip', .4); add(tc('lágrimas'), 'gota', .8); add(tc('lavar'), 'gota', .6);
  add(tc('2002'), 'golpe', .6); add(tc('salía solo'), 'tic', .7); add(tc('otra enzima'), 'pop', .7); add(tc('Ig Nobel'), 'ding', .7);
  add(tc('no hace llorar'), 'pop', .6); add(tc('Smile Ball'), 'brillo', .6); add(tc('30 años'), 'pop', .6);
  add(tc('superlenta'), 'whoosh', .4); add(tc('afilado'), 'pop', .5); add(tc('gotitas'), 'gota', .6);
  add(tc('pena'), 'pop', .6); add(tc('química'), 'brillo', .7); add(tramos[tramos.length - 1].b - 1.0, 'cierre', .8);
  return e.sort((a, b) => a.t - b.t);
}
if (typeof module !== 'undefined') module.exports = { ESCENAS, SFX };
