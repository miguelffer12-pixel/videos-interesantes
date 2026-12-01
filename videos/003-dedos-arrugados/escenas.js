// Vídeo 003 — ¿Por qué se arrugan los dedos en el agua? Estilo A (monigotes), serie «Dos personas, un hábito».
// Zona de dibujo: x 40–910, y 560–1500.

const PX = 40, PY = 560, PW = 870, PH = 940;
const IZQ = { x: 40, w: 425, c: 252 }, DER = { x: 485, w: 425, c: 697 };
const AGUA = '#BFD9F2', AGUA2 = '#9CC3EA', PIEL = '#F6DCC4', SANGRE = '#E5533D';
const ent = u => eout(prog(u, 0, .35));
function clip(id, x, y, w, h) { return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="34"/></clipPath>`; }
function separador() { return `<line x1="475" y1="${PY + 30}" x2="475" y2="${PY + PH - 30}" stroke="${C.tinta}" stroke-width="6" stroke-dasharray="18 14"/>`; }
const sk = (k, x, y) => escala(Math.max(.001, k), x, y);

// Mano de frente (origen = muñeca). arr 0–1 = arrugas en las yemas. nervio: 'ok' | 'cortado'
function manoA(x, y, s = 1, o = {}) {
  const arr = o.arr || 0, fill = o.fill || PIEL;
  const dedos = [[-66, 150], [-22, 175], [22, 165], [66, 135]];
  let m = '';
  // pulgar
  m += `<rect x="-30" y="-60" width="44" height="120" rx="22" fill="${fill}" stroke="${C.tinta}" stroke-width="7" transform="translate(-95,-95) rotate(-35)"/>`;
  for (const [dx, h] of dedos) m += `<rect x="${dx - 21}" y="${-120 - h}" width="42" height="${h + 40}" rx="21" fill="${fill}" stroke="${C.tinta}" stroke-width="7"/>`;
  m += `<rect x="-95" y="-130" width="190" height="200" rx="46" fill="${fill}" stroke="${C.tinta}" stroke-width="7"/>`;
  m += `<rect x="-60" y="60" width="120" height="90" fill="${fill}" stroke="${C.tinta}" stroke-width="7"/><rect x="-56" y="50" width="112" height="24" fill="${fill}"/>`;
  if (arr > 0) for (const [dx, h] of dedos) for (let j = 0; j < 4; j++) {
    const yy = -120 - h + 18 + j * 14, a = 7 * arr;
    m += `<path d="M${dx - 15} ${yy} q7.5 ${-a} 15 0 t15 0" fill="none" stroke="${C.tinta}" stroke-width="5" stroke-linecap="round" opacity="${f(arr * 100) / 100}"/>`;
  }
  if (o.nervio) {
    const c = C.acento, cut = o.nervio === 'cortado';
    let n = `<path d="M0 150 L0 -40" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    for (const [dx, h] of dedos) n += `<path d="M0 -40 Q${dx * .6} -90 ${dx} ${-120 - h + 40}" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    m += n;
    if (cut) m += `<rect x="-22" y="92" width="44" height="26" fill="${fill}"/>` + `<path d="M-26 82 l52 46 M26 82 l-52 46" stroke="${C.rojo}" stroke-width="10" stroke-linecap="round"/>`;
  }
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s}) rotate(${o.rot || 0})">${m}</g>`;
}
function banera(x, y, s, u) {
  let b = `<path d="M-300 -40 H300 Q290 120 160 130 H-160 Q-290 120 -300 -40 Z" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="8"/>`;
  b += `<path d="M-286 -10 H286" stroke="${AGUA2}" stroke-width="14" stroke-linecap="round"/>`;
  for (let i = 0; i < 7; i++) { const bx = -240 + i * 80, by = -48 - 18 * Math.abs(Math.sin(u * 1.5 + i)); b += `<circle cx="${bx}" cy="${f(by)}" r="${16 + (i % 3) * 6}" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="5"/>`; }
  b += `<path d="M-200 130 l-20 40 M200 130 l20 40" stroke="${C.tinta}" stroke-width="10" stroke-linecap="round"/>`;
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})">${b}</g>`;
}
function gotaA(x, y, s = 1) { return `<path transform="translate(${f(x)},${f(y)}) scale(${s})" d="M0 -34 C14 -14 24 0 24 12 A24 24 0 0 1 -24 12 C-24 0 -14 -14 0 -34 Z" fill="${AGUA2}" stroke="${C.tinta}" stroke-width="5"/>`; }
function esponja(x, y, s, k) {
  const w = 300 + 70 * k, h = 200 + 50 * k;
  let e = `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="30" fill="${C.acento}" stroke="${C.tinta}" stroke-width="8"/>`;
  for (let i = 0; i < 11; i++) e += `<circle cx="${f((rnd(i) - .5) * (w - 70))}" cy="${f((rnd(i + 9) - .5) * (h - 60))}" r="${f(10 + rnd(i + 3) * 12)}" fill="#E39A12"/>`;
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})">${e}</g>`;
}
function cojin(x, y, s, k) {   // k 0 = lleno, 1 = vacío y arrugado
  const pts = []; const n = 64;
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * Math.PI, r0 = 210 - 40 * k;
    const sq = 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 4) + Math.pow(Math.abs(Math.sin(a)), 4), .25);
    const wob = 18 * k * Math.sin(a * 9 + 1) + 10 * k * Math.sin(a * 17);
    pts.push([(r0 * sq + wob) * Math.cos(a), (r0 * sq * (1 - .25 * k) + wob) * Math.sin(a)]);
  }
  let c = `<path d="M${pts.map(p => f(p[0]) + ' ' + f(p[1])).join(' L')} Z" fill="${C.grisC}" stroke="${C.tinta}" stroke-width="8" stroke-linejoin="round"/>`;
  if (k > .2) for (let i = 0; i < 5; i++) c += `<path d="M${-120 + i * 60} ${f(-60 + rnd(i) * 40)} q20 40 0 ${f(80 + rnd(i + 2) * 40)}" fill="none" stroke="${C.tinta}" stroke-width="5" stroke-linecap="round" opacity="${f(clamp((k - .2) * 1.5) * 100) / 100}"/>`;
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})">${c}</g>`;
}
function neumatico(x, y, r, ang) {
  let t = `<circle r="${r}" fill="${C.tinta}"/><circle r="${r * .55}" fill="${C.grisM}" stroke="${C.tinta}" stroke-width="8"/><circle r="${r * .15}" fill="${C.tinta}"/>`;
  for (let i = 0; i < 16; i++) t += `<rect x="${-r * .06}" y="${-r - 2}" width="${r * .12}" height="${r * .22}" fill="${C.papel}" transform="rotate(${i * 22.5 + ang})"/>`;
  return `<g transform="translate(${f(x)},${f(y)})">${t}</g>`;
}
function huella(x, y, s, o = {}) {   // yema con su dibujo de arrugas (siempre el mismo con la misma semilla)
  let h = `<path d="M-90 120 V-30 A90 100 0 0 1 90 -30 V120" fill="${PIEL}" stroke="${C.tinta}" stroke-width="8"/>`;
  for (let i = 0; i < 6; i++) { const yy = -70 + i * 28; h += `<path d="M-70 ${yy} q${f(20 + rnd(i) * 15)} ${f(-14 - rnd(i + 5) * 10)} 45 0 t45 ${f(-6 + rnd(i + 7) * 12)} t45 0" fill="none" stroke="${o.c || C.tinta}" stroke-width="6" stroke-linecap="round"/>`; }
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})">${h}</g>`;
}

const ESCENAS = {
  // 1 · Gancho: dedos de pasa en la bañera. «No es por el agua».
  s1(u, T, tc) {
    const tNo = tc('no es por el agua');
    let s = panel(PX, PY, PW, PH);
    s += banera(475, 1300, 1.25, u);
    s += monigote({ x: 330, y: 1290, s: 1.0, cara: 'sorpresa', brazos: 'arriba' });
    // zoom a la mano arrugada
    const k = pop(u, .2, .5);
    s += `<circle cx="660" cy="860" r="${f(210 * k)}" fill="${C.papel}" stroke="${C.tinta}" stroke-width="8"/>`;
    if (k > .3) s += `<clipPath id="zm"><circle cx="660" cy="860" r="200"/></clipPath><g clip-path="url(#zm)">${manoA(660, 1010, 1.05, { arr: clamp(u / 1.5) })}</g>`;
    s += linea(560, 1000, 400, 1010, { w: 5, dash: '10 10' });
    if (T > tNo - .1) { const kk = pop(T, tNo); s += gotaA(220, 760, 2.2 * kk) + linea(150, 690, 290, 830, { c: C.rojo, w: 14 * kk }) + linea(290, 690, 150, 830, { c: C.rojo, w: 14 * kk }); }
    return `<g opacity="${ent(u + 1)}">${s}</g>`;
  },

  // 2 · Lo que se creía: la piel como una esponja.
  s2(u, T, tc) {
    const tEs = tc('esponja');
    let s = panel(PX, PY, PW, PH) + etiquetaCaja('LO QUE SE CREÍA', 475, 650, { size: 44, fill: C.grisC });
    const k = eio(prog(T, tEs, tEs + 1.2));
    s += esponja(475, 1050, 1.2 * Math.max(.001, pop(u, .1)), k);
    for (let i = 0; i < 5; i++) { const ph = (u * .8 + i / 5) % 1; s += gotaA(300 + i * 90, 760 + ph * 200, .9 * (1 - ph * .5)); }
    s += txt('?', 800, 1380, { size: 160, w: 700, op: prog(T, tEs + .6, tEs + .9) });
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 3 · Años 30: con el nervio cortado, el dedo se queda liso (pantalla partida).
  s3(u, T, tc) {
    const t30 = tc('años 30'), tNe = tc('nervio de la mano'), tCo = tc('cortado'), tLi = tc('lisos');
    let s = `<defs>${clip('ci', IZQ.x, PY, IZQ.w, PH)}${clip('cd', DER.x, PY, DER.w, PH)}</defs>`;
    const arr = eio(prog(T, tLi - .3, tLi + .8));
    const nerv = T > tNe - .1;
    for (const [P, id, cort] of [[IZQ, 'ci', false], [DER, 'cd', true]]) {
      s += `<g clip-path="url(#${id})">${panel(P.x, PY, P.w, PH, cort ? '#E2DFD9' : '#EFE8D6')}`;
      s += `<rect x="${P.x}" y="1180" width="${P.w}" height="320" fill="${AGUA}" opacity=".8"/>`;
      s += manoA(P.c, 1290, 1.0, { arr: cort ? 0 : arr, nervio: nerv ? (cort && T > tCo - .1 ? 'cortado' : 'ok') : null });
      s += `<path d="M${P.x} 1180 q30 -14 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0" fill="none" stroke="${AGUA2}" stroke-width="8"/></g>`;
    }
    s += separador();
    if (T > t30 - .1) s += etiquetaCaja('AÑOS 30', 475, 660, { k: pop(T, t30), size: 54, rot: -3 });
    if (T > tLi - .1) s += etiquetaCaja('ARRUGADOS', IZQ.c, 1450, { k: pop(T, tLi), size: 42 }) + etiquetaCaja('LISOS', DER.c, 1450, { k: pop(T, tLi + .15), size: 42, fill: C.grisC });
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 4 · El sistema nervioso da la orden: señal del cerebro a la mano.
  s4(u, T, tc) {
    const tSN = tc('sistema nervioso');
    let s = panel(PX, PY, PW, PH);
    s += monigote({ x: 360, y: 1440, s: 1.3, brazos: 'senalar', mira: 1, cara: 'feliz' });
    // camino del nervio: cabeza → hombro → mano
    const path = [[360, 900], [360, 1010], [360, 1040], [440, 1060], [520, 1040]];
    const k = prog(T, tSN - .4, tSN + .6);
    s += trazo(path, 1, { c: C.acento, w: 10, op: .5 }).svg;
    const p = trazo(path, Math.max(.001, k), { c: C.acento, w: 12 });
    s += p.svg + `<circle cx="${f(p.fin[0])}" cy="${f(p.fin[1])}" r="18" fill="${C.acento}" stroke="${C.tinta}" stroke-width="6"/>`;
    s += g(manoA(0, 0, .9, { arr: clamp((k - .7) * 3), rot: 90 }), `translate(700,1040) scale(${f(ent(u) * 100) / 100})`);
    s += bocadillo(360, 700, 340, 120, txt('¡Arrugad!', 0, 18, { size: 54, w: 700 }), { k: pop(u, .3) });
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 5 · Corte de la yema: los vasos se estrechan y la piel se frunce.
  s5(u, T, tc) {
    const tVa = tc('vasos sanguíneos'), tVo = tc('volumen'), tFr = tc('frunce');
    let s = panel(PX, PY, PW, PH) + etiquetaCaja('YEMA POR DENTRO', 475, 650, { size: 42, fill: C.grisC });
    const kv = eio(prog(T, tVa, tVo + .2)), kf = eio(prog(T, tVo, tFr + .5));
    // piel (arriba ondulada) y tejido
    let top = 'M90 900'; for (let x = 90; x <= 860; x += 10) top += ` L${x} ${f(900 + 28 * kf * Math.sin((x - 90) / 770 * 2 * Math.PI * 6))}`;
    s += `<path d="${top} L860 1420 L90 1420 Z" fill="${PIEL}" stroke="${C.tinta}" stroke-width="8" stroke-linejoin="round"/>`;
    s += linea(90, 980 + 10 * kf, 860, 980 + 10 * kf, { c: '#E6B796', w: 5, dash: '14 10' });
    // vasos
    for (let i = 0; i < 3; i++) { const y = 1110 + i * 100, h = lerp(56, 18, kv); s += `<rect x="130" y="${f(y - h / 2)}" width="690" height="${f(h)}" rx="${f(h / 2)}" fill="${SANGRE}" stroke="${C.tinta}" stroke-width="6"/>`; }
    if (T > tVa) s += flecha(890, 1060, 890, 1140, { w: 8, h: 22 }) + flecha(890, 1360, 890, 1280, { w: 8, h: 22 });
    if (T > tVa - .1) s += etiquetaCaja('vasos', 230, 1450, { k: pop(T, tVa), size: 40, fill: C.blanco });
    if (T > tFr - .1) s += etiquetaCaja('¡pliegues!', 600, 830, { k: pop(T, tFr), size: 46, rot: -4 });
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 6 · Analogía: funda de cojín con menos relleno.
  s6(u, T, tc) {
    const tRe = tc('relleno'), tPl = tc('pliegues');
    let s = panel(PX, PY, PW, PH);
    const k = eio(prog(T, tRe, tPl + .4));
    s += cojin(475, 1080, 1.25, k);
    if (T > tRe) for (let i = 0; i < 4; i++) { const ph = clamp((T - tRe - i * .2) / .9); if (ph > 0 && ph < 1) s += `<circle cx="${f(475 + (i - 1.5) * 60 + ph * 40)}" cy="${f(1080 + ph * 420)}" r="${f(22 * (1 - ph))}" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="5"/>`; }
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 7 · Los médicos lo usan como prueba del nervio.
  s7(u, T, tc) {
    const tPr = tc('prueba'), tNF = tc('nervio funciona');
    let s = panel(PX, PY, PW, PH);
    s += monigote({ x: 260, y: 1440, s: 1.2, brazos: 'senalar', mira: 1, cara: 'feliz' });
    s += `<rect x="215" y="1180" width="90" height="70" rx="10" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="6"/><path d="M260 1193 v44 M238 1215 h44" stroke="${C.rojo}" stroke-width="10"/>`;
    const k = pop(T, tPr - .1);
    let c = `<rect x="-200" y="-260" width="400" height="520" rx="20" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="8"/>` + txt('PRUEBA', 0, -190, { size: 50, w: 700 }) + txt('DE ARRUGAS', 0, -135, { size: 40, w: 600 });
    c += manoA(0, 180, .62, { arr: 1 });
    const ch = prog(T, tNF, tNF + .35);
    if (ch > 0) c += `<circle cx="140" cy="200" r="52" fill="${C.acento}" stroke="${C.tinta}" stroke-width="6"/>` + (trazo([[115, 200], [135, 222], [168, 178]], ch, { w: 11 }).svg || '');
    s += g(c, `translate(640,1080) scale(${f(k * 100) / 100}) rotate(3)`);
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 8 · Hipótesis: como el dibujo de un neumático para agarrar en mojado.
  s8(u, T, tc) {
    const tSi = tc('sirve'), tNe = tc('neumático'), tMo = tc('en mojado');
    let s = panel(PX, PY, PW, PH);
    if (T > tSi - .1 && T < tNe - .2) s += txt('?', 475, 1150, { size: 300, w: 700, op: pop(T, tSi) });
    if (T > tNe - .2) {
      const k = pop(T, tNe - .1);
      s += g(neumatico(0, 0, 210, -u * 60), `translate(300,1050) scale(${f(k * 100) / 100})`);
      s += txt('=', 535, 1080, { size: 120, w: 700, op: k });
      s += huella(740, 1100, 1.15 * k);
      s += etiquetaCaja('HIPÓTESIS', 475, 680, { k: pop(T, tNe + .3), size: 46, fill: C.grisC });
    }
    if (T > tMo - .1) for (let i = 0; i < 6; i++) { const ph = (u * 1.2 + i / 6) % 1; s += gotaA(160 + i * 120 + Math.sin(i) * 20, 1330 + ph * 120, .8 * (1 - ph)); }
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 9 · 2013 sí / 2014 no: el debate sigue abierto.
  s9(u, T, tc) {
    const t13 = tc('2013'), tSi = tc('que sí'), tSig = tc('Al año siguiente'), tNo = tc('no vio'), tDe = tc('sigue *abierto*'.replace(/\*/g, ''));
    let s = `<defs>${clip('ki', IZQ.x, PY, IZQ.w, PH)}${clip('kd', DER.x, PY, DER.w, PH)}</defs>`;
    s += `<g clip-path="url(#ki)">${panel(IZQ.x, PY, IZQ.w, PH, '#EFE8D6')}`;
    s += txt('2013', IZQ.c, 700, { size: 70, w: 700 });
    s += `<rect x="90" y="1060" width="325" height="200" rx="20" fill="${AGUA}" stroke="${C.tinta}" stroke-width="6"/>`;
    for (let i = 0; i < 5; i++) { const mv = T > t13 ? ((u * .9 + i * .2) % 1) : 0; s += `<circle cx="${f(130 + i * 60 + mv * 30)}" cy="${f(1180 - Math.sin(mv * Math.PI) * 120)}" r="22" fill="${i % 2 ? C.acento : C.grisM}" stroke="${C.tinta}" stroke-width="5"/>`; }
    if (T > tSi - .1) s += etiquetaCaja('✓ SÍ', IZQ.c, 900, { k: pop(T, tSi), size: 58 });
    s += '</g>';
    s += `<g clip-path="url(#kd)">${panel(DER.x, PY, DER.w, PH, '#E2DFD9')}`;
    if (T > tSig - .1) {
      const k = ent(T - tSig);
      s += `<g opacity="${f(k * 100) / 100}">` + txt('2014', DER.c, 700, { size: 70, w: 700 }) + `<rect x="535" y="1060" width="325" height="200" rx="20" fill="${AGUA}" stroke="${C.tinta}" stroke-width="6"/>`;
      for (let i = 0; i < 5; i++) s += `<circle cx="${575 + i * 60}" cy="1180" r="22" fill="${i % 2 ? C.acento : C.grisM}" stroke="${C.tinta}" stroke-width="5"/>`;
      s += '</g>';
      if (T > tNo - .1) s += etiquetaCaja('✗ NO', DER.c, 900, { k: pop(T, tNo), size: 58, fill: C.grisC });
    }
    s += '</g>' + separador();
    if (T > tDe - .2) s += sello(475, 1390, 'DEBATE', prog(T, tDe - .1, tDe + .15), C.tinta, -6);
    return `<g opacity="${ent(u)}">${s}</g>`;
  },

  // 10 · Remate: mismo dibujo cada vez, como una segunda huella. Cierre.
  s10(u, T, tc, esc) {
    const t25 = tc('2025'), tMD = tc('mismo dibujo'), tHu = tc('huella dactilar'), tBa = tc('bañera'), tFin = esc.b - 1.1;
    let s = panel(PX, PY, PW, PH);
    const k1 = pop(T, tc('curioso')), k2 = pop(T, tMD - .3);
    if (T > t25 - .1 && T < tc('huella dactilar') - .1) s += etiquetaCaja('ESTUDIO 2025', 475, 700, { k: pop(T, t25), size: 50, fill: C.grisC });
    s += g(huella(0, 0, 1.25) + txt('DÍA 1', 0, 200, { size: 44, w: 700 }), `translate(260,1060) scale(${f(Math.max(.001, k1) * 100) / 100})`);
    s += g(huella(0, 0, 1.25) + txt('DÍA 2', 0, 200, { size: 44, w: 700 }), `translate(690,1060) scale(${f(Math.max(.001, k2) * 100) / 100})`);
    if (T > tMD) s += etiquetaCaja('=', 475, 1060, { k: pop(T, tMD + .2), size: 90 });
    if (T > tHu - .1) { const kk = eio(prog(T, tHu, tHu + .5)); s += `<g opacity="${f(kk * 100) / 100}">` + etiquetaCaja('2.ª HUELLA', 475, 700, { size: 54, rot: -3 }) + '</g>'; }
    if (T > tBa - .1) s += g(banera(0, 0, .55, u), `translate(475,1400) scale(${f(pop(T, tBa) * 100) / 100})`);
    const kf = prog(T, tFin, tFin + .35);
    if (kf > 0) s += `<rect width="1080" height="1920" fill="${C.papel}" opacity="${f(kf * .94 * 100) / 100}"/>` + g(`<rect x="-330" y="-110" width="660" height="220" rx="40" fill="${C.acento}" stroke="${C.tinta}" stroke-width="10"/>` + txt('¿Y eso cómo va?', 0, 26, { size: 78, w: 700 }), `translate(${CX},1000) scale(${f(back(kf) * 100) / 100}) rotate(-3)`);
    return { svg: `<g opacity="${ent(u)}">${s}</g>`, sinSubs: kf > .5 };
  },
};

ESCENAS.portada = function () {
  let s = `<defs>${clip('pi', IZQ.x, 640, IZQ.w, 860)}${clip('pd', DER.x, 640, DER.w, 860)}</defs>`;
  for (const [P, id, arr, lab, fill] of [[IZQ, 'pi', 0, 'SECO', '#EFE8D6'], [DER, 'pd', 1, 'EN REMOJO', '#E2DFD9']]) {
    s += `<g clip-path="url(#${id})">${panel(P.x, 640, P.w, 860, fill)}<rect x="${P.x}" y="1240" width="${P.w}" height="260" fill="${arr ? AGUA : 'none'}" opacity=".8"/>${manoA(P.c, 1300, 1.1, { arr })}</g>`;
    s += etiquetaCaja(lab, P.c, 1450, { size: 40, fill: arr ? C.acento : C.grisC });
  }
  s += separador();
  s += txt('¿Por qué se arrugan', CX, 330, { size: 88, w: 700 }) + txt('los', CX - 250, 465, { size: 88, w: 700 });
  s += etiquetaCaja('DEDOS?', CX + 60, 440, { size: 104, rot: -3 });
  return { svg: s, sinSubs: true };
};

function SFX(tc, TI, tramos) {
  const e = [], add = (t, tipo, vol = 1) => e.push({ t: +t.toFixed(3), tipo, vol });
  tramos.slice(1).forEach(x => add(x.a + .02, 'whoosh', .5));
  add(.2, 'pop', .7); add(tc('no es por el agua'), 'golpe', .8);
  add(tc('esponja'), 'estira', .5); add(tc('años 30'), 'golpe', .6); add(tc('nervio de la mano'), 'brillo', .4); add(tc('cortado'), 'sello', .7); add(tc('lisos'), 'pop', .6);
  add(tc('sistema nervioso') - .4, 'bip', .5); add(tc('vasos sanguíneos'), 'estira', .5); add(tc('frunce'), 'pop', .7);
  add(tc('relleno'), 'whoosh', .4); add(tc('pliegues'), 'pop', .6); add(tc('prueba'), 'pop', .6); add(tc('nervio funciona'), 'tic', .9);
  add(tc('sirve'), 'pop', .5); add(tc('neumático'), 'whoosh', .5); add(tc('en mojado'), 'gota', .6);
  add(tc('que sí'), 'ding', .5); add(tc('no vio'), 'tic', .7); add(tc('sigue abierto') - .1, 'sello', .9);
  add(tc('2025'), 'pop', .6); add(tc('mismo dibujo'), 'pop', .6); add(tc('huella dactilar'), 'brillo', .6); add(tc('bañera'), 'gota', .7);
  add(tramos[tramos.length - 1].b - 1.1, 'cierre', .8);
  return e.sort((a, b) => a.t - b.t);
}
if (typeof module !== 'undefined') module.exports = { ESCENAS, SFX };
