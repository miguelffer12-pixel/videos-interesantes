// Renderiza la foto de perfil, la marca de agua y el banner. Uso: node marca/render-marca.js
const { chromium } = require('playwright'); const path = require('path');
const piezas = [['perfil', 1080, 1080, 'foto-perfil.png', true], ['marca', 150, 150, 'marca-agua-youtube.png', false], ['banner', 2560, 1440, 'banner-youtube.png', true]];
(async () => {
  const b = await chromium.launch();
  for (const [t, w, h, out, opaco] of piezas) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto('file://' + path.join(__dirname, 'marca.html') + `?t=${t}&w=${w}&h=${h}`);
    await p.evaluate(() => window.dibujar());
    await p.screenshot({ path: path.join(__dirname, out), omitBackground: !opaco, clip: { x: 0, y: 0, width: w, height: h } });
    console.log(out);
  }
  await b.close();
})();
