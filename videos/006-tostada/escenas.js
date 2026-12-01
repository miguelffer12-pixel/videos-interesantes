// Vídeo 006 — ¿Por qué la tostada cae del lado de la mantequilla? Estilo A.
// Zona de dibujo: x 40–910, y 560–1500.

const PX = 40, PY = 560, PW = 870, PH = 940;
const ent = u => eout(prog(u, 0, .35));
const sc = k => f(Math.max(.001, k) * 100) / 100;
const PAN = '#E9B872', MANT = '#FFE066', SUELO = 1440;

function tostada(x, y, ang, s = 1) {   // centro (x, y); la mantequilla está «arriba» con ang = 0
  return `<g transform="translate(${f(x)},${f(y)}) rotate(${f(ang)}) scale(${s})"><rect x="-80" y="-14" width="160" height="34" rx="12" fill="${PAN}" stroke="${C.tinta}" stroke-width="6"/><rect x="-70" y="-24" width="140" height="14" rx="7" fill="${MANT}" stroke="${C.tinta}" stroke-width="5"/></g>`;
}
function mesa(x, ytop, w, h) {   // mesa de lado: (x, ytop) = esquina izquierda del tablero
  return `<g stroke="${C.tinta}" stroke-width="8" stroke-linejoin="round"><rect x="${x}" y="${ytop}" width="${w}" height="26" rx="6" fill="${C.grisM}"/><rect x="${x + 20}" y="${ytop + 26}" width="24" height="${h - 26}" fill="${C.grisC}"/><rect x="${x + w - 44}" y="${ytop + 26}" width="24" height="${h - 26}" fill="${C.grisC}"/></g>`;
}
// Caída desde el borde (bx, by) hasta el suelo: p 0–1. vueltas = media vuelta (0.5) o una entera (1)
function caida(bx, by, ysuelo, p, vueltas = .5) {
  const q = clamp(p), y = lerp(by - 20, ysuelo - 20, q * q), x = bx + 60 * q, ang = 360 * vueltas * Math.min(1, q * 1.02);
  return { x, y, ang };
}
function plaf(x, y, k) { return k <= 0 ? '' : `<path transform="translate(${f(x)},${f(y)}) scale(${sc(k)})" d="M-120 0 q20 -30 40 -6 q10 -40 40 -10 q30 -30 40 6 q30 -10 40 10 Z" fill="${MANT}" stroke="${C.tinta}" stroke-width="5"/>`; }
function trofeoA(x, y, s) { return `<g transform="translate(${x},${y}) scale(${s})" stroke="${C.tinta}" stroke-width="7" stroke-linejoin="round"><path d="M-90 -150 H90 V-80 Q90 10 0 20 Q-90 10 -90 -80 Z" fill="${C.acento}"/><path d="M-90 -130 Q-150 -130 -140 -80 Q-130 -40 -80 -40 M90 -130 Q150 -130 140 -80 Q130 -40 80 -40" fill="none"/><rect x="-18" y="20" width="36" height="60" fill="${C.acento}"/><rect x="-70" y="80" width="140" height="40" rx="8" fill="${C.grisM}"/>${txt('Ig', 0, -60, { size: 56, w: 700 })}</g>`; }

const ESCENAS = {
  // 1 · Gancho: la tostada cae boca abajo. No es mala suerte: es física.
  s1(u, T, tc) {
    const tMS = tc('mala suerte'), tFi = tc('física');
    let s = panel(PX, PY, PW, PH) + linea(PX + 30, SUELO, PX + PW - 30, SUELO, { w: 7 });
    s += mesa(120, 1180, 420, 260);
    const per = 2.2, ph = (u % per) / per, p = prog(ph, .15, .55);
    s += plaf(600, SUELO - 4, ph > .55 ? 1 : 0);
    if (ph < .15) s += tostada(470 + 60 * (ph / .15), 1164, 0);
    else { const c = caida(540, 1180, SUELO, p, .5); s += tostada(c.x, Math.min(c.y, SUELO - 22), c.ang); }
    if (T > tMS - .1) s += g(`<path d="M-60 40 q-20 -60 10 -90 l10 -40 l20 30 h40 l20 -30 l10 40 q30 30 10 90 Z" fill="${C.tinta}"/><circle cx="-14" cy="-20" r="9" fill="${C.acento}"/><circle cx="26" cy="-20" r="9" fill="${C.acento}"/>` + linea(-90, -90, 110, 80, { c: C.rojo, w: 14 }), `translate(300,800) scale(${sc(pop(T, tMS))})`);
    if (T > tFi - .1) s += etiquetaCaja('FÍSICA', 680, 800, { k: pop(T, tFi), size: 70, rot: -4 });
    return `<g opacity="${ent(u + 1)}">${s}</g>`;
  },

  // 2 · Se resbala del borde, gira mientras cae: da tiempo a media vuelta.
  s2(u, T, tc) {
    const tBo = tc('borde'), tGi = tc('girar'), tMe = tc('mesa'), tMV = tc('media vuelta'), tBA = tc('boca abajo');
    let s = panel(PX, PY, PW, PH) + linea(PX + 30, SUELO, PX + PW - 30, SUELO, { w: 7 });
    s += mesa(60, 900, 420, 540);
    // fotos fijas de la caída (estela) que se van revelando
    const n = 6, rev = prog(T, tGi - .2, tMV + .3);
    for (let i = 0; i < n; i++) { const p = i / (n - 1); if (rev * n > i) { const c = caida(480, 900, SUELO, p, .5); s += `<g opacity="${i === Math.min(n - 1, Math.floor(rev * n)) ? 1 : .35}">${tostada(c.x + 40 * p, Math.min(c.y, SUELO - 22), c.ang, .9)}</g>`; } }
    if (rev === 0) s += tostada(440 + 30 * eio(prog(T, tBo - .3, tBo + .4)), 884, 0, .9);
    if (T > tGi - .1) s += `<path d="M640 1000 A110 110 0 1 1 640 1220" fill="none" stroke="${C.rojo}" stroke-width="9" stroke-dasharray="14 10" opacity="${pop(T, tGi)}"/>` + flecha(660, 1205, 640, 1222, { c: C.rojo, w: 9, h: 22 });
    if (T > tMe - .1) s += cota2(40, 900, SUELO, 'mesa', pop(T, tMe));
    if (T > tMV - .1) s += etiquetaCaja('½ vuelta', 760, 900, { k: pop(T, tMV), size: 60, rot: -4 });
    if (T > tBA - .1) s += plaf(640, SUELO - 4, pop(T, tBA));
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 3 · Analogía: saltar de un trampolín demasiado bajo.
  s3(u, T, tc) {
    const tTr = tc('trampolín'), tVo = tc('voltereta'), tNo = tc('no a terminarla');
    let s = panel(PX, PY, PW, PH);
    s += `<rect x="40" y="1320" width="870" height="180" fill="#BFD9F2" stroke="${C.tinta}" stroke-width="6"/>`;
    s += `<rect x="60" y="1150" width="60" height="170" fill="${C.grisC}" stroke="${C.tinta}" stroke-width="7"/><rect x="60" y="1130" width="320" height="22" rx="8" fill="${C.acento}" stroke="${C.tinta}" stroke-width="7"/>`;
    const p = eio(prog(T, tVo - .6, tNo + .2));
    const x = lerp(340, 640, p), y = lerp(1130, 1300, p * p) - 160 * Math.sin(Math.PI * Math.min(1, p * 1.1)) * .6, ang = -95 * p;
    s += monigote({ x, y, s: .7, rot: ang, brazos: 'arriba', cara: p > .9 ? 'sorpresa' : 'feliz' });
    if (p >= 1) s += `<g transform="translate(640,1320)">${[0, 1, 2, 3].map(i => `<path d="M${-60 + i * 40} 0 q-10 -40 ${10 + i * 5} -70" fill="none" stroke="${C.tinta}" stroke-width="5" stroke-linecap="round"/>`).join('')}</g>` + etiquetaCaja('¡PLAF!', 760, 1000, { k: pop(T, tNo + .2), size: 60, rot: 5 });
    if (T > tTr - .1) s += etiquetaCaja('demasiado bajo', 250, 1250, { k: pop(T, tTr + .3), size: 42, fill: C.grisC });
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 4 · Matthews 1995, Ig Nobel. Mil escolares, casi 10.000 tostadas: 62 % boca abajo.
  s4(u, T, tc) {
    const t95 = tc('1995'), tRM = tc('Robert Matthews'), tIg = tc('Ig Nobel'), tCo = tc('comprobó'), tMi = tc('mil escolares'), tTo = tc('10.000'), t62 = tc('62');
    let s = panel(PX, PY, PW, PH);
    const fase2 = eio(prog(T, tCo - .3, tCo + .2));
    if (fase2 < 1) {
      let a = '';
      a += g(`<rect x="-300" y="-150" width="600" height="300" rx="20" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="8"/>` + txt('Robert Matthews', 0, -40, { size: 64, w: 700 }) + txt('físico', 0, 20, { size: 40, w: 500, fill: C.gris }) + etiquetaCaja('1995', 0, 95, { size: 56, k: pop(T, t95) }), `translate(475,820) scale(${sc(pop(u, .05))})`);
      if (T > tIg - .2) a += trofeoA(475, 1300, 1.3 * pop(T, tIg - .1));
      s += `<g opacity="${f((1 - fase2) * 100) / 100}">${a}</g>`;
    }
    if (fase2 > 0) {
      let b = '';
      const kn = prog(T, tMi - .3, tTo + .3);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const i = r * 6 + c; if (kn * 18 > i) b += monigote({ x: 110 + c * 140, y: 900 + r * 190, s: .38, brazos: 'arriba', cara: 'feliz' }) + tostada(110 + c * 140 + 30, 900 + r * 190 - 190 + 40 * ((u * 2 + i * .3) % 1), ((u * 300 + i * 40) % 360), .35); }
      if (T > tTo - .1) { const n = Math.round(10000 * eout(prog(T, tTo, tTo + .8))); b += etiquetaCaja('≈ ' + n.toLocaleString('es-ES').replace(/,/g, '.') + ' tostadas', 475, 680, { size: 50, k: pop(T, tTo) }); }
      if (T > t62 - .2) {
        const k = eout(prog(T, t62 - .1, t62 + .6));
        b = `<g opacity=".15">${b}</g>`;
        b += `<rect x="140" y="1100" width="670" height="110" rx="18" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="7"/><rect x="146" y="1106" width="${f(658 * .62 * k)}" height="98" rx="14" fill="${MANT}"/>` + txt('62 %', 145 + 658 * .31, 1178, { size: 56, w: 700, op: k }) + txt('38 %', 145 + 658 * .81, 1178, { size: 46, w: 600, fill: C.gris, op: k });
        b += txt('boca abajo', 145 + 658 * .31, 1270, { size: 40, w: 600, op: k }) + txt('boca arriba', 145 + 658 * .81, 1270, { size: 36, w: 500, fill: C.gris, op: k });
      }
      s += `<g opacity="${f(fase2 * 100) / 100}">${b}</g>`;
    }
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 5 · Con una mesa de más de 3 metros caería bien.
  s5(u, T, tc) {
    const t3 = tc('3 metros'), tGi = tc('gigantes');
    let s = panel(PX, PY, PW, PH) + linea(PX + 30, SUELO, PX + PW - 30, SUELO, { w: 7 });
    s += mesa(80, 700, 300, 740);
    s += monigote({ x: 520, y: SUELO, s: .62, cara: 'sorpresa' });
    const per = 2.6, ph = (u % per) / per, p = prog(ph, .1, .7);
    const c = caida(380, 700, SUELO, p, 1);
    s += tostada(c.x + 160 * p, Math.min(c.y, SUELO - 22), c.ang, .8);
    if (ph > .7) s += etiquetaCaja('✓ BIEN', 640, 1300, { size: 46 });
    if (T > t3 - .1) s += cota2(40, 700, SUELO, '3 m', pop(T, t3));
    if (T > tGi - .1) s += etiquetaCaja('MESA PARA GIGANTES', 560, 660, { k: pop(T, tGi), size: 42, rot: -3 });
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 6 · Las mesas miden lo que miden porque nosotros medimos lo que medimos. Cierre.
  s6(u, T, tc, esc) {
    const tNo = tc('porque *nosotros*'.replace(/\*/g, '')), tMA = tc('más altos'), tCa = tc('caída'), tMal = tc('cae *mal*'.replace(/\*/g, '')), tAl = tc('altura'), tFin = esc.b - 1.3;
    let s = panel(PX, PY, PW, PH) + linea(PX + 30, SUELO, PX + PW - 30, SUELO, { w: 7 });
    const alto = eio(prog(T, tMA - .2, tMA + .6)) * (1 - eio(prog(T, tMal - .4, tMal)));
    s += mesa(60, 1180, 220, 260);
    const caer = eio(prog(T, tCa - .3, tCa + .4)) * (1 - eio(prog(T, tMal - .4, tMal)));
    s += monigote({ x: 380, y: SUELO, s: 1.05 + .35 * alto, rot: 70 * caer, cara: caer > .5 ? 'sorpresa' : 'feliz' });
    if (caer > .9) for (let i = 0; i < 3; i++) { const a = u * 4 + i * 2.1; s += `<text x="${f(860 + 40 * Math.cos(a))}" y="${f(1360 + 20 * Math.sin(a))}" font-size="40" text-anchor="middle">⭐</text>`; }
    if (T > tNo - .1 && alto < .1) s += cota2(310, 1180, SUELO, 'mesa', pop(T, tNo)) + cota2(560, 1440 - 410 * 1.05, SUELO, 'tú', pop(T, tNo + .2));
    if (T > tMal - .1) { s += tostada(200, SUELO - 22, 180, .8) + plaf(200, SUELO - 4, 1); s += flecha(560, 900, 430, 980, { w: 9, h: 24, op: pop(T, tAl) }); if (T > tAl - .1) s += etiquetaCaja('TU ALTURA', 640, 860, { k: pop(T, tAl), size: 56, rot: -4 }); }
    s += tarjetaFinal(prog(T, tFin, tFin + .4));
    return { svg: `<g opacity="${ent(u)}">${s}</g>`, sinSubs: T > tFin + .2 };
  },
};
function cota2(x, y1, y2, s, k) {
  if (k <= 0) return '';
  return `<g opacity="${f(clamp(k) * 100) / 100}">` + linea(x, y1, x, y2, { c: C.rojo, w: 5 }) + linea(x - 16, y1, x + 16, y1, { c: C.rojo, w: 5 }) + linea(x - 16, y2, x + 16, y2, { c: C.rojo, w: 5 }) + `</g>` + etiquetaCaja(s, x + (x > 475 ? -10 : 10), (y1 + y2) / 2, { k, size: 38, fill: C.blanco, rot: -90 });
}

ESCENAS.portada = function () {
  let s = panel(PX, 640, PW, 860) + linea(PX + 30, SUELO, PX + PW - 30, SUELO, { w: 7 });
  s += mesa(100, 1180, 420, 260);
  for (let i = 0; i < 5; i++) { const p = i / 4, c = caida(520, 1180, SUELO, p, .5); s += `<g opacity="${i === 4 ? 1 : .3}">${tostada(c.x + 40 * p, Math.min(c.y, SUELO - 22), c.ang, .9)}</g>`; }
  s += plaf(640, SUELO - 4, 1);
  s += txt('¿Por qué cae siempre', CX, 320, { size: 84, w: 700 }) + txt('del lado de la', CX, 430, { size: 84, w: 700 }) + etiquetaCaja('MANTEQUILLA?', CX, 550, { size: 96, rot: -3 });
  return { svg: s, sinSubs: true };
};

function SFX(tc, TI, tramos) {
  const e = [], add = (t, tipo, vol = 1) => e.push({ t: +t.toFixed(3), tipo, vol });
  tramos.slice(1).forEach(x => add(x.a + .02, 'whoosh', .5));
  for (let t = 0; t < tramos[0].b; t += 2.2) add(t + .55 * 2.2, 'gota', .7);
  add(tc('mala suerte'), 'pop', .6); add(tc('física'), 'golpe', .7);
  add(tc('girar'), 'whoosh', .5); add(tc('media vuelta'), 'pop', .7); add(tc('boca abajo'), 'gota', .8);
  add(tc('voltereta'), 'whoosh', .5); add(tc('no a terminarla') + .2, 'golpe', .8);
  add(tc('1995'), 'pop', .6); add(tc('Ig Nobel'), 'ding', .7); add(tc('mil escolares'), 'pop', .5); add(tc('10.000'), 'contador', .7); add(tc('62'), 'brillo', .7);
  add(tc('3 metros'), 'estira', .6); add(tc('gigantes'), 'pop', .6);
  add(tc('más altos'), 'estira', .6); add(tc('caída'), 'golpe', .8); add(tc('cae mal'), 'gota', .7); add(tc('altura'), 'pop', .7);
  add(tramos[tramos.length - 1].b - 1.3, 'cierre', .8);
  return e.sort((a, b) => a.t - b.t);
}
if (typeof module !== 'undefined') module.exports = { ESCENAS, SFX };
