// Vídeo 001 — Por qué caminamos en círculos. Estilo A (monigotes, pantalla partida).
// Cada escena: (u = tiempo local, T = tiempo global, tc = tiempo de un trozo de subtítulo) → SVG.
// Zona de dibujo: x 40–910, y 560–1500.

const PX = 40, PY = 560, PW = 870, PH = 940;          // panel completo
const IZQ = { x: 40, w: 425, c: 252 }, DER = { x: 485, w: 425, c: 697 };

function clip(id, x, y, w, h) { return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="34"/></clipPath>`; }
function separador() { return `<line x1="475" y1="${PY + 30}" x2="475" y2="${PY + PH - 30}" stroke="${C.tinta}" stroke-width="6" stroke-dasharray="18 14"/>`; }
function entrada(u) { return eout(prog(u, 0, .35)); }   // aparición suave de cada escena

// Bosque que pasa de lado (parallax) dentro de un panel
function bosqueLateral(P, u, vel, sueloY) {
  let s = '';
  for (let i = 0; i < 5; i++) { const span = P.w + 260; const x = P.x - 130 + (((i * 150 + 40 - u * vel * .45) % span) + span) % span; s += arbol(x, sueloY - 90, .4, i + 1, { op: .4 }); }
  for (let i = 0; i < 3; i++) { const span = P.w + 330; const x = P.x - 165 + (((i * 250 + 60 - u * vel) % span) + span) % span; s += arbol(x, sueloY + 4, .72, i, { op: .5 }); }
  return s;
}

// Camino en bucle (trocoide): parece que avanzas, pero vas dando vueltas
function caminoBucle(cx, y0, R = 95, V = 700, vueltas = 2.3, n = 260) {
  const pts = [], w = 2 * Math.PI * vueltas;
  for (let i = 0; i <= n; i++) { const s = i / n, ph = w * Math.pow(s, 1.25); pts.push([cx + R * (1 - Math.cos(ph)), y0 - V * s - R * Math.sin(ph)]); }
  return pts;
}
function caminoRecto(cx, y0, y1, n = 120) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const s = i / n; pts.push([cx + 20 * Math.sin(s * 7) + 9 * Math.sin(s * 17 + 1) + s * 26, lerp(y0, y1, s)]); }
  return pts;
}
const _cruces = {};
function cruces(pts, key) {
  if (_cruces[key]) return _cruces[key];
  const out = [];
  const I = (a, b, c, d) => { const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (Math.abs(den) < 1e-9) return null; const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den, s = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den; return (t >= 0 && t <= 1 && s >= 0 && s <= 1) ? [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])] : null; };
  for (let i = 0; i < pts.length - 1; i++) for (let j = i + 3; j < pts.length - 1; j++) { const p = I(pts[i], pts[i + 1], pts[j], pts[j + 1]); if (p && !out.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 30)) out.push(p); }
  out.sort((a, b) => b[1] - a[1]);
  return (_cruces[key] = out);
}
function cabezaArriba(p, prev, o = {}) {   // caminante visto desde arriba: punto «estás aquí»
  return `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="34" fill="${C.acento}" opacity=".35"/><circle cx="${f(p[0])}" cy="${f(p[1])}" r="19" fill="${C.acento}" stroke="${C.tinta}" stroke-width="7"/>`;
}
function texturaMapa(P, seed) {
  let s = '';
  for (let x = P.x + 40; x < P.x + P.w; x += 70) s += linea(x, PY, x, PY + PH, { c: C.grisM, w: 2, op: .35 });
  for (let y = PY + 40; y < PY + PH; y += 70) s += linea(P.x, y, P.x + P.w, y, { c: C.grisM, w: 2, op: .35 });
  return s;
}
function cerebro(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})" stroke="${C.tinta}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M-62 10 C-80 -30 -50 -70 -10 -62 C10 -84 60 -70 62 -36 C84 -20 76 22 50 30 C40 56 -10 60 -24 40 C-50 50 -72 34 -62 10 Z" fill="#F7C6C0"/><path d="M-30 -30 q14 10 4 26 M12 -46 q-6 18 10 26 M30 0 q-20 6 -14 26 M-40 14 q16 -8 26 6" fill="none" stroke-width="5"/></g>`;
}
function claqueta(x, y, s, cierre) {
  const ang = lerp(-28, 0, cierre);
  return `<g transform="translate(${x},${y}) scale(${s})" stroke="${C.tinta}" stroke-width="7" stroke-linejoin="round"><rect x="-110" y="-40" width="220" height="150" rx="10" fill="${C.tinta}"/><line x1="-80" y1="20" x2="80" y2="20" stroke="${C.papel}" stroke-width="6"/><line x1="-80" y1="60" x2="40" y2="60" stroke="${C.papel}" stroke-width="6"/><g transform="translate(-110,-40) rotate(${ang})"><rect x="0" y="-44" width="220" height="44" rx="6" fill="${C.papel}"/><path d="M30 -44 l-24 44 M80 -44 l-24 44 M130 -44 l-24 44 M180 -44 l-24 44" stroke-width="12"/></g></g>`;
}
function regla(x1, y1, x2, y2, w = 60, op = 1) {
  const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  let t = ''; for (let d = 20; d < L - 10; d += 26) t += `<line x1="${f(d)}" y1="${-w / 2}" x2="${f(d)}" y2="${-w / 2 + ((Math.round(d / 26) % 5) ? 16 : 30)}" stroke-width="4"/>`;
  return `<g transform="translate(${f(x1)},${f(y1)}) rotate(${f(a)})" stroke="${C.tinta}" opacity="${op}"><rect x="0" y="${-w / 2}" width="${f(L)}" height="${w}" rx="8" fill="${C.acento}" fill-opacity=".85" stroke-width="7"/>${t}</g>`;
}

const ESCENAS = {
  // 1 · Gancho: dos personas en el mismo bosque. Con sol vs nublado.
  s1(u, T, tc) {
    const suelo = 1390, k = entrada(u + 1);
    const tUno = tc('Solo'), tCielo = tc('el cielo'), tDif = tc('La diferencia');
    const pulso = 1 + .28 * Math.sin(Math.PI * prog(T, tCielo, tCielo + .6));
    let s = `<defs>${clip('ci', IZQ.x, PY, IZQ.w, PH)}${clip('cd', DER.x, PY, DER.w, PH)}</defs>`;
    // izquierda: sol
    s += `<g clip-path="url(#ci)">${panel(IZQ.x, PY, IZQ.w, PH, '#EFE8D6')}${sol(360, 700, 46, u, { s: pulso })}${bosqueLateral(IZQ, u, 120, suelo)}${linea(IZQ.x, suelo, IZQ.x + IZQ.w, suelo, { w: 7 })}`;
    s += monigote({ x: IZQ.c, y: suelo + 2, s: 1.0, fase: u * 6.5, mira: 1, cara: T > tUno ? 'feliz' : null }) + '</g>';
    // derecha: nublado
    const nb = Math.sin(Math.PI * prog(T, tCielo, tCielo + .6)) * 14;
    s += `<g clip-path="url(#cd)">${panel(DER.x, PY, DER.w, PH, '#E2DFD9')}${nube(600 + Math.sin(u * .6) * 10, 700 - nb, .75)}${nube(810 - Math.sin(u * .5) * 12, 760 - nb, .6)}${bosqueLateral(DER, u + 3, 120, suelo)}${linea(DER.x, suelo, DER.x + DER.w, suelo, { w: 7 })}`;
    s += monigote({ x: DER.c, y: suelo + 2, s: 1.0, fase: u * 6.5 + 1, mira: 1, rot: T > tUno ? 4 * Math.sin(u * 2) : 0, cara: T > tUno ? 'duda' : null });
    if (T > tUno) s += bocadillo(DER.c + 120, 960, 100, 100, txt('?', 0, 26, { size: 80, w: 700 }), { k: pop(T, tUno) });
    s += '</g>' + separador();
    if (T > tDif - .1) { s += etiquetaCaja('CON SOL', IZQ.c, 1455, { k: pop(T, tDif), size: 48 }) + etiquetaCaja('NUBLADO', DER.c, 1455, { k: pop(T, tDif + .15), size: 48, fill: C.grisC }); }
    return `<g opacity="${k}">${s}</g>`;
  },

  // 2 · El experimento: 2009, Max Planck, GPS, bosque y Sáhara.
  s2(u, T, tc) {
    const tSol = tc('Soltaron'), t09 = tc('2009'), tMP = tc('Max Planck'), tPr = tc('a prueba');
    const tGPS = tc('GPS'), tBos = tc('bosque', 1), tSah = tc('Sáhara'), tRec = tc('ir siempre');
    let s = panel(PX, PY, PW, PH);
    // A · carpeta del experimento
    const out = eio(prog(T, tSol - .25, tSol + .3));
    if (out < 1) {
      let c = `<rect x="-250" y="-330" width="500" height="660" rx="22" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="8"/><rect x="-90" y="-360" width="180" height="60" rx="14" fill="${C.grisM}" stroke="${C.tinta}" stroke-width="7"/>`;
      c += txt('EXPERIMENTO', 0, -220, { size: 52, w: 700, ls: 2 });
      for (let i = 0; i < 3; i++) c += linea(-170, -40 + i * 70, 170 - i * 50, -40 + i * 70, { c: C.grisC, w: 12 });
      if (T > t09 - .1) c += etiquetaCaja('2009', 0, -120, { k: pop(T, t09), size: 80, rot: -4 });
      if (T > tMP - .1) c += g(txt('Max Planck', 0, 210, { size: 64, w: 700 }) + txt('Alemania', 0, 270, { size: 40, w: 500, fill: C.gris }), escala(pop(T, tMP), 0, 230));
      const chk = prog(T, tPr, tPr + .35);
      if (chk > 0) c += `<rect x="150" y="150" width="70" height="70" rx="10" fill="${C.papel}" stroke="${C.tinta}" stroke-width="7"/>` + (trazo([[162, 185], [182, 207], [214, 160]], chk, { w: 11, c: C.rojo }).svg || '');
      s += g(c, `translate(${f(370 - out * 900)},${f(1030 + (1 - entrada(u + .0)) * 60)})`);
      s += monigote({ x: 760 + out * 400, y: 1440, s: 1.0, mira: -1, brazos: 'senalar', cara: 'feliz' });
    }
    // B · voluntario con GPS, bosque y desierto
    if (T > tSol - .25) {
      const ent = eout(prog(T, tSol - .1, tSol + .7));
      const yFig = lerp(1300, 1110, eio(prog(T, tBos - .2, tBos + .3)));
      const xFig = lerp(1050, CX, ent);
      const andando = ent < 1;
      if (T > tGPS - .1) {
        for (let i = 0; i < 3; i++) { const ph = ((u * 1.4 + i / 3) % 1); s += `<circle cx="${f(xFig + 66)}" cy="${f(yFig - 410)}" r="${f(20 + ph * 70)}" fill="none" stroke="${C.acento}" stroke-width="7" opacity="${f((1 - ph) * 100) / 100}"/>`; }
        s += etiquetaCaja('GPS', xFig + 200, yFig - 400, { k: pop(T, tGPS), size: 46 });
      }
      s += monigote({ x: xFig, y: yFig, s: 1.0, fase: andando ? u * 7 : null, mira: -1, mochila: true, cara: 'feliz' });
      if (T > tBos - .15) {
        const k1 = pop(T, tBos);
        let b = `<rect x="-190" y="-150" width="380" height="300" rx="24" fill="#E6EAD9" stroke="${C.tinta}" stroke-width="7"/>` + arbol(-110, 110, .5, 0) + arbol(0, 120, .62, 2) + arbol(115, 110, .48, 1) + txt('BOSQUE', 0, -100, { size: 40, w: 700 });
        s += g(b, `translate(250,1330) scale(${f(k1 * 100) / 100})`);
      }
      if (T > tSah - .15) {
        const k2 = pop(T, tSah);
        let b = `<defs><clipPath id="dz"><rect x="-190" y="-150" width="380" height="300" rx="24"/></clipPath></defs><g clip-path="url(#dz)"><rect x="-190" y="-150" width="380" height="300" fill="#F3E3C0"/>` + sol(110, -40, 30, u, {}) + duna(-80, 150, 330, 90, '#E8C98E') + duna(110, 150, 300, 70, '#DDB877') + `</g><rect x="-190" y="-150" width="380" height="300" rx="24" fill="none" stroke="${C.tinta}" stroke-width="7"/>` + txt('SÁHARA', 0, -100, { size: 40, w: 700 });
        s += g(b, `translate(700,1330) scale(${f(k2 * 100) / 100})`);
      }
      if (T > tRec - .1) { const kk = eout(prog(T, tRec, tRec + .6)); s += flecha(110, 640, lerp(110, 860, kk), 640, { w: 14, h: 46, c: C.tinta }); }
    }
    return s;
  },

  // 3 · Resultados vistos desde arriba: con sol casi recto; nublado, en bucles.
  s3(u, T, tc) {
    const tS = tc('Con el *sol*'.replace(/\*/g, '')), tFinS = tc.fin('el rumbo'), tN = tc('nublado'), tCr = tc('Algunos cruzaron'), tPC = tc('propio camino');
    let s = `<defs>${clip('mi', IZQ.x, PY, IZQ.w, PH)}${clip('md', DER.x, PY, DER.w, PH)}</defs>`;
    const pl = caminoRecto(IZQ.c - 10, 1385, 700), pb = caminoBucle(DER.c - 95, 1385, 95, 640);
    // izquierda
    s += `<g clip-path="url(#mi)">${panel(IZQ.x, PY, IZQ.w, PH, '#EFE8D6')}${texturaMapa(IZQ, 3)}`;
    const kl = eio(prog(T, tS, tFinS));
    const a = trazo(pl, Math.max(kl, .001), { w: 11, dash: '2 22' });
    s += a.svg + cabezaArriba(a.fin, a.prev) + '</g>';
    s += sol(110, 660, 34, u, { s: .9 });
    // derecha
    s += `<g clip-path="url(#md)">${panel(DER.x, PY, DER.w, PH, '#E2DFD9')}${texturaMapa(DER, 11)}`;
    const kr = eio(prog(T, tN, tCr + .2));
    const b = trazo(pb, Math.max(kr, .001), { w: 11, dash: '2 22' });
    s += b.svg;
    if (T > tPC - .1) cruces(pb, 'b').forEach((p, i) => { const k = pop(T, tPC + i * .22, .3); if (k > 0) s += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(26 * k)}" fill="${C.acento}" fill-opacity=".9" stroke="${C.tinta}" stroke-width="6"/>`; });
    s += cabezaArriba(b.fin, b.prev) + '</g>';
    s += nube(850, 650, .48);
    s += separador();
    s += etiquetaCaja('CON SOL', IZQ.c, 1440, { size: 40 }) + etiquetaCaja('NUBLADO', DER.c, 1440, { size: 40, fill: C.grisC });
    return `<g opacity="${entrada(u)}">${s}</g>`;
  },

  // 4 · Con los ojos vendados: círculos pequeños.
  s4(u, T, tc) {
    const tV = tc('vendados'), t20 = tc('20 metros');
    const cx = CX, cy = 1150, rx = 300, ry = 105;
    let s = panel(PX, PY, PW, PH);
    s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${C.grisC}" fill-opacity=".35" stroke="${C.tinta}" stroke-width="7" stroke-dasharray="4 22" stroke-linecap="round"/>`;
    const a0 = Math.PI / 2 + .3, av = 1.05, a = a0 + u * av;
    // huellas ya recorridas
    for (let q = a0; q < a - .12; q += .21) { const x = cx + rx * Math.cos(q), y = cy + ry * Math.sin(q); s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="9" ry="5" fill="${C.tinta}" opacity=".55"/>`; }
    const x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a), depth = (Math.sin(a) + 1) / 2;
    const mira = Math.sin(a) > 0 ? -1 : 1;
    s += monigote({ x, y: y + 4, s: .72 + .3 * depth, fase: u * 7, mira, venda: true });
    if (T > tV - .1) s += bocadillo(x + 130, y - 400 * (.72 + .3 * depth), 100, 100, txt('?', 0, 26, { size: 80, w: 700 }), { k: pop(T, tV) * (1 - prog(T, t20 - .3, t20)) });
    if (T > t20 - .15) {
      const k = eout(prog(T, t20, t20 + .45)), yy = cy + ry + 95;
      s += linea(cx - rx * k, yy, cx + rx * k, yy, { w: 7 }) + linea(cx - rx * k, yy - 22, cx - rx * k, yy + 22, { w: 7 }) + linea(cx + rx * k, yy - 22, cx + rx * k, yy + 22, { w: 7 });
      s += etiquetaCaja('menos de 20 m', cx, yy + 2, { k: pop(T, t20 + .2), size: 46 });
    }
    return `<g opacity="${entrada(u)}">${s}</g>`;
  },

  // 5 · ¿Una pierna más larga? Mito.
  s5(u, T, tc) {
    const tP = tc('pierna más larga'), tC = tc('comprobaron'), tN = tc('No es eso');
    let s = panel(PX, PY, PW, PH);
    const crece = eio(prog(T, tP, tP + .5)) * (1 - eio(prog(T, tN + .15, tN + .55)));
    s += linea(PX + 60, 1440, PX + PW - 60, 1440, { w: 7 });
    s += monigote({ x: CX - 60, y: 1440, s: 1.3, pose: 'abierto', pierna: 60 * crece, suela: crece > .05 ? 46 * crece : 0, cara: T > tN ? 'sorpresa' : (crece > .3 ? 'duda' : null) });
    if (T > tC - .1) {
      const k = pop(T, tC);
      s += g(regla(0, 0, 0, -540, 70), `translate(${CX + 220},1440) scale(${f(k * 100) / 100})`);
      // marcas de medida en las dos piernas
      s += g(linea(CX - 200, 1268, CX + 190, 1268, { c: C.rojo, w: 6, dash: '14 12' }), '', `opacity="${f(prog(T, tC + .3, tC + .6) * 100) / 100}"`);
    }
    if (T > tN - .1) s += sello(CX, 760, 'MITO', prog(T, tN, tN + .25), C.rojo, -10);
    return `<g opacity="${entrada(u)}">${s}</g>`;
  },

  // 6 · Analogía: una raya sin regla se tuerce poco a poco.
  s6(u, T, tc) {
    const tR = tc('una raya'), tSR = tc('sin regla'), tT = tc('se tuerce'), tCu = tc('curva'), tFin = tc.fin('curva');
    let s = panel(PX, PY, PW, PH);
    s += `<g transform="rotate(-2 475 1030)"><rect x="90" y="640" width="770" height="780" rx="10" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="7"/>`;
    for (let y = 720; y < 1400; y += 60) s += linea(110, y, 840, y, { c: '#c9d6ea', w: 3 });
    s += '</g>';
    // puntos de la raya: cada trocito gira 6° más
    const n = 12, Ls = 58, pts = [[150, 1250]]; let h = 0;
    for (let i = 0; i < n; i++) { const p = pts[pts.length - 1]; pts.push([p[0] + Ls * Math.cos(rad(h)), p[1] + Ls * Math.sin(rad(h))]); h -= 6.5; }
    // objetivo: recta discontinua
    s += linea(150, 1250, 830, 1250, { c: C.grisM, w: 6, dash: '16 14' });
    const k = eio(prog(T, tR, tCu - .1));
    const r = trazo(pts, Math.max(k, .001), { w: 12 });
    s += r.svg;
    if (T > tT) { for (let i = 1; i < n; i++) { const kk = pop(T, tT + i * .07, .25); if (k * n > i + .3 && kk > 0) s += `<circle cx="${f(pts[i][0])}" cy="${f(pts[i][1])}" r="${f(11 * kk)}" fill="${C.acento}" stroke="${C.tinta}" stroke-width="5"/>`; } }
    // lápiz en la punta
    const a = Math.atan2(r.fin[1] - r.prev[1], r.fin[0] - r.prev[0]) * 180 / Math.PI;
    s += `<g transform="translate(${f(r.fin[0])},${f(r.fin[1])}) rotate(${f(a - 125)})" stroke="${C.tinta}" stroke-width="6" stroke-linejoin="round"><path d="M0 0 l14 -34 h-28 z" fill="#E9CFA0"/><rect x="-14" y="-200" width="28" height="166" fill="${C.acento}"/><rect x="-14" y="-226" width="28" height="26" fill="#F7A3A3"/></g>`;
    // regla tachada
    if (T > tSR - .1) { const kk = pop(T, tSR); s += g(regla(-150, 0, 150, 0, 56) + linea(-170, -60, 170, 60, { c: C.rojo, w: 14 }), `translate(470,760) scale(${f(kk * 100) / 100})`); }
    if (T > tCu - .1) s += etiquetaCaja('curva', pts[n][0] + 60, pts[n][1] - 70, { k: pop(T, tCu), size: 50, rot: -6 });
    return `<g opacity="${entrada(u)}">${s}</g>`;
  },

  // 7 · El cerebro recalcula con cada paso; los errores se suman.
  s7(u, T, tc) {
    const tCe = tc('cerebro'), tL = tc('lejano'), tE = tc('errores'), tSu = tc('sumando');
    let s = panel(PX, PY, PW, PH);
    const cambio = eio(prog(T, tL - .3, tL + .2));
    if (cambio < 1) {
      let a = monigote({ x: 250, y: 1440, s: 1.15, fase: u * 6.5, mira: 1 });
      a += linea(PX + 60, 1440, PX + PW - 60, 1440, { w: 7 });
      const fl = 14 * Math.sin(u * 3.1) + 8 * Math.sin(u * 7.3);
      let inner = `<g transform="translate(70,0) rotate(${f(fl)})">${flecha(-90, 0, 90, 0, { w: 14, h: 40 })}</g>` + txt('¿recto?', 70, 105, { size: 44, w: 600 });
      if (T > tCe - .1) inner += g(cerebro(0, 0, .95), `translate(-110,-10) scale(${f(pop(T, tCe) * 100) / 100})`);
      a += bocadillo(620, 820, 520, 320, inner, { k: pop(T, tc('Con cada'), .4) });
      s += `<g opacity="${f((1 - cambio) * 100) / 100}">${a}</g>`;
    }
    if (cambio > 0) {
      // vista desde arriba: cada paso se desvía un poco más
      const t0 = tL - .1, dt = .26, pasos = Math.floor(clamp((T - t0) / dt, 0, 30));
      let b = texturaMapa({ x: PX, w: PW }, 21) + nube(820, 660, .5);
      let p = [CX - 120, 1440], h = -90, desv = 0;
      for (let i = 0; i < pasos; i++) {
        const err = 3 + rnd(i * 1.7) * 2; h += err; desv += err;
        const side = i % 2 ? 1 : -1, nx = p[0] + 58 * Math.cos(rad(h)), ny = p[1] + 58 * Math.sin(rad(h));
        const ox = Math.cos(rad(h + 90)) * 18 * side, oy = Math.sin(rad(h + 90)) * 18 * side;
        b += `<ellipse cx="${f(nx + ox)}" cy="${f(ny + oy)}" rx="12" ry="20" transform="rotate(${f(h + 90)} ${f(nx + ox)} ${f(ny + oy)})" fill="${C.tinta}"/>`;
        p = [nx, ny];
      }
      b += linea(CX - 120, 1440, CX - 120, 640, { c: C.grisM, w: 6, dash: '16 14' });
      if (T > tE - .1) { const big = 1 + .25 * Math.sin(Math.PI * prog(T, tSu, tSu + .5)); b += etiquetaCaja(`desvío: ${Math.round(desv)}°`, 300, 650, { k: pop(T, tE) * big, size: 48 }); }
      s += `<g opacity="${f(cambio * 100) / 100}">${b}</g>`;
    }
    return `<g opacity="${entrada(u)}">${s}</g>`;
  },

  // 8 · El sol hace de regla. Y en las películas, el perdido vuelve al mismo árbol.
  s8(u, T, tc) {
    const tRe = tc('hace de'), tPe = tc('películas'), tPi = tc('el que se pierde'), tMA = tc('mismo árbol');
    let s = panel(PX, PY, PW, PH);
    const cambio = eio(prog(T, tPe - .35, tPe + .05));
    if (cambio < 1) {
      let a = sol(CX, 720, 60, u, { s: 1.1 }) + linea(PX + 40, 790, PX + PW - 40, 790, { w: 7 });
      const kr = eout(prog(T, tRe, tRe + .5));
      if (kr > 0) a += regla(CX, 1350, CX, lerp(1350, 830, kr), 64, .95);
      a += monigote({ x: CX, y: 1440 - 60 * prog(u, 0, 4), s: 1.0 - .15 * prog(u, 0, 4), fase: u * 6.5, mira: 0, cara: 'feliz' });
      s += `<g opacity="${f((1 - cambio) * 100) / 100}">${a}</g>`;
    }
    if (cambio > 0) {
      let b = '';
      for (let i = 0; i < 5; i++) b += arbol(110 + i * 180, 1060 + (i % 2) * 40, .5, i + 1, { op: .6 });
      const xA = 640, yA = 1340;
      // camino perdido que vuelve al árbol marcado
      const E = [xA - 190, yA + 40]; const loop = []; for (let i = 0; i <= 120; i++) { const q = i / 120, ang = Math.PI * 2 * q; loop.push([E[0] + 300 * Math.sin(ang) * (1 - .1 * q) * (Math.sin(ang) > 0 ? .35 : 1), E[1] - 200 * (1 - Math.cos(ang)) * .5]); }
      const kp = eio(prog(T, tPi, tMA + .1));
      const r = trazo(loop, Math.max(kp, .001), { w: 10, dash: '2 22' });
      b += r.svg;
      b += arbol(xA, yA, .85, 0, { marca: true });
      const fin = T > tMA;
      b += monigote({ x: r.fin[0], y: r.fin[1], s: .82, fase: fin ? null : u * 7, mira: r.fin[0] > r.prev[0] ? 1 : -1, cara: fin ? 'sorpresa' : null });
      if (fin) b += bocadillo(r.fin[0] - 40, r.fin[1] - 420, 340, 110, txt('¡Otra vez!', 0, 18, { size: 54, w: 700 }), { k: pop(T, tMA) });
      const kc = pop(T, tPe, .3), cierre = prog(T, tPe + .25, tPe + .4);
      b += g(claqueta(0, 0, 1, cierre), `translate(190,690) scale(${f(kc * 100) / 100}) rotate(-6)`);
      s += `<g opacity="${f(cambio * 100) / 100}">${b}</g>`;
    }
    return `<g opacity="${entrada(u)}">${s}</g>`;
  },

  // 9 · Remate: sin sol, tú harías lo mismo. Cierre con la marca del canal.
  s9(u, T, tc, esc) {
    const tSS = tc('Sin *sol*'.replace(/\*/g, '')), tTu = tc('tú harías'), tFin = esc.b - 1.15;
    let s = `<defs>${clip('fi', IZQ.x, PY, IZQ.w, PH)}${clip('fd', DER.x, PY, DER.w, PH)}</defs>`;
    const pl = caminoRecto(IZQ.c - 10, 1385, 700), pb = caminoBucle(DER.c - 95, 1385, 95, 640);
    s += `<g clip-path="url(#fi)">${panel(IZQ.x, PY, IZQ.w, PH, '#EFE8D6')}${trazo(pl, 1, { w: 11, dash: '2 22' }).svg}${monigote({ x: IZQ.c, y: 1250, s: .85, cara: 'feliz' })}</g>`;
    // a la derecha, una nube tapa el sol
    const tapa = eio(prog(T, tSS, tSS + .6));
    s += `<g clip-path="url(#fd)">${panel(DER.x, PY, DER.w, PH, '#E2DFD9')}${trazo(pb, eio(prog(u, 0, 3.2)), { w: 11, dash: '2 22' }).svg}${sol(800, 680, 34, u, { s: .9, op: 1 - tapa * .9 })}${nube(lerp(560, 790, tapa), 690, .55)}${monigote({ x: DER.c, y: 1250, s: .85, cara: 'duda', rot: 5 * Math.sin(u * 2) })}`;
    if (T > tTu - .1) s += etiquetaCaja('TÚ', DER.c, 1330, { k: pop(T, tTu), size: 56 });
    s += '</g>' + sol(110, 660, 34, u, { s: .9 }) + separador();
    // tarjeta final
    const kf = prog(T, tFin, tFin + .35);
    if (kf > 0) s += `<rect x="0" y="0" width="1080" height="1920" fill="${C.papel}" opacity="${f(kf * 0.94 * 100) / 100}"/>` + g(`<rect x="-330" y="-110" width="660" height="220" rx="40" fill="${C.acento}" stroke="${C.tinta}" stroke-width="10"/>` + txt('¿Y eso cómo va?', 0, 26, { size: 78, w: 700 }), `translate(${CX},1000) scale(${f(back(kf) * 100) / 100}) rotate(-3)`);
    return { svg: `<g opacity="${entrada(u)}">${s}</g>`, sinSubs: kf > .5 };
  },
};

// Efectos de sonido sincronizados con la animación (mismos tiempos que arriba).
function SFX(tc, TI, tramos) {
  const e = [], add = (t, tipo, vol = 1) => e.push({ t: +t.toFixed(3), tipo, vol });
  tramos.slice(1).forEach(x => add(x.a + .02, 'whoosh', .55));
  for (let t = 0.2; t < tramos[0].b - .2; t += Math.PI / 6.5) add(t, 'paso', .35);
  add(tc('Solo'), 'pop'); add(tc('La diferencia'), 'pop', .7); add(tc('el cielo'), 'ding', .6);
  add(tc('2009'), 'golpe', .8); add(tc('Max Planck'), 'pop', .7); add(tc('a prueba') + .1, 'tic', .8);
  add(tc('GPS'), 'bip', .6); add(tc('bosque', 1), 'pop', .7); add(tc('Sáhara'), 'pop', .7); add(tc('ir siempre'), 'whoosh', .5);
  add(tc('Con el sol'), 'lapiz', .5); add(tc('nublado'), 'lapiz', .5);
  for (let i = 0; i < 6; i++) add(tc('propio camino') + i * .22, 'pop', .55);
  add(tc('vendados'), 'pop', .7); add(tc('20 metros'), 'ding', .6);
  add(tc('pierna más larga'), 'estira', .6); add(tc('comprobaron'), 'tic', .7); add(tc('No es eso'), 'sello', 1);
  add(tc('una raya'), 'lapiz', .6); add(tc('sin regla'), 'pop', .6); add(tc('curva'), 'pop', .7);
  add(tc('cerebro'), 'pop', .6); add(tc('errores'), 'pop', .6); add(tc('sumando'), 'ding', .5);
  for (let i = 0; i < 26; i++) { const t = tc('lejano') - .1 + i * .26; if (t < tc.fin('sumando')) add(t, 'paso', .22); }
  add(tc('hace de'), 'brillo', .6); add(tc('películas') + .3, 'claqueta', .9); add(tc('mismo árbol'), 'pop', .8);
  add(tc('Sin sol'), 'whoosh', .4); add(tc('tú harías'), 'pop', .7); add(tramos[tramos.length - 1].b - 1.15, 'cierre', .8);
  return e.sort((a, b) => a.t - b.t);
}

if (typeof module !== 'undefined') module.exports = { ESCENAS, SFX };

// Portada (JPG): gancho grande + la comparación de caminos.
ESCENAS.portada = function () {
  const pl = caminoRecto(IZQ.c - 10, 1385, 760), pb = caminoBucle(DER.c - 95, 1385, 95, 540);
  let s = `<defs>${clip('pi', IZQ.x, 700, IZQ.w, 800)}${clip('pd', DER.x, 700, DER.w, 800)}</defs>`;
  s += `<g clip-path="url(#pi)">${panel(IZQ.x, 700, IZQ.w, 800, '#EFE8D6')}${trazo(pl, 1, { w: 13, dash: '2 24' }).svg}${cabezaArriba(pl[pl.length - 1])}</g>`;
  s += `<g clip-path="url(#pd)">${panel(DER.x, 700, DER.w, 800, '#E2DFD9')}${trazo(pb, 1, { w: 13, dash: '2 24' }).svg}${cabezaArriba(pb[pb.length - 1])}</g>`;
  s += sol(115, 800, 38, 0) + nube(840, 790, .55) + separador();
  s += txt('¿Por qué caminamos', CX, 330, { size: 92, w: 700 }) + txt('en', CX - 290, 470, { size: 92, w: 700 });
  s += etiquetaCaja('CÍRCULOS?', CX + 85, 440, { size: 104, rot: -3 });
  s += etiquetaCaja('CON SOL', IZQ.c, 1440, { size: 44 }) + etiquetaCaja('NUBLADO', DER.c, 1440, { size: 44, fill: C.grisC });
  return { svg: s, sinSubs: true };
};
