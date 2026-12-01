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
