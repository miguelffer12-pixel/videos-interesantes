# Código del canal «¿Y eso cómo va?»: motor de vídeo

Todo está hecho con código, sin programas de vídeo: SVG y JavaScript (cada fotograma es una función pura del tiempo) → Chrome (Playwright) → tubería a ffmpeg. Este documento recoge **todo el código** para que cualquier chat pueda reconstruirlo. Los archivos reales están en `motor/` y en `videos/NNN-*/`.

## Puesta en marcha (en una máquina nueva)
```bash
pip install kokoro-onnx soundfile scipy numpy pyloudnorm
mkdir -p modelos && cd modelos
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  curl -L -C - -o $f https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f   # si se corta, repetir (reanuda)
done
```
Playwright y Chromium ya vienen instalados en el entorno. La fuente Fredoka está en `motor/fuentes/` (woff2 de Google Fonts).

## Cómo se produce un vídeo
1. Crear `videos/NNN-nombre/timeline.json`: voces, items (`{"escena": "s1"}`, `{"linea": "L1", "texto": ..., "trozos": [...]}`, `{"pausa": 0.4}`). En los trozos, la palabra clave va entre `*asteriscos*`. En `texto` se escribe lo que debe **decir** la voz (por ejemplo, «dos mil nueve» o «Max Plank»), y en `trozos`, lo que se **lee** en pantalla.
2. `python3 motor/voz.py videos/NNN-x`: genera la voz de cada línea entera y saca `tiempos.json` (inicio y fin de cada línea, escena y trozo, con los trozos ajustados a los silencios reales de la voz).
3. Escribir `videos/NNN-x/escenas.js`: `ESCENAS.sN(u, T, tc, esc)` devuelve SVG; `tc('texto')` da el segundo exacto en que aparece ese trozo de subtítulo, y con eso se sincroniza la animación. También lleva `SFX(tc, TI, tramos)` (lista de efectos) y `ESCENAS.portada()`.
4. `node motor/render.js videos/NNN-x --hoja`: hace fotogramas cada 1,5 s en `revision/`. Para verlos en mosaico: `ffmpeg -pattern_type glob -i 'revision/f*.jpg' -vf "scale=270:480,tile=11x4" -frames:v 1 hoja.jpg`.
5. `node motor/sfx.js videos/NNN-x` y luego `python3 motor/audio.py videos/NNN-x`: música lo-fi, efectos y mezcla a -14 LUFS con limitador de pico real.
6. `node motor/render.js videos/NNN-x`: un MP4 por escena, 3 en paralelo (unos 75 s para un vídeo de 65 s).
7. `node motor/render.js videos/NNN-x --portada` y `bash motor/montar.sh videos/NNN-x NNN-x`: une las escenas, normaliza el audio y lo comprueba. El resultado queda en `entrega/`.

## Estilo A: reglas del kit (`motor/kit.js`)
- Lienzo de 1080×1920 con `CX = 475` (centro de la zona segura). Zona de dibujo: x 40–910, y 560–1500. Subtítulos arriba.
- `monigote({x, y, s, fase, mira, cara, brazos, angD, angI, venda, mochila, pierna, suela, rot})` (angD/angI: ángulo de cada brazo, 0 = abajo, 90 = horizontal, 180 = arriba): el origen está en los pies. Mide unos 410 px a escala 1. Para el móvil, usar **s ≥ 0,8** como protagonista.
- Decorado: `arbol`, `nube`, `sol`, `duna`, `bocadillo`, `sello` («MITO»), `flecha`, `regla` (en escenas.js), `etiquetaCaja` (caja mostaza), `trazo(pts, k)` (camino que se dibuja poco a poco) y `panel`.
- Movimiento: `prog`, `eio`, `eout`, `back`, `pop(T, t0)` para que algo aparezca con rebote al decirlo.
- Lecciones del vídeo 001: los monigotes pequeños no se ven en el móvil; los decorados que pasan por detrás, mejor semitransparentes; en los mapas vistos desde arriba, el caminante es un punto mostaza «estás aquí» y sin texturas que parezcan ruido.


## Estilo C: reglas del kit (`motor/kit-plano.js`)
- Las escenas devuelven `{svg, oscuro: true, fondo: P.fondo}`: los subtítulos pasan a blanco con la caja mostaza.
- `fondoPlano()` (rejilla) y `lamina(n, 'TÍTULO')` (etiqueta «FIG. n — …» en y = 590).
- Piezas: `microondas(x, y, s, {magnetron, dentro})`, `molecula(x, y, ang, s, {signos})`, `onda(x1, x2, y, amp, fase, ciclos)`, `cota(x1, y1, x2, y2, texto, k)`, `termometro(x, y, h, nivel, color)`, `mano`, `chispa`, `llama`, `radar`, `cuenco` y `mezclaColor(a, b, k)` (de frío a caliente).
- El monigote del estilo A también vale aquí: `monigote({c: P.linea, relleno: P.fondo})`.
- Lecciones del vídeo 002: si un fenómeno es demasiado rápido para verse, se rotula «A CÁMARA SÚPER LENTA». Los números grandes se muestran con un contador que sube. Los signos + y − van en cajas grandes (size ≥ 110).

## `motor/kit.js`
```javascript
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
```

## `motor/kit-plano.js`
```javascript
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
```

## `motor/subs.js`
```javascript
// Subtítulos dinámicos: trozos de 2–4 palabras, arriba, con la palabra clave (*así*) enmarcada.
function trozoActivo(T, trozos) {
  for (let i = 0; i < trozos.length; i++) {
    const z = trozos[i], next = trozos[i + 1];
    const fin = next ? Math.min(next.a, z.b + 0.45) : z.b + 0.6;
    if ((T >= z.a - 0.04 || i === 0) && T < fin) return z;
  }
  return null;
}
function subsHTML(T, trozos) {
  const z = trozoActivo(T, trozos); if (!z) return '';
  const k = T < z.a && z === trozos[0] ? 1 : Math.min(1, Math.max(0, (T - z.a + 0.04) / 0.14));
  const sc = 0.82 + 0.18 * (1 - Math.pow(1 - k, 3));
  const html = z.txt.replace(/[,.;]$/, '').replace(/\*([^*]+)\*/g, '<span class="k">$1</span>');
  return `<div class="sub" style="transform:translateX(-50%) scale(${sc.toFixed(3)});opacity:${Math.min(1, k * 2).toFixed(2)}">${html}</div>`;
}
function tcDe(trozos) {
  const limpio = s => s.replace(/\*/g, '').toLowerCase();
  const tc = (frag, n = 0) => { const m = trozos.filter(z => limpio(z.txt).includes(frag.toLowerCase())); if (!m.length) throw new Error('trozo no encontrado: ' + frag); return m[Math.min(n, m.length - 1)].a; };
  tc.fin = (frag, n = 0) => { const m = trozos.filter(z => limpio(z.txt).includes(frag.toLowerCase())); return m[Math.min(n, m.length - 1)].b; };
  return tc;
}
if (typeof module !== 'undefined') module.exports = { trozoActivo, subsHTML, tcDe };
// Tramos de escena: cada escena empieza un poco antes de su primera línea (en mitad de la pausa).
function tramos(TI) {
  const L = 0.22, e = TI.escenas, out = [];
  for (let i = 0; i < e.length; i++) out.push({ id: e[i].id, a: i === 0 ? 0 : Math.max(0, e[i].t - L), b: i + 1 < e.length ? e[i + 1].t - L : TI.total });
  return out;
}
function escenaEn(T, TI) { const tr = tramos(TI); for (const x of tr) if (T < x.b) return x; return tr[tr.length - 1]; }
if (typeof module !== 'undefined') Object.assign(module.exports, { tramos, escenaEn });
```

## `motor/pagina.html`
```html
<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="fuentes/fredoka.css">
<style>
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#F4F1EA}
#lienzo{position:absolute;left:0;top:0;width:1080px;height:1920px}
.sub{position:absolute;left:475px;top:250px;width:860px;transform-origin:50% 50%;text-align:center;font-family:Fredoka,sans-serif;font-weight:700;font-size:92px;line-height:1.12;color:#2B2B2B;letter-spacing:-0.5px}
.sub .k{display:inline-block;background:#FFB020;border:8px solid #2B2B2B;border-radius:18px;padding:0 20px 4px;transform:rotate(-2deg);margin:0 4px}
.oscuro .sub{color:#F2F6FF}
.oscuro .sub .k{border-color:#F2F6FF;color:#14305A}
</style></head><body>
<svg id="lienzo" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg"></svg>
<div id="subs"></div>
<script src="kit.js"></script>
<script src="kit-plano.js"></script>
<script src="subs.js"></script>
<script>
// La carpeta del vídeo se pasa en la URL: pagina.html?v=../videos/001-.../
const V = new URLSearchParams(location.search).get('v');
function cargar(src){return new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=ko;document.head.appendChild(s);});}
window.listo = (async()=>{ await cargar(V+'tiempos.js'); await cargar(V+'escenas.js'); await document.fonts.load('700 90px Fredoka'); await document.fonts.load('600 48px Fredoka'); await document.fonts.ready; return true; })();
window.frame = function(T){
  const esc = escenaEn(T, TIEMPOS);
  const tc = tcDe(TIEMPOS.trozos);
  const r = ESCENAS[esc.id](T - esc.a, T, tc, esc);
  document.getElementById('lienzo').innerHTML = r.svg || r;
  document.body.className = r.oscuro ? 'oscuro' : '';
  document.body.style.background = r.fondo || '#F4F1EA';
  document.getElementById('subs').innerHTML = r.sinSubs ? '' : subsHTML(T, TIEMPOS.trozos);
};
</script></body></html>
```

## `motor/render.js`
```javascript
// Renderiza escenas: Chrome (Playwright) pinta cada fotograma y ffmpeg lo recibe por tubería.
// Uso: node render.js <carpeta_video> [ids de escena...] [--preview] [--hoja]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const { tramos } = require('./subs.js');
const D = path.resolve(process.argv[2]);
const args = process.argv.slice(3);
const FPS = 30, WORKERS = 3;
fs.writeFileSync(D + '/tiempos.js', 'window.TIEMPOS=' + fs.readFileSync(D + '/tiempos.json', 'utf8') + ';');
const TI = JSON.parse(fs.readFileSync(D + '/tiempos.json', 'utf8'));
const todas = tramos(TI);
const pedidas = args.filter(a => !a.startsWith('--'));
const lista = pedidas.length ? todas.filter(t => pedidas.includes(t.id)) : todas;
const url = 'file://' + __dirname + '/pagina.html?v=' + encodeURI('file://' + D + '/');

async function nuevaPagina(b) {
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => { console.error('ERROR página:', e.message); process.exit(1); });
  await p.goto(url); await p.evaluate(() => window.listo); return p;
}

async function hoja(b) {   // fotogramas cada 1,5 s para revisar
  const p = await nuevaPagina(b); fs.mkdirSync(D + '/revision', { recursive: true });
  const n = []; for (let T = 0.5; T < TI.total; T += 1.5) n.push(T);
  for (const [i, T] of n.entries()) { await p.evaluate(T => window.frame(T), T); await p.screenshot({ path: `${D}/revision/f${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 80 }); }
  console.log('hoja:', n.length, 'fotogramas');
}

async function escena(b, t) {
  const p = await nuevaPagina(b); fs.mkdirSync(D + '/escenas', { recursive: true });
  const f0 = Math.round(t.a * FPS), f1 = Math.round(t.b * FPS);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS), `${D}/escenas/${t.id}.mp4`]);
  for (let fr = f0; fr < f1; fr++) {
    await p.evaluate(T => window.frame(T), fr / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await p.close();
  console.log('escena', t.id, (f1 - f0), 'fotogramas');
}

(async () => {
  const b = await chromium.launch();
  if (args.includes('--hoja')) { await hoja(b); await b.close(); return; }
  if (args.includes('--portada')) {
    const p = await nuevaPagina(b); fs.mkdirSync(D + '/entrega', { recursive: true });
    await p.evaluate(() => { const r = ESCENAS.portada(); document.getElementById('lienzo').innerHTML = r.svg; document.getElementById('subs').innerHTML = ''; });
    const nombre = path.basename(D);
    await p.screenshot({ path: `${D}/entrega/${nombre}-portada.jpg`, type: 'jpeg', quality: 92 }); await b.close(); console.log('portada ok'); return;
  }
  const cola = [...lista];
  await Promise.all(Array.from({ length: WORKERS }, async () => { while (cola.length) await escena(b, cola.shift()); }));
  await b.close();
})();
```

## `motor/sfx.js`
```javascript
// Saca la lista de efectos (tiempos) de escenas.js para el mezclador de audio.
const vm = require('vm'), fs = require('fs'), path = require('path');
const D = path.resolve(process.argv[2]);
const ctx = vm.createContext({ Math, console });
vm.runInContext(fs.readFileSync(__dirname + '/kit.js', 'utf8').replace(/^const /gm, 'var ').replace(/^function /gm, 'function '), ctx);
vm.runInContext(fs.readFileSync(__dirname + '/kit-plano.js', 'utf8').replace(/^const /gm, 'var '), ctx);
vm.runInContext(fs.readFileSync(__dirname + '/subs.js', 'utf8'), ctx);
vm.runInContext(fs.readFileSync(D + '/escenas.js', 'utf8').replace(/^const /gm, 'var '), ctx);
const TI = JSON.parse(fs.readFileSync(D + '/tiempos.json', 'utf8'));
ctx.TI = TI;
const out = vm.runInContext('SFX(tcDe(TI.trozos), TI, tramos(TI))', ctx);
fs.writeFileSync(D + '/sfx.json', JSON.stringify(out, null, 1));
console.log(out.length, 'efectos');
```

## `motor/voz.py`
```python
"""Genera la voz de cada línea con Kokoro y calcula los tiempos reales.
Uso: python3 voz.py <carpeta_video>
Salida: <carpeta>/voz/<id>.wav, <carpeta>/voz/narracion.wav y <carpeta>/tiempos.json
"""
import sys, json, os, re, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
D = sys.argv[1]; R = os.path.dirname(os.path.abspath(__file__)) + '/../modelos/'
tl = json.load(open(D + '/timeline.json'))
os.makedirs(D + '/voz', exist_ok=True)
k = Kokoro(R + 'kokoro-v1.0.onnx', R + 'voices-v1.0.bin')
SR = 24000

def silencios(a, sr):
    """Intervalos de silencio (>=90 ms) dentro de la línea."""
    h = int(0.01 * sr); n = len(a) // h
    rms = np.array([np.sqrt(np.mean(a[i*h:(i+1)*h]**2)) for i in range(n)])
    th = max(rms.max() * 0.04, 1e-4); quiet = rms < th; out = []; i = 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]: j += 1
            if (j - i) >= 6 and i > 0 and j < n: out.append(((i)*0.01, (j)*0.01))
            i = j
        else: i += 1
    return out

def peso(t):
    t = t.replace('*', '')
    return len(re.findall(r'[aeiouáéíóúü]', t.lower())) + 1.6 * len(re.findall(r'\d', t)) + 0.15 * len(t)

def recorta(a):
    nz = np.where(np.abs(a) > 0.005)[0]
    return a[max(0, nz[0] - 240): nz[-1] + 720] if len(nz) else a

t = tl.get('inicio', 0.0); out = {'lineas': [], 'escenas': [], 'trozos': []}; pista = []
pista.append(np.zeros(int(t * SR), np.float32))
for it in tl['items']:
    if 'escena' in it:
        out['escenas'].append({'id': it['escena'], 't': round(t, 3)})
    elif 'pausa' in it:
        pista.append(np.zeros(int(it['pausa'] * SR), np.float32)); t += it['pausa']
    elif 'linea' in it:
        v = tl['voces'][it.get('quien', 'narrador')]
        a, sr = k.create(it['texto'], voice=v['voz'], speed=v['vel'], lang='es')
        a = recorta(a.astype(np.float32)); dur = len(a) / sr
        sf.write(f"{D}/voz/{it['linea']}.wav", a, sr)
        # reparto de trozos: anclas en los silencios tras puntuación, el resto por peso
        tr = it['trozos']; sil = silencios(a, sr)
        punt = []; cur = 0; txt = it['texto'].lower()
        for x in tr:
            last = re.sub(r'[^\wáéíóúüñ]', '', x.replace('*', '').split()[-1].lower())
            p = txt.find(last, cur) if last else -1
            if p >= 0:
                cur = p + len(last); nxt = txt[cur:cur+2].strip()[:1]
                punt.append(nxt in ',.;:?!…')
            else: punt.append(bool(re.search(r'[,.;:?!…]$', x)))
        w = np.array([peso(x) for x in tr])
        est = np.concatenate([[0], np.cumsum(w)]) / w.sum() * dur
        anchors = {0: 0.0, len(tr): dur}; last_s = -1
        for i in range(1, len(tr)):
            if punt[i-1] and sil:
                cands = [q for q in range(last_s + 1, len(sil))]
                if cands:
                    q = min(cands, key=lambda q: abs(sil[q][1] - est[i]))
                    if abs(sil[q][1] - est[i]) < 0.5:
                        anchors[i] = sil[q][1] - 0.03; last_s = q
        ks = sorted(anchors); bounds = [0.0] * (len(tr) + 1)
        for ka, kb in zip(ks, ks[1:]):
            ta, tb = anchors[ka], anchors[kb]
            # si el tramo empieza tras un silencio, el hablado empieza al acabar ese silencio
            ww = w[ka:kb]; c = np.concatenate([[0], np.cumsum(ww)]) / ww.sum()
            for j in range(ka, kb + 1): bounds[j] = ta + c[j - ka] * (tb - ta)
        for i, x in enumerate(tr):
            out['trozos'].append({'linea': it['linea'], 'txt': x, 'a': round(t + bounds[i], 3), 'b': round(t + min(bounds[i+1], dur), 3)})
        out['lineas'].append({'id': it['linea'], 'a': round(t, 3), 'b': round(t + dur, 3), 'sil': sil})
        pista.append(a); t += dur
out['total'] = round(t, 3)
sf.write(D + '/voz/narracion.wav', np.concatenate(pista), SR)
json.dump(out, open(D + '/tiempos.json', 'w'), ensure_ascii=False, indent=1)
print('total', round(t, 2), 's')
for l in out['lineas']: print(l['id'], l['a'], l['b'], round(l['b']-l['a'],2), 'sil', len(l['sil']))
```

## `motor/audio.py`
```python
"""Música lo-fi + efectos generados con numpy/scipy y mezcla con la voz.
Uso: python3 audio.py <carpeta_video> [semilla]
Lee voz/narracion.wav, tiempos.json y sfx.json. Escribe audio/mezcla.wav (sin normalizar).
La normalización final (-14 LUFS, -2 dBTP) la hace montar.sh con ffmpeg loudnorm.
"""
import sys, json, os, numpy as np, soundfile as sf
from scipy import signal

D = sys.argv[1]; SEED = int(sys.argv[2]) if len(sys.argv) > 2 else 7
SR = 48000; rng = np.random.default_rng(SEED)
os.makedirs(D + '/audio', exist_ok=True)
TI = json.load(open(D + '/tiempos.json')); SFX = json.load(open(D + '/sfx.json'))
DUR = TI['total']; N = int(DUR * SR) + SR

def env(n, a=0.005, d=0.3, sr=SR):
    t = np.arange(n) / sr
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def lp(x, fc, o=2): b, a = signal.butter(o, fc / (SR / 2)); return signal.lfilter(b, a, x)
def hp(x, fc, o=2): b, a = signal.butter(o, fc / (SR / 2), 'high'); return signal.lfilter(b, a, x)
def bp(x, f1, f2, o=2): b, a = signal.butter(o, [f1 / (SR / 2), f2 / (SR / 2)], 'band'); return signal.lfilter(b, a, x)
def put(buf, x, t, g=1.0):
    i = int(t * SR); j = min(len(buf), i + len(x))
    if i < len(buf) and j > i: buf[i:j] += x[:j - i] * g
def hz(m): return 440 * 2 ** ((m - 69) / 12)

# ---------------- música lo-fi ----------------
BPM = 78; beat = 60 / BPM; bar = 4 * beat
# Fmaj7 – Em7 – Dm7 – Cmaj7 (voicings suaves en registro medio)
CH = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]]
BASS = [41, 40, 38, 36]

def piano(m, dur, vel=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; f0 = hz(m) * (1 + rng.normal(0, .0008))
    x = sum(a * np.sin(2 * np.pi * f0 * k * t + rng.random() * 6) for k, a in [(1, 1), (2, .35), (3, .12), (4, .05)])
    x *= env(n, .012, .9 + 1.2 * rng.random()) * (1 + .15 * np.sin(2 * np.pi * 4.2 * t))
    return x * vel
def kick():
    n = int(.35 * SR); t = np.arange(n) / SR; f = 50 + 70 * np.exp(-t / .04)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .002, .12)
def snare():
    n = int(.25 * SR); x = bp(rng.normal(0, 1, n), 900, 5000) * env(n, .002, .07)
    return x * .5 + np.sin(2 * np.pi * 190 * np.arange(n) / SR) * env(n, .001, .04) * .3
def hat(o=False):
    n = int((.18 if o else .06) * SR); return hp(rng.normal(0, 1, n), 7000) * env(n, .001, .05 if o else .015)

mus = np.zeros(N); drums = np.zeros(N); t = 0.0; bi = 0
while t < DUR + bar:
    c = CH[bi % 4]
    for q, m in enumerate(c): put(mus, piano(m, bar * 1.1, .23), t + q * .018 + rng.random() * .01)
    if bi % 2 == 1: put(mus, piano(c[-1] + 12, beat * 2, .1), t + beat * 2.5)    # adorno
    nb = int(bar * SR); tt = np.arange(nb) / SR
    put(mus, np.sin(2 * np.pi * hz(BASS[bi % 4]) * tt) * env(nb, .02, 1.6) * .5, t)
    put(mus, np.sin(2 * np.pi * hz(BASS[bi % 4] + 7) * tt[:nb // 2]) * env(nb // 2, .02, .6) * .3, t + beat * 2.5)
    if bi > 0:   # la batería entra tras el primer compás
        for b in range(4):
            sw = beat / 2 * 1.16
            if b in (0,) or (b == 2 and bi % 2): put(drums, kick(), t + b * beat, .9)
            if b in (1, 3): put(drums, snare(), t + b * beat, .45)
            put(drums, hat(), t + b * beat, .25); put(drums, hat(), t + b * beat + sw, .18)
    t += bar; bi += 1
crack = np.zeros(N); idx = rng.integers(0, N, int(DUR * 25)); crack[idx] = rng.normal(0, 1, len(idx))
crack = hp(crack, 1500) * .25 + lp(rng.normal(0, 1, N), 900) * .012
music = lp(mus, 3200) + lp(drums, 6000) * .8 + crack
# fundido de entrada/salida
fi = np.minimum(1, np.arange(N) / (.4 * SR)); fo = np.clip((DUR + .3 - np.arange(N) / SR) / 1.5, 0, 1)
music *= fi * fo

# ---------------- efectos ----------------
def s_pop():
    n = int(.12 * SR); t = np.arange(n) / SR; f = 900 * np.exp(-t / .03) + 300
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .001, .03)
def s_whoosh():
    n = int(.45 * SR); x = rng.normal(0, 1, n); t = np.arange(n) / n
    out = np.zeros(n)
    for k in range(0, n, 512):
        fc = 400 + 3000 * np.sin(np.pi * t[k]) ; seg = x[k:k + 512]
        out[k:k + 512] = bp(seg, max(200, fc * .6), min(20000, fc * 1.4), 1)
    return out * np.sin(np.pi * t) ** 2 * 1.4
def s_ding():
    n = int(1.2 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1318 * t) + .4 * np.sin(2 * np.pi * 2637 * t) + .2 * np.sin(2 * np.pi * 3950 * t)) * env(n, .002, .35) * .5
def s_tic():
    n = int(.05 * SR); return bp(rng.normal(0, 1, n), 2000, 6000) * env(n, .0005, .008) * 1.5
def s_golpe():
    n = int(.3 * SR); t = np.arange(n) / SR; f = 60 + 120 * np.exp(-t / .03)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .001, .09) + bp(rng.normal(0, 1, n), 300, 2500) * env(n, .001, .03) * .5
def s_sello(): return s_golpe() * 1.2
def s_paso():
    n = int(.12 * SR); return lp(rng.normal(0, 1, n), 500) * env(n, .003, .03) * 2.5
def s_lapiz():
    n = int(1.4 * SR); t = np.arange(n) / SR
    x = bp(rng.normal(0, 1, n), 2500, 7000) * (0.5 + .5 * np.abs(np.sin(2 * np.pi * 7 * t)))
    return x * np.minimum(1, t / .05) * np.clip((1.4 - t) / .3, 0, 1) * .35
def s_bip():
    n = int(.5 * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * 1760 * t) * .4
    gate = ((t % .18) < .08).astype(float); return x * gate * env(n, .001, .5)
def s_estira():
    n = int(.5 * SR); t = np.arange(n) / SR; f = 220 + 500 * t / .5
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .5) * .35 * (1 + .3 * np.sin(2 * np.pi * 18 * t))
def s_brillo():
    out = np.zeros(int(1.0 * SR))
    for i, m in enumerate([84, 88, 91, 96]): put(out, s_ding()[:int(.6 * SR)] * .5 * np.sin(1), 0) if False else None
    for i, m in enumerate([84, 88, 91, 96]):
        n = int(.6 * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * hz(m) * t) * env(n, .002, .2) * .3
        i0 = int(i * .07 * SR); out[i0:i0 + n] += x[:len(out) - i0]
    return out
def s_claqueta():
    n = int(.15 * SR); return bp(rng.normal(0, 1, n), 1500, 8000) * env(n, .0005, .02) * 2 + s_golpe()[:n] * .3
def s_cierre():
    out = np.zeros(int(1.6 * SR))
    for i, m in enumerate([72, 76, 79, 84]):
        n = int(1.2 * SR); t = np.arange(n) / SR; x = (np.sin(2 * np.pi * hz(m) * t) + .3 * np.sin(4 * np.pi * hz(m) * t)) * env(n, .003, .45) * .3
        i0 = int(i * .09 * SR); out[i0:i0 + n] += x
    return out
def s_zumbido():
    n = int(1.6 * SR); t = np.arange(n) / SR
    x = (np.sin(2 * np.pi * 100 * t) + .5 * np.sin(2 * np.pi * 200 * t) + .25 * np.sin(2 * np.pi * 300 * t)) * .25
    return x * np.minimum(1, t / .15) * np.clip((1.6 - t) / .5, 0, 1)
def s_contador():
    out = np.zeros(int(1.0 * SR))
    for i in range(18): put(out, s_tic() * .7, (i / 18) ** 1.4 * .9)
    return out
def s_frotar():
    n = int(2.2 * SR); t = np.arange(n) / SR
    return bp(rng.normal(0, 1, n), 800, 4000) * (.3 + .7 * np.abs(np.sin(2 * np.pi * 2.4 * t))) * np.minimum(1, t / .1) * np.clip((2.2 - t) / .4, 0, 1) * .5
def s_gota():
    n = int(.18 * SR); t = np.arange(n) / SR; f = 500 + 1400 * (t / .18) ** .5
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .001, .05)
GEN = {k[2:]: v for k, v in globals().items() if k.startswith('s_')}
fx = np.zeros(N)
for e in SFX: put(fx, GEN[e['tipo']](), e['t'], e['vol'])

# ---------------- mezcla ----------------
voz, sr = sf.read(D + '/voz/narracion.wav')
voz = signal.resample_poly(voz, SR, sr); vz = np.zeros(N); vz[:len(voz)] = voz
vz = hp(vz, 80)
# compresión suave de la voz para que se entienda en el móvil
def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
act = np.abs(lp(np.abs(vz), 8)) > 0.01                      # zonas con voz
v_db = rms_db(vz[act])
music *= 10 ** ((v_db - 21 - rms_db(music)) / 20)          # música 21 dB por debajo de la voz
fx_act = np.abs(fx) > 1e-4
fx *= 10 ** ((v_db - 11 - rms_db(fx[fx_act])) / 20)         # efectos 11 dB por debajo (puntuales)
# ducking: la música baja 4 dB mientras hay voz
duck = lp(act.astype(float), 3); music *= 1 - .37 * np.clip(duck, 0, 1)
fondo = music + fx
mix = vz + fondo
# -14 LUFS con limitador de pico real (sobremuestreo x4, anticipación 5 ms)
import pyloudnorm as pyln
from scipy.ndimage import minimum_filter1d
meter = pyln.Meter(SR)
def limita(x, techo_db=-3.6):
    thr = 10 ** (techo_db / 20)
    up = np.abs(signal.resample_poly(x, 4, 1)).reshape(-1, 4).max(1)[:len(x)]
    gmin = np.minimum(1, thr / np.maximum(up, 1e-9))
    gmin = minimum_filter1d(gmin, int(.005 * SR) * 2 + 1)
    g = np.empty_like(gmin); a = np.exp(-1 / (.08 * SR)); prev = 1.0
    for i, v in enumerate(gmin):           # ataque instantáneo, liberación 80 ms
        prev = v if v < prev else a * prev + (1 - a) * v; g[i] = prev
    return x * g
for _ in range(3):
    mix *= 10 ** ((-14 - meter.integrated_loudness(mix)) / 20)
    mix = limita(mix)
print('LUFS %.2f' % meter.integrated_loudness(mix))
sf.write(D + '/audio/mezcla.wav', mix[:int(DUR * SR)], SR, subtype='PCM_24')
sf.write(D + '/audio/musica.wav', (music / max(1e-9, np.abs(music).max()) * .9)[:int(DUR * SR)], SR)
bg = fondo[act]; print('voz sobre fondo (con voz): %.1f dB' % (v_db - rms_db(bg)))
print('voz sobre música: %.1f dB' % (v_db - rms_db(music[act])))
```

## `motor/montar.sh`
```bash
#!/bin/bash
# Une escenas, normaliza el audio (-14 LUFS, -2 dBTP) y saca el MP4 final.
# Uso: bash montar.sh <carpeta_video> <nombre_salida>
set -e
D=$(cd "$1" && pwd); OUT="$D/entrega/$2.mp4"; mkdir -p "$D/entrega"
ls "$D"/escenas/s*.mp4 | sort -V | sed "s#^#file '#; s#\$#'#" > "$D/escenas/lista.txt"
ffmpeg -y -loglevel error -f concat -safe 0 -i "$D/escenas/lista.txt" -c copy "$D/escenas/video.mp4"
# pasada 1: medir
J=$(ffmpeg -hide_banner -i "$D/audio/mezcla.wav" -af loudnorm=I=-14:TP=-2:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g(){ echo "$J" | python3 -c "import sys,json;print(json.load(sys.stdin)['$1'])"; }
# pasada 2: aplicar (lineal) y codificar AAC 192k
ffmpeg -y -loglevel error -i "$D/escenas/video.mp4" -i "$D/audio/mezcla.wav" \
  -af "loudnorm=I=-14:TP=-2:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$OUT"
echo "Comprobación:"; ffmpeg -hide_banner -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I:|Peak:)" | tail -2
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,bit_rate -show_entries format=duration -of compact "$OUT"
```

## `videos/001-caminar-en-circulos/escenas.js`
```javascript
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
```

## `videos/002-microondas/escenas.js`
```javascript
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
```

## `videos/003-dedos-arrugados/escenas.js`
```javascript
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
```

## `videos/004-cebolla/escenas.js`
```javascript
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
```

## `videos/005-brazo-solo/escenas.js`
```javascript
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
```

## `videos/006-tostada/escenas.js`
```javascript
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
```

## `videos/007-leer-en-voz-alta/escenas.js`
```javascript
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
```

## `videos/001-caminar-en-circulos/timeline.json`
```json
{
 "titulo": "Por qué caminamos en círculos",
 "voces": {
  "narrador": {
   "voz": "em_alex",
   "vel": 1.05
  }
 },
 "inicio": 0.15,
 "items": [
  {
   "escena": "s1"
  },
  {
   "linea": "L1",
   "texto": "Estos dos creen que caminan en línea recta. Solo uno lo consigue.",
   "trozos": [
    "Estos dos creen",
    "que caminan",
    "en *línea recta*",
    "Solo *uno*",
    "lo consigue"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "linea": "L2",
   "texto": "Mismo bosque, sin mapa ni brújula. La diferencia está en el cielo.",
   "trozos": [
    "Mismo *bosque*",
    "sin mapa",
    "ni *brújula*",
    "La diferencia",
    "está en *el cielo*"
   ]
  },
  {
   "pausa": 0.5
  },
  {
   "escena": "s2"
  },
  {
   "linea": "L3",
   "texto": "En dos mil nueve, unos científicos del Instituto Max Plank lo pusieron a prueba.",
   "trozos": [
    "En *2009*",
    "unos científicos",
    "del Instituto",
    "*Max Planck*",
    "lo pusieron *a prueba*"
   ]
  },
  {
   "pausa": 0.25
  },
  {
   "linea": "L4",
   "texto": "Soltaron a voluntarios con GPS en un bosque y en el Sáhara. Una sola orden: ir siempre recto.",
   "trozos": [
    "Soltaron a voluntarios",
    "con *GPS*",
    "en un *bosque*",
    "y en el *Sáhara*",
    "Una sola orden:",
    "ir siempre *recto*"
   ]
  },
  {
   "pausa": 0.5
  },
  {
   "escena": "s3"
  },
  {
   "linea": "L5",
   "texto": "Con el sol a la vista, se desviaban un poco, pero mantenían el rumbo.",
   "trozos": [
    "Con el *sol*",
    "a la vista",
    "se desviaban un poco",
    "pero mantenían",
    "*el rumbo*"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "linea": "L6",
   "texto": "Con el cielo nublado, empezaron a dar vueltas. Algunos cruzaron su propio camino varias veces, sin darse cuenta.",
   "trozos": [
    "Con el cielo *nublado*",
    "empezaron a dar",
    "*vueltas*",
    "Algunos cruzaron",
    "su *propio camino*",
    "varias veces",
    "sin *darse cuenta*"
   ]
  },
  {
   "pausa": 0.45
  },
  {
   "escena": "s4"
  },
  {
   "linea": "L7",
   "texto": "¿Y con los ojos vendados? Peor todavía. Algunos daban vueltas de menos de veinte metros.",
   "trozos": [
    "¿Y con los ojos",
    "*vendados*?",
    "Peor todavía",
    "Algunos daban vueltas",
    "de menos de",
    "*20 metros*"
   ]
  },
  {
   "pausa": 0.45
  },
  {
   "escena": "s5"
  },
  {
   "linea": "L8",
   "texto": "¿Y si es por tener una pierna más larga que la otra? También lo comprobaron. No es eso.",
   "trozos": [
    "¿Y si es por tener",
    "una *pierna más larga*",
    "que la otra?",
    "También lo *comprobaron*",
    "*No es eso*"
   ]
  },
  {
   "pausa": 0.45
  },
  {
   "escena": "s6"
  },
  {
   "linea": "L9",
   "texto": "Es como trazar una raya larga sin regla. Cada trocito se tuerce solo un poco... y al final, te sale una curva.",
   "trozos": [
    "Es como trazar",
    "una raya",
    "*sin regla*",
    "Cada trocito",
    "se tuerce *un poco*",
    "y al final",
    "te sale una *curva*"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "escena": "s7"
  },
  {
   "linea": "L10",
   "texto": "Con cada paso, tu cerebro calcula hacia dónde es recto. Sin nada lejano a lo que mirar, esos pequeños errores se van sumando.",
   "trozos": [
    "Con cada *paso*",
    "tu *cerebro* calcula",
    "hacia dónde",
    "es *recto*",
    "Sin nada *lejano*",
    "a lo que mirar",
    "esos pequeños *errores*",
    "se van *sumando*"
   ]
  },
  {
   "pausa": 0.5
  },
  {
   "escena": "s8"
  },
  {
   "linea": "L11",
   "texto": "El sol hace de regla. Por eso, en las películas, el que se pierde en el bosque acaba otra vez en el mismo árbol.",
   "trozos": [
    "El *sol*",
    "hace de *regla*",
    "Por eso",
    "en las *películas*",
    "el que se pierde",
    "en el bosque",
    "acaba otra vez",
    "en el *mismo árbol*"
   ]
  },
  {
   "pausa": 0.4
  },
  {
   "escena": "s9"
  },
  {
   "linea": "L12",
   "texto": "No es un fallo de guion. Sin sol, tú harías lo mismo.",
   "trozos": [
    "No es un fallo",
    "de *guion*",
    "Sin *sol*",
    "tú harías",
    "*lo mismo*"
   ]
  },
  {
   "pausa": 1.1
  }
 ]
}```

## `videos/002-microondas/timeline.json`
```json
{
 "titulo": "Cómo calienta el microondas",
 "voces": {"narrador": {"voz": "em_alex", "vel": 1.05}},
 "inicio": 0.15,
 "items": [
  {"escena": "s1"},
  {"linea": "L1", "texto": "¿Cómo calienta el microondas la comida... si dentro no hay ni una llama?",
   "trozos": ["¿Cómo calienta", "el *microondas*", "la comida", "si dentro no hay", "ni una *llama*?"]},
  {"pausa": 0.35},
  {"linea": "L2", "texto": "El truco está en el agua que lleva la comida.",
   "trozos": ["El truco está", "en el *agua*", "que lleva la comida"]},
  {"pausa": 0.4},
  {"escena": "s2"},
  {"linea": "L3", "texto": "Cada molécula de agua tiene un lado positivo y otro negativo, como la aguja de una brújula.",
   "trozos": ["Cada *molécula* de agua", "tiene un lado *positivo*", "y otro *negativo*", "como la aguja", "de una *brújula*"]},
  {"pausa": 0.35},
  {"escena": "s3"},
  {"linea": "L4", "texto": "El microondas llena la caja de ondas que cambian de sentido dos mil cuatrocientos cincuenta millones de veces por segundo.",
   "trozos": ["El microondas", "llena la caja", "de *ondas*", "que cambian de sentido", "*2.450 millones*", "de veces", "por *segundo*"]},
  {"pausa": 0.35},
  {"escena": "s4"},
  {"linea": "L5", "texto": "Las moléculas intentan seguirlas: giran, chocan y se rozan unas con otras.",
   "trozos": ["Las moléculas", "intentan *seguirlas*", "*giran*", "*chocan*", "y se *rozan*", "unas con otras"]},
  {"pausa": 0.3},
  {"escena": "s5"},
  {"linea": "L6", "texto": "Es como frotarte las manos cuando hace frío: tanto roce acaba en calor.",
   "trozos": ["Es como *frotarte*", "*las manos*", "cuando hace frío", "tanto roce", "acaba en *calor*"]},
  {"pausa": 0.4},
  {"escena": "s6"},
  {"linea": "L7", "texto": "Por eso el plato apenas se calienta por sí solo: casi no tiene agua. Si quema, es por la comida de encima.",
   "trozos": ["Por eso el *plato*", "apenas se calienta", "por sí solo", "casi no tiene *agua*", "Si quema", "es por la *comida*", "de encima"]},
  {"pausa": 0.4},
  {"escena": "s7"},
  {"linea": "L8", "texto": "Y no, no calienta de dentro hacia fuera. Las ondas solo entran unos centímetros; el centro se calienta después, por contacto.",
   "trozos": ["Y no", "no calienta", "*de dentro hacia fuera*", "Las ondas solo entran", "unos *centímetros*", "el centro se calienta", "*después*", "por contacto"]},
  {"pausa": 0.45},
  {"escena": "s8"},
  {"linea": "L9", "texto": "Lo mejor es cómo se descubrió. En los años cuarenta, un ingeniero que trabajaba con radares notó que la golosina de su bolsillo se había derretido.",
   "trozos": ["Lo mejor", "es cómo se *descubrió*", "En los *años 40*", "un ingeniero", "que trabajaba con *radares*", "notó que la golosina", "de su *bolsillo*", "se había *derretido*"]},
  {"pausa": 0.35},
  {"escena": "s9"},
  {"linea": "L10", "texto": "El primer microondas que se vendió medía un metro ochenta, y pesaba unos trescientos cuarenta kilos.",
   "trozos": ["El primer microondas", "que se vendió", "medía *1,80 metros*", "y pesaba unos", "*340 kilos*"]},
  {"pausa": 0.4},
  {"escena": "s10"},
  {"linea": "L11", "texto": "Ese aparato que tienes en casa empezó con un bolsillo pringado.",
   "trozos": ["Ese aparato", "que tienes en *casa*", "empezó con un", "*bolsillo pringado*"]},
  {"pausa": 1.1}
 ]
}
```

## `videos/003-dedos-arrugados/timeline.json`
```json
{
 "titulo": "Por qué se arrugan los dedos en el agua",
 "voces": {
  "narrador": {
   "voz": "em_alex",
   "vel": 1.07
  }
 },
 "inicio": 0.15,
 "items": [
  {
   "escena": "s1"
  },
  {
   "linea": "L1",
   "texto": "¿Por qué se te arrugan los dedos en el agua? Te adelanto algo: no es por el agua.",
   "trozos": [
    "¿Por qué se te arrugan",
    "los *dedos*",
    "en el agua?",
    "Te adelanto algo:",
    "*no es por el agua*"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "escena": "s2"
  },
  {
   "linea": "L2",
   "texto": "Siempre se dijo que la piel se empapa como una esponja, y se arruga.",
   "trozos": [
    "Siempre se dijo",
    "que la piel se empapa",
    "como una *esponja*",
    "y se arruga"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "escena": "s3"
  },
  {
   "linea": "L3",
   "texto": "Pero en los años treinta, unos médicos vieron algo raro: los pacientes con un nervio de la mano cortado tenían esos dedos lisos, aunque pasaran el mismo rato en el agua.",
   "trozos": [
    "Pero en los *años 30*",
    "unos médicos",
    "vieron algo *raro*",
    "los pacientes",
    "con un *nervio* de la mano",
    "*cortado*",
    "tenían esos dedos *lisos*",
    "aunque pasaran",
    "el mismo rato en el agua"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "escena": "s4"
  },
  {
   "linea": "L4",
   "texto": "O sea: las arrugas las encarga tu sistema nervioso.",
   "trozos": [
    "O sea:",
    "las arrugas las encarga",
    "tu *sistema nervioso*"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "escena": "s5"
  },
  {
   "linea": "L5",
   "texto": "Tras un rato en remojo, los nervios estrechan los vasos sanguíneos de las yemas. La piel de encima pierde volumen, y se frunce.",
   "trozos": [
    "Tras un rato en *remojo*",
    "los nervios estrechan",
    "los *vasos sanguíneos*",
    "de las yemas",
    "La piel de encima",
    "pierde *volumen*",
    "y se *frunce*"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "escena": "s6"
  },
  {
   "linea": "L6",
   "texto": "Como una funda de cojín cuando le sacas relleno: sobra tela, y salen pliegues.",
   "trozos": [
    "Como una funda",
    "de *cojín*",
    "cuando le sacas *relleno*",
    "sobra tela",
    "y salen *pliegues*"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "escena": "s7"
  },
  {
   "linea": "L7",
   "texto": "Tanto, que los médicos lo usan como prueba para ver si un nervio funciona.",
   "trozos": [
    "Tanto, que los médicos",
    "lo usan como *prueba*",
    "para ver si",
    "un *nervio funciona*"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "escena": "s8"
  },
  {
   "linea": "L8",
   "texto": "¿Y para qué sirve? Una idea es que hacen de dibujo de neumático, para agarrar mejor en mojado.",
   "trozos": [
    "¿Y para qué *sirve*?",
    "Una idea es",
    "que hacen de dibujo",
    "de *neumático*",
    "para agarrar mejor",
    "*en mojado*"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "escena": "s9"
  },
  {
   "linea": "L9",
   "texto": "En dos mil trece, un estudio dijo que sí, con canicas mojadas. Al año siguiente, otro no vio ninguna diferencia. El debate sigue abierto.",
   "trozos": [
    "En *2013*",
    "un estudio dijo *que sí*",
    "con canicas mojadas",
    "Al año siguiente",
    "otro *no vio*",
    "ninguna diferencia",
    "El debate",
    "sigue *abierto*"
   ]
  },
  {
   "pausa": 0.4
  },
  {
   "escena": "s10"
  },
  {
   "linea": "L10",
   "texto": "Y lo más curioso: un estudio pequeño de dos mil veinticinco vio que las arrugas salen siempre con el mismo dibujo.",
   "trozos": [
    "Y lo más *curioso*",
    "un estudio pequeño",
    "de *2025*",
    "vio que las arrugas",
    "salen siempre",
    "con el *mismo dibujo*"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "linea": "L11",
   "texto": "Como una segunda huella dactilar... que solo aparece en la bañera.",
   "trozos": [
    "Como una segunda",
    "*huella dactilar*",
    "que solo aparece",
    "en la *bañera*"
   ]
  },
  {
   "pausa": 1.1
  }
 ]
}```

## `videos/004-cebolla/timeline.json`
```json
{
 "titulo": "Por qué la cebolla te hace llorar",
 "voces": {
  "narrador": {
   "voz": "em_alex",
   "vel": 1.07
  }
 },
 "inicio": 0.15,
 "items": [
  {
   "escena": "s1"
  },
  {
   "linea": "L1",
   "texto": "¿Por qué lloras al cortar cebolla... si no te ha hecho nada?",
   "trozos": [
    "¿Por qué *lloras*",
    "al cortar *cebolla*",
    "si no te ha",
    "hecho *nada*?"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "escena": "s2"
  },
  {
   "linea": "L2",
   "texto": "Porque la cebolla esconde un arma de dos piezas. En sus células guarda, por separado, unas moléculas con azufre y una enzima. Entera, no se tocan.",
   "trozos": [
    "Porque la cebolla",
    "esconde un *arma*",
    "de *dos piezas*",
    "En sus células",
    "guarda, por separado",
    "unas moléculas",
    "con *azufre*",
    "y una *enzima*",
    "Entera,",
    "*no se tocan*"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "escena": "s3"
  },
  {
   "linea": "L3",
   "texto": "Al cortarla, rompes las células, y las dos piezas se mezclan.",
   "trozos": [
    "Al *cortarla*",
    "rompes las células",
    "y las dos piezas",
    "se *mezclan*"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "escena": "s4"
  },
  {
   "linea": "L4",
   "texto": "Como esas pulseras de luz de las fiestas: las doblas, se rompe un tubito, se juntan dos líquidos, y se encienden.",
   "trozos": [
    "Como esas *pulseras*",
    "*de luz*",
    "de las fiestas",
    "las *doblas*",
    "se rompe un tubito",
    "se juntan dos líquidos",
    "y se *encienden*"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "escena": "s5"
  },
  {
   "linea": "L5",
   "texto": "Lo que sale es un gas, que sube hasta tus ojos e irrita sus nervios. Y el ojo hace lo de siempre: suelta lágrimas para lavar lo que le molesta.",
   "trozos": [
    "Lo que sale",
    "es un *gas*",
    "que sube",
    "hasta tus *ojos*",
    "e irrita sus nervios",
    "Y el ojo",
    "hace lo de siempre",
    "suelta *lágrimas*",
    "para *lavar*",
    "lo que le molesta"
   ]
  },
  {
   "pausa": 0.4
  },
  {
   "escena": "s6"
  },
  {
   "linea": "L6",
   "texto": "Lo curioso: hasta dos mil dos se creía que ese gas salía solo. Una empresa japonesa descubrió que hacía falta otra enzima más... y ganó un Ig Nóbel, el premio a la ciencia más curiosa.",
   "trozos": [
    "Lo *curioso*",
    "hasta *2002*",
    "se creía que ese gas",
    "salía *solo*",
    "Una empresa *japonesa*",
    "descubrió que hacía falta",
    "*otra enzima* más",
    "y ganó un *Ig Nobel*",
    "el premio a la ciencia",
    "más *curiosa*"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "escena": "s7"
  },
  {
   "linea": "L7",
   "texto": "Después, bajando esas enzimas, crearon una cebolla que no hace llorar. La llamaron Smail Bol: bola sonriente.",
   "trozos": [
    "Después, bajando",
    "esas enzimas",
    "crearon una cebolla",
    "que *no hace llorar*",
    "La llamaron",
    "*Smile Ball*",
    "bola *sonriente*"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "linea": "L7b",
   "texto": "En otros países venden otra parecida, lograda tras unos treinta años de cruces.",
   "trozos": [
    "En otros países",
    "venden otra parecida",
    "lograda tras unos",
    "*30 años* de cruces"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "escena": "s8"
  },
  {
   "linea": "L7c",
   "texto": "¿Y si no tienes ninguna? Un estudio de dos mil veinticinco lo grabó a cámara superlenta: con cuchillo afilado y cortando despacio, saltan menos gotitas.",
   "trozos": [
    "¿Y si no tienes *ninguna*?",
    "Un estudio de *2025*",
    "lo grabó",
    "a cámara *superlenta*",
    "con cuchillo *afilado*",
    "y cortando *despacio*",
    "saltan menos *gotitas*"
   ]
  },
  {
   "pausa": 0.4
  },
  {
   "escena": "s9"
  },
  {
   "linea": "L8",
   "texto": "Porque llorar con la cebolla no es pena. Es química.",
   "trozos": [
    "Porque llorar",
    "con la cebolla",
    "no es *pena*",
    "Es *química*"
   ]
  },
  {
   "pausa": 1.0
  }
 ]
}```

## `videos/005-brazo-solo/timeline.json`
```json
{
 "titulo": "Tu brazo se va a levantar solo",
 "voces": {
  "narrador": {
   "voz": "em_alex",
   "vel": 1.0
  }
 },
 "inicio": 0.15,
 "items": [
  {
   "escena": "s1"
  },
  {
   "linea": "L1",
   "texto": "Haz esto ahora: tu brazo se va a levantar solo.",
   "trozos": [
    "Haz esto *ahora*",
    "tu *brazo*",
    "se va a levantar",
    "*solo*"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "linea": "L1b",
   "texto": "Y al de al lado, que no ha empujado, no le pasará nada.",
   "trozos": [
    "Y al de al lado",
    "que *no ha empujado*",
    "no le pasará *nada*"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "escena": "s2"
  },
  {
   "linea": "L2",
   "texto": "Ponte en el marco de una puerta, y empuja hacia fuera con el dorso de la mano. Fuerte. Unos treinta segundos.",
   "trozos": [
    "Ponte en el marco",
    "de una *puerta*",
    "y empuja hacia fuera",
    "con el *dorso* de la mano",
    "*Fuerte*",
    "Unos *30 segundos*"
   ]
  },
  {
   "pausa": 0.4
  },
  {
   "linea": "L3",
   "texto": "Ahora sal, deja el brazo muerto... y mira.",
   "trozos": [
    "Ahora *sal*",
    "deja el brazo *muerto*",
    "y *mira*"
   ]
  },
  {
   "pausa": 1.6
  },
  {
   "linea": "L4",
   "texto": "Sube solo. Como si llevara un globo atado.",
   "trozos": [
    "Sube *solo*",
    "Como si llevara",
    "un *globo* atado"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "linea": "L4b",
   "texto": "A mucha gente le funciona a la primera. Si a ti no, empuja un poco más de rato.",
   "trozos": [
    "A mucha gente",
    "le funciona",
    "a la *primera*",
    "Si a ti no",
    "empuja un poco",
    "*más de rato*"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "escena": "s3"
  },
  {
   "linea": "L5",
   "texto": "Tiene nombre: fenómeno de Kónstam. Lo describió un neurólogo alemán en mil novecientos quince.",
   "trozos": [
    "Tiene nombre:",
    "fenómeno de *Kohnstamm*",
    "Lo describió",
    "un neurólogo alemán",
    "en *1915*"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "escena": "s4"
  },
  {
   "linea": "L6",
   "texto": "Después de tanto rato empujando, el músculo sigue contrayéndose por su cuenta, aunque tú ya hayas parado.",
   "trozos": [
    "Después de tanto rato",
    "*empujando*",
    "el músculo sigue",
    "contrayéndose",
    "*por su cuenta*",
    "aunque tú",
    "ya hayas parado"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "escena": "s5"
  },
  {
   "linea": "L7",
   "texto": "Como cuando bajas de un barco, y sigues notando el balanceo en tierra firme.",
   "trozos": [
    "Como cuando bajas",
    "de un *barco*",
    "y sigues notando",
    "el *balanceo*",
    "en tierra firme"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "escena": "s6"
  },
  {
   "linea": "L8",
   "texto": "Lo más raro es la sensación: el brazo parece más ligero que nunca. Tu cerebro no ha dado la orden de subirlo, así que no lo siente como algo que haces tú.",
   "trozos": [
    "Lo más raro",
    "es la *sensación*",
    "el brazo parece",
    "más *ligero* que nunca",
    "Tu *cerebro*",
    "no ha dado la orden",
    "así que no lo siente",
    "como algo que *haces tú*"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "escena": "s7"
  },
  {
   "linea": "L9",
   "texto": "Y si intentas bajarlo a la fuerza, notas como si algo empujara desde dentro. Por qué pasa exactamente, todavía se discute.",
   "trozos": [
    "Y si intentas",
    "*bajarlo* a la fuerza",
    "notas como si algo",
    "*empujara* desde dentro",
    "Por qué pasa exactamente",
    "todavía se *discute*"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "escena": "s8"
  },
  {
   "linea": "L10",
   "texto": "¿Te ha subido? Cuéntamelo en comentarios.",
   "trozos": [
    "¿Te ha *subido*?",
    "Cuéntamelo",
    "en *comentarios*"
   ]
  },
  {
   "pausa": 1.4
  }
 ]
}```

## `videos/006-tostada/timeline.json`
```json
{
 "titulo": "Por qué la tostada cae del lado de la mantequilla",
 "voces": {
  "narrador": {
   "voz": "em_alex",
   "vel": 0.95
  }
 },
 "inicio": 0.15,
 "items": [
  {
   "escena": "s1"
  },
  {
   "linea": "L1",
   "texto": "¿Por qué la tostada siempre cae del lado de la mantequilla?",
   "trozos": [
    "¿Por qué la *tostada*",
    "siempre cae",
    "del lado de",
    "la *mantequilla*?"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "linea": "L2",
   "texto": "No es mala suerte. Es física.",
   "trozos": [
    "No es *mala suerte*",
    "Es *física*"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "escena": "s2"
  },
  {
   "linea": "L3",
   "texto": "Cuando se resbala del borde de la mesa, empieza a girar mientras cae.",
   "trozos": [
    "Cuando se resbala",
    "del *borde* de la mesa",
    "empieza a *girar*",
    "mientras cae"
   ]
  },
  {
   "pausa": 0.25
  },
  {
   "linea": "L4",
   "texto": "Y desde la altura de una mesa normal, le da tiempo a dar más o menos media vuelta. Justo la necesaria para caer boca abajo.",
   "trozos": [
    "Y desde la altura",
    "de una *mesa* normal",
    "le da tiempo a dar",
    "más o menos",
    "*media vuelta*",
    "Justo la necesaria",
    "para caer *boca abajo*"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "escena": "s3"
  },
  {
   "linea": "L5",
   "texto": "Es como saltar de un trampolín demasiado bajo: te da tiempo a empezar la voltereta, pero no a terminarla.",
   "trozos": [
    "Es como saltar",
    "de un *trampolín*",
    "demasiado bajo",
    "te da tiempo a empezar",
    "la *voltereta*",
    "pero *no a terminarla*"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "escena": "s4"
  },
  {
   "linea": "L6",
   "texto": "Lo calculó en mil novecientos noventa y cinco el físico Robert Matius, y le dieron un Ig Nóbel.",
   "trozos": [
    "Lo calculó en *1995*",
    "el físico",
    "*Robert Matthews*",
    "y le dieron",
    "un *Ig Nobel*"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "linea": "L7",
   "texto": "Años después lo comprobó con más de mil escolares británicos. Tiraron casi diez mil tostadas, y el sesenta y dos por ciento cayó del lado de la mantequilla.",
   "trozos": [
    "Años después",
    "lo *comprobó*",
    "con más de *mil escolares*",
    "británicos",
    "Tiraron casi",
    "*10.000 tostadas*",
    "y el *62 %*",
    "cayó del lado",
    "de la mantequilla"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "escena": "s5"
  },
  {
   "linea": "L8",
   "texto": "Para que cayera bien, la mesa tendría que medir más de tres metros. Una mesa para gigantes.",
   "trozos": [
    "Para que cayera *bien*",
    "la mesa tendría",
    "que medir más de",
    "*3 metros*",
    "Una mesa",
    "para *gigantes*"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "escena": "s6"
  },
  {
   "linea": "L9",
   "texto": "Y según Matius, las mesas miden lo que miden porque nosotros medimos lo que medimos. Y no podríamos ser mucho más altos sin rompernos la cabeza en cada caída.",
   "trozos": [
    "Y según *Matthews*",
    "las mesas miden",
    "lo que miden",
    "porque *nosotros*",
    "medimos lo que medimos",
    "Y no podríamos ser",
    "mucho *más altos*",
    "sin rompernos la cabeza",
    "en cada *caída*"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "linea": "L10",
   "texto": "Así que, si tu tostada cae mal, échale la culpa a tu altura.",
   "trozos": [
    "Así que",
    "si tu tostada",
    "cae *mal*",
    "échale la culpa",
    "a tu *altura*"
   ]
  },
  {
   "pausa": 2.1
  }
 ]
}```

## `videos/007-leer-en-voz-alta/timeline.json`
```json
{
 "titulo": "Leer en voz alta",
 "voces": {
  "narrador": {
   "voz": "em_alex",
   "vel": 0.98
  }
 },
 "inicio": 0.15,
 "items": [
  {
   "escena": "s1"
  },
  {
   "linea": "L1",
   "texto": "Estos dos estudian lo mismo. Uno lo lee en voz alta... y se acuerda de más.",
   "trozos": [
    "Estos dos estudian",
    "lo *mismo*",
    "Uno lo lee",
    "en *voz alta*",
    "y se acuerda",
    "de *más*"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "linea": "L1b",
   "texto": "Mismo libro, mismo rato, misma mesa.",
   "trozos": [
    "Mismo *libro*",
    "mismo *rato*",
    "misma *mesa*"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "escena": "s2"
  },
  {
   "linea": "L2",
   "texto": "Tiene nombre: efecto de producción. Lo que dices en voz alta deja una huella extra en tu memoria.",
   "trozos": [
    "Tiene nombre:",
    "efecto de *producción*",
    "Lo que dices",
    "en voz alta",
    "deja una *huella extra*",
    "en tu memoria"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "linea": "L3",
   "texto": "Al leerlo, no solo lo ves: también lo pronuncias, y te oyes. Y cuando toca recordar, tu cerebro tiene una pista más: esto lo dije yo.",
   "trozos": [
    "Al leerlo",
    "no solo lo *ves*",
    "también lo *pronuncias*",
    "y te *oyes*",
    "Y cuando toca recordar",
    "tu cerebro tiene",
    "una *pista* más",
    "*esto lo dije yo*"
   ]
  },
  {
   "pausa": 0.4
  },
  {
   "escena": "s3"
  },
  {
   "linea": "L4",
   "texto": "En dos mil diecisiete, en una universidad de Canadá, compararon cuatro formas de estudiar. La peor: leer en silencio. Después, oír a otra persona. Luego, oírte a ti mismo grabado. Y la mejor: leerlo tú, en voz alta.",
   "trozos": [
    "En *2017*",
    "en una universidad",
    "de *Canadá*",
    "compararon",
    "*4 formas* de estudiar",
    "La peor:",
    "leer en *silencio*",
    "Después, oír",
    "a *otra persona*",
    "Luego, oírte",
    "a ti mismo *grabado*",
    "Y la mejor:",
    "leerlo tú",
    "en *voz alta*"
   ]
  },
  {
   "pausa": 0.4
  },
  {
   "escena": "s4"
  },
  {
   "linea": "L5",
   "texto": "Pero tiene trampa. Funciona como un subrayador: si subrayas una frase, destaca. Si lo subrayas todo, no destaca nada.",
   "trozos": [
    "Pero tiene *trampa*",
    "Funciona como",
    "un *subrayador*",
    "si subrayas una frase",
    "*destaca*",
    "Si lo subrayas *todo*",
    "no destaca *nada*"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "linea": "L6",
   "texto": "En los experimentos, cuando todo se leía en voz alta, la ventaja desaparecía.",
   "trozos": [
    "En los experimentos",
    "cuando *todo* se leía",
    "en voz alta",
    "la ventaja",
    "*desaparecía*"
   ]
  },
  {
   "pausa": 0.3
  },
  {
   "linea": "L6b",
   "texto": "Y no hace falta gritar: escribirlo, teclearlo o incluso moverlo con los labios también ayuda.",
   "trozos": [
    "Y no hace falta *gritar*",
    "*escribirlo*",
    "*teclearlo*",
    "o incluso moverlo",
    "con los *labios*",
    "también ayuda"
   ]
  },
  {
   "pausa": 0.35
  },
  {
   "escena": "s5"
  },
  {
   "linea": "L7",
   "texto": "Así que lee en voz alta solo lo importante. Y un último detalle: a tu cerebro le sirve más tu voz que la de los demás.",
   "trozos": [
    "Así que lee en voz alta",
    "solo lo *importante*",
    "Y un último detalle:",
    "a tu cerebro",
    "le sirve más",
    "*tu voz*",
    "que la de los demás"
   ]
  },
  {
   "pausa": 1.5
  }
 ]
}```
