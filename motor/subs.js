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
