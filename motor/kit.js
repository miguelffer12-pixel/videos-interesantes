// Kit de dibujo del canal "¿Y eso cómo va?" — estilo A (monigotes) y C (plano técnico).
// Todo son funciones puras que devuelven trozos de SVG (texto). Coordenadas en un lienzo 1080×1920.
// Zona útil: x 0–950 (12 % derecho libre), y 0–1536 (20 % inferior libre).

const C = {
  papel: '#F4F1EA', papel2: '#EAE6DC', tinta: '#2B2B2B', gris: '#8f8a80', grisC: '#cfcac0',
  grisM: '#b5b0a5', acento: '#FFB020', rojo: '#E5533D', azul: '#5B8DEF', blanco: '#FFFFFF',
  plano: '#14305A', planoL: '#24467A', planoT: '#9FC2F0'
};
const W = 1080, H = 1920, CX = 475;           // CX = centro de la zona segura
const FONT = "Fredoka, sans-serif";

// ---------- tiempo y movimiento ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const eio = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const eout = k => 1 - Math.pow(1 - k, 3);
const back = k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
const pop = (t, t0, d = .35) => t < t0 ? 0 : back(prog(t, t0, t0 + d));
const fade = (t, a, b, d = .25) => prog(t, a, a + d) * (1 - prog(t, b - d, b));
const rnd = s => { const x = Math.sin(s * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const f = n => (Math.round(n * 10) / 10);
const rad = d => d * Math.PI / 180;

// ---------- primitivas ----------
const g = (inner, tr = '', extra = '') => `<g${tr ? ` transform="${tr}"` : ''} ${extra}>${inner}</g>`;
const txt = (s, x, y, o = {}) =>
  `<text x="${f(x)}" y="${f(y)}" font-family="${FONT}" font-size="${o.size || 48}" font-weight="${o.w || 600}" fill="${o.fill || C.tinta}" text-anchor="${o.anchor || 'middle'}" ${o.op != null ? `opacity="${o.op}"` : ''} ${o.ls ? `letter-spacing="${o.ls}"` : ''}>${s}</text>`;
const linea = (x1, y1, x2, y2, o = {}) =>
  `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${o.c || C.tinta}" stroke-width="${o.w || 8}" stroke-linecap="round" ${o.dash ? `stroke-dasharray="${o.dash}"` : ''} ${o.op != null ? `opacity="${o.op}"` : ''}/>`;
const escala = (s, x, y) => s === 1 ? '' : `translate(${f(x)},${f(y)}) scale(${s}) translate(${f(-x)},${f(-y)})`;

// Camino (polilínea) dibujado hasta la fracción k (0–1)
function trazo(pts, k = 1, o = {}) {
  if (k <= 0 || pts.length < 2) return '';
  let L = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  let rest = L * clamp(k); const out = [pts[0]];
  for (let i = 1; i < pts.length && rest > 0; i++) {
    if (seg[i - 1] <= rest) { out.push(pts[i]); rest -= seg[i - 1]; }
    else { const q = rest / seg[i - 1]; out.push([lerp(pts[i - 1][0], pts[i][0], q), lerp(pts[i - 1][1], pts[i][1], q)]); rest = 0; }
  }
  const d = 'M' + out.map(p => f(p[0]) + ' ' + f(p[1])).join(' L');
  return { svg: `<path d="${d}" fill="none" stroke="${o.c || C.tinta}" stroke-width="${o.w || 10}" stroke-linecap="round" stroke-linejoin="round" ${o.dash ? `stroke-dasharray="${o.dash}"` : ''} ${o.op != null ? `opacity="${o.op}"` : ''}/>`, fin: out[out.length - 1], prev: out[Math.max(0, out.length - 2)] };
}

// ---------- monigote ----------
// Origen = punto entre los pies, en el suelo. Altura ≈ 360 px a escala 1.
// fase: null = quieto; número = ciclo de paso (radianes). mira: 1 derecha, -1 izquierda, 0 de frente.
function monigote(o = {}) {
  const s = o.s || 1, x = o.x || 0, y = o.y || 0, c = o.c || C.tinta, sw = o.sw || 12;
  const fase = o.fase, mira = o.mira ?? 0;
  const swing = fase == null ? 0 : Math.sin(fase);
  const bob = fase == null ? 0 : Math.abs(Math.cos(fase)) * 6;
  const hipY = -130 - bob + (o.pierna ? -o.pierna / 2 : 0), shY = hipY - 132, headY = shY - 52;
  const lk = 25 * swing, legL = 135;
  const pie = (ang, extra = 0) => [Math.sin(rad(ang)) * (legL + extra), hipY + Math.cos(rad(ang)) * (legL + extra)];
  let pi = pie(o.pose === 'abierto' ? -14 : -8 + lk), pd = pie(o.pose === 'abierto' ? 14 : 8 - lk, o.pierna || 0);
  const arm = (side, ang) => [side * Math.sin(rad(ang)) * 112, shY + 22 + Math.cos(rad(ang)) * 112];
  let ai, ad;
  if (o.brazos === 'arriba') { ai = [-70, shY - 80]; ad = [70, shY - 80]; }
  else if (o.brazos === 'pensar') { ai = arm(-1, 28); ad = [26, headY + 40]; }
  else if (o.brazos === 'senalar') { ai = arm(-1, 25); ad = [mira >= 0 ? 125 : -125, shY - 30]; }
  else { ai = arm(-1, 25 - (fase == null ? 0 : 22 * swing)); ad = arm(1, 25 + (fase == null ? 0 : 22 * swing)); }
  if (o.angI != null) ai = arm(-1, o.angI);
  if (o.angD != null) ad = arm(1, o.angD);
  let p = '';
  p += `<line x1="0" y1="${f(hipY)}" x2="${f(pi[0])}" y2="${f(pi[1])}"/>`;
  p += `<line x1="0" y1="${f(hipY)}" x2="${f(pd[0])}" y2="${f(pd[1])}"/>`;
  if (o.suela) p += `<rect x="${f(pd[0] - 26)}" y="${f(pd[1] - 4)}" width="52" height="${o.suela}" rx="6" fill="${C.acento}" stroke-width="6"/>`;
  p += `<line x1="0" y1="${f(hipY)}" x2="0" y2="${f(shY)}"/>`;
  p += `<line x1="0" y1="${f(shY + 20)}" x2="${f(ai[0])}" y2="${f(ai[1])}"/>`;
  p += `<line x1="0" y1="${f(shY + 20)}" x2="${f(ad[0])}" y2="${f(ad[1])}"/>`;
  p += `<circle cx="0" cy="${f(headY)}" r="50" fill="${o.relleno || C.papel}"/>`;
  // cara
  const ex = mira * 14;
  if (o.venda) {
    p += `<rect x="-54" y="${f(headY - 20)}" width="108" height="26" rx="8" fill="${c}" stroke="none"/>`;
    p += `<path d="M${mira >= 0 ? -50 : 50} ${f(headY - 6)} l${mira >= 0 ? -30 : 30} 18 M${mira >= 0 ? -50 : 50} ${f(headY - 6)} l${mira >= 0 ? -34 : 34} -4" stroke-width="8"/>`;
  } else {
    const ojo = o.cara === 'sorpresa' ? 8 : 6.5;
    p += `<circle cx="${f(ex - 15)}" cy="${f(headY - 8)}" r="${ojo}" fill="${c}" stroke="none"/><circle cx="${f(ex + 15)}" cy="${f(headY - 8)}" r="${ojo}" fill="${c}" stroke="none"/>`;
  }
  const my = headY + 20;
  if (o.cara === 'feliz') p += `<path d="M${f(ex - 14)} ${f(my - 3)} q14 14 28 0" stroke-width="6"/>`;
  else if (o.cara === 'duda') p += `<path d="M${f(ex - 12)} ${f(my + 2)} q8 -7 14 0 t12 -2" stroke-width="6"/>`;
  else if (o.cara === 'sorpresa') p += `<circle cx="${f(ex)}" cy="${f(my + 2)}" r="8" stroke-width="5"/>`;
  else p += `<line x1="${f(ex - 10)}" y1="${f(my)}" x2="${f(ex + 10)}" y2="${f(my)}" stroke-width="6"/>`;
  if (o.mochila) {
    const bx = mira >= 0 ? -30 : 30, side = mira >= 0 ? -1 : 1;
    p += `<rect x="${f(bx + side * 36 - 22)}" y="${f(shY + 10)}" width="44" height="78" rx="10" fill="${C.grisC}" stroke-width="7"/>`;
    p += `<line x1="${f(bx + side * 36)}" y1="${f(shY + 10)}" x2="${f(bx + side * 36)}" y2="${f(shY - 90)}" stroke-width="6"/>`;
    p += `<circle cx="${f(bx + side * 36)}" cy="${f(shY - 96)}" r="9" fill="${C.acento}" stroke-width="5"/>`;
  }
  const tr = `translate(${f(x)},${f(y)}) scale(${s}) rotate(${o.rot || 0})`;
  return `<g transform="${tr}" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" fill="none" ${o.op != null ? `opacity="${o.op}"` : ''}>${p}</g>`;
}

// ---------- decorado ----------
function arbol(x, y, s = 1, v = 0, o = {}) {
  const fill = o.fill || (v % 2 ? C.grisC : C.grisM);
  const cop = v % 3 === 2
    ? `<path d="M0 -330 L95 -120 H-95 Z" fill="${fill}"/><path d="M0 -250 L110 -60 H-110 Z" fill="${fill}"/>`
    : `<circle cx="0" cy="-230" r="95" fill="${fill}"/><circle cx="-60" cy="-170" r="62" fill="${fill}"/><circle cx="62" cy="-165" r="66" fill="${fill}"/>`;
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})" stroke="${C.tinta}" stroke-width="7" stroke-linejoin="round" ${o.op != null ? `opacity="${o.op}"` : ''}><rect x="-14" y="-110" width="28" height="110" fill="${C.papel}"/>${cop}${o.marca ? `<path d="M-45 -265 l90 90 M45 -265 l-90 90" stroke="${C.rojo}" stroke-width="22" stroke-linecap="round"/>` : ''}</g>`;
}
function nube(x, y, s = 1, o = {}) {
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})" ${o.op != null ? `opacity="${o.op}"` : ''}><path d="M-85 30 a42 42 0 0 1 20 -70 a58 58 0 0 1 108 -12 a44 44 0 0 1 56 46 a34 34 0 0 1 -8 36 Z" fill="${o.fill || C.grisC}" stroke="${C.tinta}" stroke-width="7" stroke-linejoin="round"/></g>`;
}
function sol(x, y, r = 46, t = 0, o = {}) {
  let rays = '';
  for (let i = 0; i < 10; i++) { const a = i * 36 + t * 20; rays += `<line x1="${f(Math.cos(rad(a)) * (r + 14))}" y1="${f(Math.sin(rad(a)) * (r + 14))}" x2="${f(Math.cos(rad(a)) * (r + 34))}" y2="${f(Math.sin(rad(a)) * (r + 34))}"/>`; }
  return `<g transform="translate(${f(x)},${f(y)}) scale(${o.s || 1})" stroke="${C.tinta}" stroke-width="7" stroke-linecap="round" ${o.op != null ? `opacity="${o.op}"` : ''}>${rays}<circle r="${r}" fill="${C.acento}"/></g>`;
}
function duna(x, y, w, h, fill) { return `<path d="M${f(x - w / 2)} ${f(y)} Q${f(x)} ${f(y - h * 2)} ${f(x + w / 2)} ${f(y)} Z" fill="${fill}" stroke="${C.tinta}" stroke-width="7" stroke-linejoin="round"/>`; }
function bocadillo(x, y, w, h, inner, o = {}) {
  const k = o.k ?? 1; if (k <= 0) return '';
  return `<g transform="translate(${f(x)},${f(y)}) scale(${f(k * 100) / 100})"><path d="M${-w / 2} ${-h / 2} h${w} v${h} h${-w / 2 + 40} l-40 34 l6 -34 h${-w / 2 + 34 - 6} Z" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="7" stroke-linejoin="round"/>${inner}</g>`;
}
function sello(x, y, s, k, color = C.rojo, rot = -12) {
  if (k <= 0) return '';
  const sc = lerp(2.2, 1, eout(clamp(k))) ;
  return `<g transform="translate(${f(x)},${f(y)}) rotate(${rot}) scale(${f(sc * 100) / 100})" opacity="${f(clamp(k * 3) * 100) / 100}"><rect x="-${s.length * 38 + 40}" y="-70" width="${s.length * 76 + 80}" height="140" rx="16" fill="none" stroke="${color}" stroke-width="14"/>${txt(s, 0, 38, { size: 110, w: 700, fill: color, ls: 6 })}</g>`;
}
function flecha(x1, y1, x2, y2, o = {}) {
  const a = Math.atan2(y2 - y1, x2 - x1), h = o.h || 34;
  const p1 = [x2 - h * Math.cos(a - .5), y2 - h * Math.sin(a - .5)], p2 = [x2 - h * Math.cos(a + .5), y2 - h * Math.sin(a + .5)];
  return `<g stroke="${o.c || C.tinta}" stroke-width="${o.w || 9}" stroke-linecap="round" stroke-linejoin="round" fill="none" ${o.op != null ? `opacity="${o.op}"` : ''}><line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" ${o.dash ? `stroke-dasharray="${o.dash}"` : ''}/><path d="M${f(p1[0])} ${f(p1[1])} L${f(x2)} ${f(y2)} L${f(p2[0])} ${f(p2[1])}"/></g>`;
}
// Marco del área de dibujo (panel redondeado con fondo papel2)
function panel(x, y, w, h, fill = C.papel2) { return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="34" fill="${fill}"/>`; }
function etiquetaCaja(s, x, y, o = {}) {
  const w = s.length * (o.size || 46) * 0.56 + 44, h = (o.size || 46) * 1.45;
  return `<g transform="translate(${f(x)},${f(y)}) rotate(${o.rot || 0}) scale(${f((o.k ?? 1) * 100) / 100})"><rect x="${f(-w / 2)}" y="${f(-h / 2)}" width="${f(w)}" height="${f(h)}" rx="14" fill="${o.fill || C.acento}" stroke="${C.tinta}" stroke-width="7"/>${txt(s, 0, (o.size || 46) * 0.35, { size: o.size || 46, w: 700, fill: o.tc || C.tinta })}</g>`;
}

// Bombilla del logo «Ahora entiendo» (filamento en forma de «!»). Origen = centro del cristal.
function bombilla(x, y, s = 1, o = {}) {
  const t = o.tinta || C.tinta;
  let b = `<path d="M0 -230 C130 -230 215 -140 215 -20 C215 70 160 120 130 170 C115 195 110 215 110 240 H-110 C-110 215 -115 195 -130 170 C-160 120 -215 70 -215 -20 C-215 -140 -130 -230 0 -230 Z" fill="${o.fill || '#FFE38A'}" stroke="${t}" stroke-width="22" stroke-linejoin="round"/>`;
  b += `<path d="M-120 -110 C-100 -170 -50 -195 -10 -198" fill="none" stroke="#FFFFFF" stroke-width="22" stroke-linecap="round" opacity=".85"/>`;
  b += `<path d="M0 -120 V40" stroke="${t}" stroke-width="40" stroke-linecap="round"/><circle cx="0" cy="110" r="24" fill="${t}"/>`;
  b += `<rect x="-115" y="240" width="230" height="52" rx="18" fill="#B5B0A5" stroke="${t}" stroke-width="20"/><rect x="-100" y="292" width="200" height="46" rx="16" fill="#B5B0A5" stroke="${t}" stroke-width="20"/>`;
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s}) rotate(${o.rot || 0})" ${o.op != null ? `opacity="${o.op}"` : ''}>${b}</g>`;
}
// Tarjeta final del canal (último segundo). kf 0–1. Devuelve { svg, tapar } para usar como capa superior.
function tarjetaFinal(kf, fondo = C.papel) {
  if (kf <= 0) return '';
  const k = back(clamp(kf)), glow = 1 + .06 * Math.sin(kf * 12);
  let s = `<rect x="0" y="0" width="1080" height="1920" fill="${fondo}" opacity="${f(clamp(kf) * .95 * 100) / 100}"/>`;
  s += `<g transform="translate(${CX},960) scale(${f(k * 100) / 100})">`;
  s += `<circle cx="0" cy="-170" r="${f(150 * glow)}" fill="${C.acento}" opacity=".35"/>` + bombilla(0, -190, .42, { rot: -8 });
  s += `<g transform="rotate(-3)"><rect x="-360" y="40" width="720" height="170" rx="40" fill="${C.acento}" stroke="${C.tinta}" stroke-width="10"/>` + txt('Ahora entiendo', 0, 152, { size: 84, w: 700 }) + `</g></g>`;
  return s;
}

if (typeof module !== 'undefined') module.exports = { C, W, H, CX, FONT, clamp, lerp, prog, eio, eout, back, pop, fade, rnd, f, rad, g, txt, linea, escala, trazo, monigote, arbol, nube, sol, duna, bocadillo, sello, flecha, panel, etiquetaCaja, bombilla, tarjetaFinal };
