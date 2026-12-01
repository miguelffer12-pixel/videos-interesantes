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
