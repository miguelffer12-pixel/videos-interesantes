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
