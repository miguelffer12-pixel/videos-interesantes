// Kit del estilo C · «Plano técnico» (serie «Por dentro»). Usa las funciones de kit.js.
// Fondo azul de plano, líneas claras, cotas y etiquetas; el acento mostaza es el mismo del canal.

const P = {
  fondo: '#14305A', rejilla: '#1F4475', rejillaF: '#2A5288', linea: '#F2F6FF', suave: '#9FC2F0',
  acento: '#FFB020', caliente: '#FF6B57', frio: '#6FB7FF', oxigeno: '#FF6B57', hidrogeno: '#F2F6FF'
};

function fondoPlano(u = 0) {
  let s = `<rect width="1080" height="1920" fill="${P.fondo}"/>`;
  for (let x = 0; x <= 1080; x += 45) s += `<line x1="${x}" y1="0" x2="${x}" y2="1920" stroke="${x % 180 ? P.rejilla : P.rejillaF}" stroke-width="${x % 180 ? 2 : 3}"/>`;
  for (let y = 0; y <= 1920; y += 45) s += `<line x1="0" y1="${y}" x2="1080" y2="${y}" stroke="${y % 180 ? P.rejilla : P.rejillaF}" stroke-width="${y % 180 ? 2 : 3}"/>`;
  return s;
}
// Título de lámina pequeño (arriba a la izquierda de la zona de dibujo)
function lamina(n, s, y = 590) {
  return txt(`FIG. ${n} — ${s}`, 60, y, { size: 34, w: 600, fill: P.suave, anchor: 'start', ls: 2 });
}
const ln = (x1, y1, x2, y2, o = {}) => linea(x1, y1, x2, y2, Object.assign({ c: P.linea, w: 6 }, o));
const tx = (s, x, y, o = {}) => txt(s, x, y, Object.assign({ fill: P.linea }, o));
// Cota: línea con topes y texto en caja
function cota(x1, y1, x2, y2, s, k = 1, o = {}) {
  if (k <= 0) return '';
  const xe = lerp(x1, x2, k), ye = lerp(y1, y2, k), a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a) * 20, ny = Math.cos(a) * 20;
  let r = ln(x1, y1, xe, ye, { c: P.acento, w: 5 }) + ln(x1 - nx, y1 - ny, x1 + nx, y1 + ny, { c: P.acento, w: 5 });
  if (k >= 1) r += ln(x2 - nx, y2 - ny, x2 + nx, y2 + ny, { c: P.acento, w: 5 });
  if (s && k > .6) r += etiquetaCaja(s, (x1 + x2) / 2 + (o.dx || 0), (y1 + y2) / 2 + (o.dy || 0), { size: o.size || 46, k: clamp((k - .6) / .4), tc: P.fondo });
  return r;
}
// Molécula de agua: O grande + dos H. ang en grados. signos: muestra + y −
function molecula(x, y, ang = 0, s = 1, o = {}) {
  let m = `<circle r="46" fill="${P.oxigeno}" stroke="${P.linea}" stroke-width="6"/>`;
  for (const d of [-52, 52]) { const hx = Math.cos(rad(90 + d)) * 64, hy = Math.sin(rad(90 + d)) * 64; m = `<line x1="0" y1="0" x2="${f(hx)}" y2="${f(hy)}" stroke="${P.linea}" stroke-width="10"/><circle cx="${f(hx)}" cy="${f(hy)}" r="28" fill="${P.hidrogeno}" stroke="${P.linea}" stroke-width="6"/>` + m; }
  if (o.signos) m += `<g opacity="${o.signos}">` + txt('−', 0, -62, { size: 70, w: 700, fill: P.linea }) + txt('+', 0, 128, { size: 70, w: 700, fill: P.acento }) + '</g>';
  return `<g transform="translate(${f(x)},${f(y)}) rotate(${f(ang)}) scale(${s})" ${o.op != null ? `opacity="${o.op}"` : ''}>${m}</g>`;
}
// Onda senoidal horizontal
function onda(x1, x2, y, amp, fase, ciclos, o = {}) {
  let d = ''; const n = 120;
  for (let i = 0; i <= n; i++) { const q = i / n, x = lerp(x1, x2, q), yy = y + amp * Math.sin(q * ciclos * 2 * Math.PI - fase); d += (i ? 'L' : 'M') + f(x) + ' ' + f(yy); }
  return `<path d="${d}" fill="none" stroke="${o.c || P.acento}" stroke-width="${o.w || 7}" stroke-linecap="round" ${o.op != null ? `opacity="${o.op}"` : ''}/>`;
}
// Microondas en corte: caja, cavidad, panel, magnetrón y guía de ondas
function microondas(x, y, s = 1, o = {}) {
  const W = 760, H = 480;
  let m = `<rect x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}" rx="26" fill="${P.fondo}" stroke="${P.linea}" stroke-width="8"/>`;
  m += `<rect x="${-W / 2 + 30}" y="${-H / 2 + 30}" width="${W - 230}" height="${H - 60}" rx="12" fill="none" stroke="${P.linea}" stroke-width="5" stroke-dasharray="16 10"/>`;
  m += `<rect x="${W / 2 - 170}" y="${-H / 2 + 30}" width="140" height="${H - 60}" rx="10" fill="none" stroke="${P.linea}" stroke-width="5"/>`;
  m += `<circle cx="${W / 2 - 100}" cy="${-H / 2 + 100}" r="30" fill="none" stroke="${P.linea}" stroke-width="5"/><circle cx="${W / 2 - 100}" cy="${-H / 2 + 190}" r="30" fill="none" stroke="${P.linea}" stroke-width="5"/>`;
  if (o.magnetron) m += `<rect x="${W / 2 - 152}" y="${H / 2 - 170}" width="104" height="110" rx="10" fill="${P.acento}" fill-opacity=".25" stroke="${P.acento}" stroke-width="5"/>` + tx('MAGNETRÓN', W / 2 - 100, H / 2 - 15, { size: 22, w: 700, fill: P.acento });
  // plato giratorio
  m += `<ellipse cx="${-W / 2 + 30 + (W - 230) / 2}" cy="${H / 2 - 62}" rx="200" ry="22" fill="none" stroke="${P.linea}" stroke-width="5"/>`;
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})">${m}${o.dentro || ''}</g>`;
}
// Cuenco con comida (vista lateral) centrado en (x, y = base)
function cuenco(x, y, s = 1, calor = 0, o = {}) {
  const food = calor > 0 ? mezclaColor(P.suave, P.caliente, calor) : P.suave;
  let c = `<path d="M-120 -70 Q0 -125 120 -70 Z" fill="${food}" stroke="${P.linea}" stroke-width="6"/>`;
  c += `<path d="M-140 -70 H140 Q130 0 0 0 Q-130 0 -140 -70 Z" fill="${P.fondo}" stroke="${P.linea}" stroke-width="7"/>`;
  if (calor > .3) for (let i = -1; i <= 1; i++) c += `<path d="M${i * 50} -130 q-14 -26 0 -50 t0 -50" fill="none" stroke="${P.linea}" stroke-width="6" stroke-linecap="round" opacity="${f(clamp((calor - .3) * 2) * 100) / 100}"/>`;
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})">${c}</g>`;
}
function mezclaColor(a, b, k) {
  const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const A = h(a), B = h(b);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(k))).toString(16).padStart(2, '0')).join('');
}
function termometro(x, y, h, nivel, color, o = {}) {
  const lv = clamp(nivel), top = y - h;
  return `<g ${o.op != null ? `opacity="${o.op}"` : ''}><rect x="${x - 18}" y="${top}" width="36" height="${h}" rx="18" fill="${P.fondo}" stroke="${P.linea}" stroke-width="6"/><rect x="${x - 9}" y="${f(y - (h - 20) * lv - 10)}" width="18" height="${f((h - 20) * lv + 10)}" rx="9" fill="${color}"/><circle cx="${x}" cy="${y + 20}" r="32" fill="${color}" stroke="${P.linea}" stroke-width="6"/></g>`;
}
// Mano esquemática (palma), lado: 1 derecha, -1 izquierda
function mano(x, y, s, lado = 1, o = {}) {
  const d = `M-60 120 L-60 -20 Q-62 -60 -40 -62 L-40 -130 Q-38 -150 -20 -150 Q-2 -150 0 -130 L0 -150 Q2 -170 20 -170 Q38 -170 40 -150 L40 -135 Q42 -155 60 -155 Q78 -155 80 -135 L80 -100 Q82 -118 98 -118 Q116 -116 116 -96 L116 20 Q116 90 60 120 Z`;
  return `<g transform="translate(${f(x)},${f(y)}) scale(${f(s * lado)},${s}) rotate(${o.rot || 0})"><path d="${d}" fill="${o.fill || P.fondo}" stroke="${P.linea}" stroke-width="7" stroke-linejoin="round"/></g>`;
}
function chispa(x, y, s = 1, op = 1) {
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})" stroke="${P.acento}" stroke-width="6" stroke-linecap="round" opacity="${op}"><line x1="0" y1="-22" x2="0" y2="-8"/><line x1="0" y1="22" x2="0" y2="8"/><line x1="-22" y1="0" x2="-8" y2="0"/><line x1="22" y1="0" x2="8" y2="0"/></g>`;
}
function llama(x, y, s = 1) {
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})"><path d="M0 -120 C40 -70 70 -40 60 10 C52 50 20 70 0 70 C-20 70 -55 50 -60 10 C-66 -30 -30 -50 -20 -90 C-5 -60 0 -60 0 -120 Z" fill="${P.caliente}" stroke="${P.linea}" stroke-width="7" stroke-linejoin="round"/><path d="M0 -20 C20 0 26 20 18 40 C10 56 -10 56 -18 40 C-26 22 -10 6 0 -20 Z" fill="${P.acento}"/></g>`;
}
function radar(x, y, s = 1, ang = 0) {
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})" stroke="${P.linea}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"><line x1="0" y1="0" x2="0" y2="-120"/><path d="M-60 0 h120"/><g transform="translate(0,-130) rotate(${f(ang)})"><path d="M-110 -40 Q0 80 110 -40" fill="${P.fondo}"/><line x1="0" y1="10" x2="0" y2="-70"/><circle cx="0" cy="-74" r="10" fill="${P.acento}"/></g></g>`;
}
if (typeof module !== 'undefined') module.exports = { P, fondoPlano, lamina, ln, tx, cota, molecula, onda, microondas, cuenco, mezclaColor, termometro, mano, chispa, llama, radar };
