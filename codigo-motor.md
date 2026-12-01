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
- `monigote({x, y, s, fase, mira, cara, brazos, venda, mochila, pierna, suela, rot})`: el origen está en los pies. Mide unos 410 px a escala 1. Para el móvil, usar **s ≥ 0,8** como protagonista.
- Decorado: `arbol`, `nube`, `sol`, `duna`, `bocadillo`, `sello` («MITO»), `flecha`, `regla` (en escenas.js), `etiquetaCaja` (caja mostaza), `trazo(pts, k)` (camino que se dibuja poco a poco) y `panel`.
- Movimiento: `prog`, `eio`, `eout`, `back`, `pop(T, t0)` para que algo aparezca con rebote al decirlo.
- Lecciones del vídeo 001: los monigotes pequeños no se ven en el móvil; los decorados que pasan por detrás, mejor semitransparentes; en los mapas vistos desde arriba, el caminante es un punto mostaza «estás aquí» y sin texturas que parezcan ruido.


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

if (typeof module !== 'undefined') module.exports = { C, W, H, CX, FONT, clamp, lerp, prog, eio, eout, back, pop, fade, rnd, f, rad, g, txt, linea, escala, trazo, monigote, arbol, nube, sol, duna, bocadillo, sello, flecha, panel, etiquetaCaja };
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
def limita(x, techo_db=-3.2):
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
