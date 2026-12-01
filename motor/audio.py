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
