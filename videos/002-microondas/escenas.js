// Vídeo 002 — ¿Cómo calienta el microondas? Estilo C (plano técnico), serie «Por dentro».
// Zona de dibujo: x 40–910, y 560–1500. Subtítulos arriba (modo oscuro).

const OSC = svg => ({ svg, oscuro: true, fondo: P.fondo });
const ent = u => eout(prog(u, 0, .35));
const cruz = (x, y, r, k) => k <= 0 ? '' : ln(x - r * k, y - r * k, x + r * k, y + r * k, { c: P.caliente, w: 14 }) + ln(x + r * k, y - r * k, x - r * k, y + r * k, { c: P.caliente, w: 14 });
function gota(x, y, s = 1, fill = P.frio) { return `<path transform="translate(${f(x)},${f(y)}) scale(${s})" d="M0 -34 C14 -14 24 0 24 12 A24 24 0 0 1 -24 12 C-24 0 -14 -14 0 -34 Z" fill="${fill}" stroke="${P.linea}" stroke-width="5"/>`; }
function ondasCavidad(x1, x2, y1, y2, u, op = .5) {
  let s = ''; for (let i = 0; i < 3; i++) s += onda(x1, x2, lerp(y1, y2, (i + .5) / 3), 22, u * 7 + i, 4, { op, w: 5 }); return s;
}
function bolsillo(x, y, s, derr, o = {}) {
  // bolsillo de bata con barrita; derr 0–1 = cuánto se ha derretido
  const drip = 120 * derr;
  let b = `<rect x="-150" y="-40" width="300" height="250" rx="18" fill="${P.fondo}" stroke="${P.linea}" stroke-width="8"/><path d="M-150 0 H150" stroke="${P.linea}" stroke-width="5" stroke-dasharray="14 10"/>`;
  b += `<g transform="rotate(${f(-8 + 14 * derr)})"><path d="M-60 -150 h120 v${f(140 + drip * .3)} q-20 ${f(10 + drip)} -30 0 q-12 ${f(drip * .6)} -24 0 q-20 ${f(drip * .9)} -36 0 Q-60 ${f(-10 + drip * .3)} -60 -10 Z" fill="#7A4A2A" stroke="${P.linea}" stroke-width="6"/><rect x="-66" y="-170" width="132" height="70" rx="8" fill="${P.acento}" stroke="${P.linea}" stroke-width="6"/></g>`;
  b += `<path d="M-150 -40 H150 V60 Q0 90 -150 60 Z" fill="${P.fondo}" stroke="${P.linea}" stroke-width="8" stroke-linejoin="round"/>`;
  if (o.mancha) b += `<path d="M-40 80 q30 -20 60 0 q20 30 -10 50 q-40 10 -50 -20 z" fill="#7A4A2A" opacity="${o.mancha}"/>`;
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})">${b}</g>`;
}
function brujula(x, y, r, ang, k = 1) {
  return `<g transform="translate(${f(x)},${f(y)}) scale(${f(k * 100) / 100})"><circle r="${r}" fill="${P.fondo}" stroke="${P.linea}" stroke-width="8"/>${tx('N', 0, -r + 44, { size: 34, w: 700, fill: P.suave })}<g transform="rotate(${f(ang)})"><path d="M0 ${-r + 30} L20 0 L-20 0 Z" fill="${P.caliente}" stroke="${P.linea}" stroke-width="5"/><path d="M0 ${r - 30} L20 0 L-20 0 Z" fill="${P.linea}" stroke="${P.linea}" stroke-width="5"/></g><circle r="9" fill="${P.acento}"/></g>`;
}
function copo(x, y, s, op) { let r = ''; for (let i = 0; i < 3; i++) r += `<line x1="0" y1="-40" x2="0" y2="40" transform="rotate(${i * 60})"/>`; return `<g transform="translate(${x},${y}) scale(${s})" stroke="${P.frio}" stroke-width="8" stroke-linecap="round" opacity="${op}">${r}</g>`; }

const ESCENAS = {
  // 1 · Gancho: microondas en corte, sin llama. La clave: el agua.
  s1(u, T, tc) {
    const tLl = tc('llama'), tAg = tc('agua');
    const z = eio(prog(T, tAg - .15, tAg + .55));
    let dentro = ondasCavidad(-320, 120, -170, 90, u, .35) + cuenco(-85, 178, 1.05, .15 + .5 * z);
    if (T > tAg) for (let i = 0; i < 5; i++) { const k = pop(T, tAg + .25 + i * .08); if (k > 0) dentro += gota(-85 + (i - 2) * 46, 100 - 25 * Math.abs(i - 2) - 10 * Math.sin(u * 4 + i), .55 * k); }
    let s = fondoPlano() + lamina(1, 'MICROONDAS');
    const sc = 1 + 1.05 * z;
    s += g(microondas(475, 1020, 1, { dentro }), `translate(${f(85 * z)},${f(-60 * z)}) ${escala(sc, 390, 1120)}`);
    if (T > tLl - .1 && z < 1) { const k = pop(T, tLl); s += `<g opacity="${f((1 - z) * 100) / 100}">${llama(740, 660, .7 * k)}${cruz(740, 650, 85, eout(prog(T, tLl + .25, tLl + .5)))}</g>`; }
    return OSC(`<g opacity="${ent(u + 1)}">${s}</g>`);
  },

  // 2 · La molécula de agua tiene un lado + y otro −, como una brújula.
  s2(u, T, tc) {
    const tPo = tc('positivo'), tNe = tc('negativo'), tBr = tc('brújula');
    const lado = eio(prog(T, tBr - .2, tBr + .4));
    let s = fondoPlano() + lamina(2, 'MOLÉCULA DE AGUA');
    const mx = lerp(475, 300, lado), ms = lerp(2.3, 1.6, lado), ang = 6 * Math.sin(u * 1.6);
    s += molecula(mx, 1020, ang, ms * (.6 + .4 * ent(u)));
    // signos
    if (T > tPo - .1) s += g(etiquetaCaja('+', 0, 0, { size: 120, tc: P.fondo }), `translate(${f(mx)},${f(1020 + 205 * ms / 2.3 + 30)}) scale(${f(pop(T, tPo) * 100) / 100})`);
    if (T > tNe - .1) s += g(etiquetaCaja('−', 0, 0, { size: 120, fill: P.caliente, tc: P.linea }), `translate(${f(mx)},${f(1020 - 150 * ms / 2.3 - 75)}) scale(${f(pop(T, tNe) * 100) / 100})`);
    if (T > tBr - .1) { const k = pop(T, tBr); s += brujula(690, 1020, 170, 180 + 8 * Math.sin(u * 2.2), k); s += tx('≈', 495, 1045, { size: 90, w: 700, op: k }); }
    return OSC(`<g opacity="${ent(u)}">${s}</g>`);
  },

  // 3 · Las ondas cambian de sentido 2.450 millones de veces por segundo.
  s3(u, T, tc) {
    const tOn = tc('ondas'), tCa = tc('cambian'), tNum = tc('2.450'), tSeg = tc('segundo');
    let s = fondoPlano() + lamina(3, 'MAGNETRÓN Y ONDAS');
    const kOn = prog(T, tOn - .2, tOn + .5);
    s += microondas(475, 860, .78, { magnetron: true, dentro: kOn > 0 ? ondasCavidad(-320, 120, -170, 90, u * 1.4, .9 * kOn) : '' });
    // detalle de la onda con flechas del campo
    const yO = 1290, fase = u * 5;
    if (T > tCa - .2) {
      const k = eout(prog(T, tCa - .2, tCa + .3));
      s += `<g opacity="${f(k * 100) / 100}">` + ln(90, yO, 860, yO, { c: P.suave, w: 3, dash: '10 10' }) + onda(90, 860, yO, 95, fase, 2.5);
      for (let i = 0; i < 6; i++) { const x = 140 + i * 135, v = Math.sin((x - 90) / 770 * 2.5 * 2 * Math.PI - fase); if (Math.abs(v) > .15) s += flecha(x, yO, x, yO - 85 * v, { c: P.linea, w: 6, h: 22 }); }
      s += '</g>';
    }
    if (T > tNum - .15) {
      const kk = eout(prog(T, tNum, tNum + .9)), n = Math.round(2450000000 * kk);
      s += etiquetaCaja(n.toLocaleString('es-ES').replace(/,/g, '.'), 475, 1450, { size: 62, k: pop(T, tNum), tc: P.fondo });
    }
    return OSC(`<g opacity="${ent(u)}">${s}</g>`);
  },

  // 4 · Las moléculas giran, chocan y se rozan (a cámara súper lenta).
  s4(u, T, tc) {
    const tSi = tc('seguirlas'), tCh = tc('chocan'), tRo = tc('rozan');
    let s = fondoPlano() + lamina(4, 'A CÁMARA SÚPER LENTA');
    const campo = Math.sin(u * 5.5);
    s += g(flecha(0, 40, 0, -40, { c: P.acento, w: 10, h: 26 }), `translate(800,700) rotate(${campo > 0 ? 0 : 180})`) + tx('campo', 800, 790, { size: 30, w: 600, fill: P.acento });
    const agit = clamp(prog(T, tSi - .3, tSi + .3) * .6 + prog(T, tCh, tRo + .6) * .4);
    const pos = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const i = r * 4 + c, jx = 22 * agit * Math.sin(u * 9 + i * 2.1), jy = 22 * agit * Math.cos(u * 8 + i * 1.3);
      const x = 160 + c * 165 + (r % 2) * 40 + jx, y = 770 + r * 175 + jy;
      pos.push([x, y]);
      const ang = (rnd(i) - .5) * 160 * (1 - agit) + agit * (campo * 70 + 15 * Math.sin(u * 13 + i));
      s += molecula(x, y, ang, .62);
    }
    if (T > tCh - .05) for (let k = 0; k < 5; k++) { const ph = (u * 3 + k * .37) % 1, i = Math.floor(rnd(k + Math.floor(u * 3 + k * .37) * 7) * 15); const p = pos[i], q = pos[i + 1]; s += chispa((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 1.2, f((1 - ph) * 100) / 100); }
    s += termometro(870, 1420, 620, .15 + .65 * agit, mezclaColor(P.frio, P.caliente, agit));
    return OSC(`<g opacity="${ent(u)}">${s}</g>`);
  },

  // 5 · Analogía: frotarse las manos.
  s5(u, T, tc) {
    const tFr = tc('cuando hace frío'), tCa = tc('calor');
    let s = fondoPlano() + lamina(5, 'ANALOGÍA');
    const kc = eio(prog(T, tCa - .2, tCa + .5)), mv = 45 * Math.sin(u * 15);
    const fill = mezclaColor(P.fondo, P.caliente, kc * .7);
    s += mano(350, 1110 + mv, 1.55, 1, { fill, rot: 24 }) + mano(600, 1110 - mv, 1.55, -1, { fill, rot: 24 });
    for (let i = 0; i < 4; i++) { const ph = (u * 2 + i / 4) % 1; s += `<path d="M${330 + i * 100} ${f(760 - ph * 120)} q-16 -24 0 -48 t0 -48" fill="none" stroke="${P.caliente}" stroke-width="7" stroke-linecap="round" opacity="${f(kc * (1 - ph) * 100) / 100}"/>`; }
    if (T > tFr - .1) s += copo(180, 760, 1, f(pop(T, tFr) * (1 - kc) * 100) / 100) + copo(780, 1350, .7, f(pop(T, tFr + .1) * (1 - kc) * 100) / 100);
    return OSC(`<g opacity="${ent(u)}">${s}</g>`);
  },

  // 6 · El plato apenas se calienta solo: la comida sí.
  s6(u, T, tc) {
    const tPl = tc('plato'), tAg = tc('casi no tiene'), tQu = tc('Si quema'), tCo = tc('comida');
    let s = fondoPlano() + lamina(6, 'PLATO Y COMIDA');
    const kh = eio(prog(T, tPl, tAg + .5)), kq = eio(prog(T, tQu, tCo + .6));
    const food = mezclaColor(P.suave, P.caliente, kh);
    s += `<ellipse cx="475" cy="1230" rx="320" ry="56" fill="${P.fondo}" stroke="${P.linea}" stroke-width="8"/><ellipse cx="475" cy="1222" rx="220" ry="32" fill="none" stroke="${P.suave}" stroke-width="4"/>`;
    s += `<path d="M300 1215 Q330 1030 475 1020 Q620 1030 650 1215 Z" fill="${food}" stroke="${P.linea}" stroke-width="7"/>`;
    if (kh > .4) for (let i = -1; i <= 1; i++) s += `<path d="M${475 + i * 70} 990 q-16 -26 0 -52 t0 -52" fill="none" stroke="${P.linea}" stroke-width="6" stroke-linecap="round" opacity="${f(clamp((kh - .4) * 2) * 100) / 100}"/>`;
    if (T > tAg - .1) { const k = pop(T, tAg); s += gota(475, 1110, .9 * k, P.frio) + gota(400, 1150, .6 * k, P.frio) + gota(550, 1150, .6 * k, P.frio); s += g(etiquetaCaja('casi sin agua', 0, 0, { size: 40, fill: P.suave, tc: P.fondo }), `translate(475,1340) scale(${f(k * 100) / 100})`); }
    if (kq > 0) for (let i = 0; i < 4; i++) s += flecha(360 + i * 77, 1190, 345 + i * 82, 1190 + 50 * kq, { c: P.caliente, w: 6, h: 18, op: kq });
    s += tx('COMIDA', 150, 1470, { size: 30, w: 700, fill: P.suave }) + termometro(150, 1400, 520, .15 + .75 * kh, mezclaColor(P.frio, P.caliente, kh));
    s += tx('PLATO', 810, 1470, { size: 30, w: 700, fill: P.suave }) + termometro(810, 1400, 520, .12 + .25 * kq, mezclaColor(P.frio, P.caliente, .35 * kq));
    return OSC(`<g opacity="${ent(u)}">${s}</g>`);
  },

  // 7 · Mito: no calienta de dentro hacia fuera. Solo unos centímetros; el resto, por contacto.
  s7(u, T, tc) {
    const tDF = tc('de dentro hacia fuera'), tEn = tc('Las ondas solo'), tCm = tc('centímetros'), tDe = tc('después');
    let s = fondoPlano() + lamina(7, 'CORTE DE LA COMIDA');
    const x1 = 175, y1 = 860, w = 600, h = 440;
    const kb = eio(prog(T, tEn, tCm + .4)), band = 70 * kb, kd = eio(prog(T, tDe - .1, tDe + 1.6));
    s += `<rect x="${x1}" y="${y1}" width="${w}" height="${h}" rx="40" fill="${mezclaColor(P.frio, P.caliente, kb)}" stroke="${P.linea}" stroke-width="8"/>`;
    const ins = band + kd * 150, cold = mezclaColor('#3E79B8', P.caliente, kd * .75);
    if (ins < 215) s += `<rect x="${f(x1 + ins)}" y="${f(y1 + ins)}" width="${f(w - 2 * ins)}" height="${f(h - 2 * ins)}" rx="${f(Math.max(10, 40 - ins / 3))}" fill="${cold}"/>`;
    // idea equivocada: flechas desde el centro hacia fuera
    const kw = prog(T, tDF - .1, tDF + .3) * (1 - prog(T, tEn - .3, tEn));
    if (kw > 0) { for (let i = 0; i < 4; i++) { const a = i * 90 + 45; s += flecha(475 + 30 * Math.cos(rad(a)), 1080 + 30 * Math.sin(rad(a)), 475 + 180 * Math.cos(rad(a)), 1080 + 150 * Math.sin(rad(a)), { c: P.linea, w: 9, op: kw }); } }
    if (T > tDF + .25 && T < tEn) s += sello(475, 720, 'MITO', prog(T, tDF + .3, tDF + .55), P.caliente, -8);
    // ondas que entran por los lados
    if (kb > 0) { for (const sd of [-1, 1]) for (let j = 0; j < 3; j++) { const yy = 960 + j * 120, xs = sd < 0 ? 60 : 890; s += g(onda(0, 110, 0, 14, u * 8 + j, 2, { w: 5, op: kb }), `translate(${sd < 0 ? xs : xs - 110},${yy})`); } }
    if (T > tCm - .1) s += cota(x1, y1 - 50, x1 + 70, y1 - 50, '', eout(prog(T, tCm, tCm + .35))) + g(etiquetaCaja('unos cm', 0, 0, { size: 40, tc: P.fondo }), `translate(${x1 + 140},${y1 - 50}) scale(${f(pop(T, tCm + .15) * 100) / 100})`);
    if (kd > 0) for (let i = 0; i < 4; i++) { const a = i * 90 + 45; s += flecha(475 + 190 * Math.cos(rad(a)), 1080 + 160 * Math.sin(rad(a)), 475 + 80 * Math.cos(rad(a)), 1080 + 60 * Math.sin(rad(a)), { c: P.acento, w: 9, op: clamp(kd * 2) * (1 - prog(T, tDe + 1.4, tDe + 1.8)) }); }
    return OSC(`<g opacity="${ent(u)}">${s}</g>`);
  },

  // 8 · Historia: años 40, radares, la golosina derretida en el bolsillo.
  s8(u, T, tc) {
    const tA = tc('años 40'), tIn = tc('un ingeniero'), tRa = tc('radares'), tNo = tc('notó'), tDe = tc('derretido');
    let s = fondoPlano() + lamina(8, 'HISTORIA');
    if (T > tA - .1) s += etiquetaCaja('AÑOS 40', 475, 680, { k: pop(T, tA), size: 56, rot: -3, tc: P.fondo });
    const zoom = eio(prog(T, tNo - .2, tNo + .4));
    const sorpresa = T > tDe + .2;
    s += monigote({ x: 250, y: 1420, s: 1.05, c: P.linea, relleno: P.fondo, brazos: sorpresa ? 'arriba' : null, cara: sorpresa ? 'sorpresa' : 'feliz', op: ent(u) });
    if (T > tIn - .1) s += tx('Percy Spencer', 250, 1490, { size: 38, w: 600, fill: P.suave, op: pop(T, tIn) });
    // bolsillo marcado en el pecho
    s += `<rect x="215" y="1105" width="56" height="44" rx="6" fill="none" stroke="${P.acento}" stroke-width="5" opacity="${f(zoom * 100) / 100}"/>`;
    const kr = 1 - zoom;
    if (kr > 0) { s += `<g opacity="${f(kr * 100) / 100}">${radar(690, 1420, 1.5, 12 * Math.sin(u * 1.2))}`; if (T > tRa - .1) for (let i = 0; i < 3; i++) { const ph = (u * .9 + i / 3) % 1; s += `<path d="M${f(690 - 120 - ph * 160)} ${f(1100 - ph * 200)} a${f(150 + ph * 220)} ${f(150 + ph * 220)} 0 0 1 ${f(240 + ph * 320)} 0" fill="none" stroke="${P.acento}" stroke-width="6" opacity="${f((1 - ph) * pop(T, tRa) * 100) / 100}"/>`; } s += '</g>'; }
    if (zoom > 0) {
      s += ln(271, 1105, 470, 900, { c: P.acento, w: 4, op: zoom }) + ln(271, 1149, 470, 1300, { c: P.acento, w: 4, op: zoom });
      s += `<g opacity="${f(zoom * 100) / 100}"><circle cx="660" cy="1100" r="250" fill="${P.fondo}" stroke="${P.acento}" stroke-width="8"/><clipPath id="lupa"><circle cx="660" cy="1100" r="244"/></clipPath><g clip-path="url(#lupa)">${bolsillo(660, 1120, 1.15, eio(prog(T, tDe - .2, tDe + .8)))}</g></g>`;
    }
    return OSC(s);
  },

  // 9 · El primer microondas a la venta: 1,80 m y unos 340 kg.
  s9(u, T, tc) {
    const tMi = tc('1,80'), tKg = tc('340 kilos');
    let s = fondoPlano() + lamina(9, 'RADARANGE · 1947');
    const base = 1430, top = 880, kx = ent(u);
    s += ln(60, base, 890, base, { c: P.suave, w: 4 });
    s += monigote({ x: 240, y: base, s: 1.2, c: P.linea, relleno: P.fondo, cara: 'sorpresa', mira: 1, op: kx });
    const ht = lerp(0, base - top, eout(prog(u, 0, .7)));
    s += `<rect x="520" y="${f(base - ht)}" width="240" height="${f(ht)}" rx="14" fill="${P.fondo}" stroke="${P.linea}" stroke-width="8"/>`;
    if (ht > 400) s += `<rect x="550" y="${f(base - ht + 60)}" width="180" height="140" rx="10" fill="none" stroke="${P.linea}" stroke-width="5"/><circle cx="600" cy="${f(base - ht + 260)}" r="20" fill="none" stroke="${P.linea}" stroke-width="5"/><circle cx="680" cy="${f(base - ht + 260)}" r="20" fill="none" stroke="${P.linea}" stroke-width="5"/>` + ln(550, base - 120, 730, base - 120, { c: P.suave, w: 4 }) + ln(550, base - 70, 730, base - 70, { c: P.suave, w: 4 });
    if (T > tMi - .1) s += cota(840, base, 840, top, '1,80 m', eout(prog(T, tMi, tMi + .5)), { dx: -40, size: 44 });
    if (T > tKg - .1) s += g(etiquetaCaja('≈ 340 kg', 0, 0, { size: 60, rot: -4, tc: P.fondo }), `translate(640,1240) scale(${f(pop(T, tKg) * 100) / 100})`);
    return OSC(s);
  },

  // 10 · Remate: el aparato de casa empezó con un bolsillo pringado. Cierre.
  s10(u, T, tc, esc) {
    const tCa = tc('casa'), tBo = tc('bolsillo pringado'), tFin = esc.b - 1.1;
    let s = fondoPlano();
    if (T > tCa - .1) s += microondas(475, 840, .62 * pop(T, tCa), {});
    s += bolsillo(475, 1260, 1.05 * ent(u), 1, { mancha: clamp(prog(T, tBo, tBo + .4)) });
    const kf = prog(T, tFin, tFin + .35);
    if (kf > 0) s += `<rect width="1080" height="1920" fill="${P.fondo}" opacity="${f(kf * .94 * 100) / 100}"/>` + g(`<rect x="-330" y="-110" width="660" height="220" rx="40" fill="${C.acento}" stroke="${P.linea}" stroke-width="10"/>` + txt('¿Y eso cómo va?', 0, 26, { size: 78, w: 700 }), `translate(${CX},1000) scale(${f(back(kf) * 100) / 100}) rotate(-3)`);
    return { svg: s, oscuro: true, fondo: P.fondo, sinSubs: kf > .5 };
  },
};

// Portada
ESCENAS.portada = function () {
  let s = fondoPlano();
  s += tx('¿Cómo calienta', CX, 330, { size: 96, w: 700 }) + tx('sin', CX - 230, 470, { size: 96, w: 700 });
  s += etiquetaCaja('FUEGO?', CX + 70, 440, { size: 110, rot: -3, tc: P.fondo });
  s += microondas(475, 960, .95, { magnetron: true, dentro: ondasCavidad(-320, 120, -170, 90, 1.2, .9) + cuenco(-85, 178, 1.05, .8) });
  s += molecula(250, 1340, 20, 1.1, { signos: 1 }) + molecula(700, 1350, -35, 1.1, { signos: 1 });
  return { svg: s, sinSubs: true };
};

function SFX(tc, TI, tramos) {
  const e = [], add = (t, tipo, vol = 1) => e.push({ t: +t.toFixed(3), tipo, vol });
  tramos.slice(1).forEach(x => add(x.a + .02, 'whoosh', .5));
  add(0.05, 'zumbido', .5); add(tc('llama'), 'pop', .7); add(tc('llama') + .3, 'tic', .8); add(tc('agua'), 'gota', .8);
  add(tc('positivo'), 'pop', .7); add(tc('negativo'), 'pop', .7); add(tc('brújula'), 'tic', .7);
  add(tc('ondas'), 'zumbido', .6); add(tc('2.450'), 'contador', .7); add(tc('segundo'), 'ding', .5);
  add(tc('chocan'), 'pop', .5); add(tc('chocan') + .3, 'pop', .4); add(tc('rozan'), 'pop', .4);
  add(tc('frotarte'), 'frotar', .8); add(tc('cuando hace frío'), 'tic', .5); add(tc('calor'), 'brillo', .6);
  add(tc('plato'), 'estira', .4); add(tc('casi no tiene'), 'gota', .7); add(tc('Si quema'), 'pop', .5);
  add(tc('de dentro hacia fuera') + .3, 'sello', 1); add(tc('Las ondas solo'), 'whoosh', .4); add(tc('centímetros') + .15, 'pop', .6); add(tc('después'), 'brillo', .5);
  add(tc('años 40'), 'golpe', .7); add(tc('radares'), 'bip', .5); add(tc('notó') - .1, 'whoosh', .4); add(tc('derretido'), 'gota', .9);
  add(tc('1,80'), 'estira', .6); add(tc('340 kilos'), 'golpe', 1);
  add(tc('casa'), 'ding', .9); add(tc('bolsillo pringado'), 'gota', .6); add(tramos[tramos.length - 1].b - 1.1, 'cierre', .8);
  return e.sort((a, b) => a.t - b.t);
}
if (typeof module !== 'undefined') module.exports = { ESCENAS, SFX };
