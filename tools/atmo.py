"""Mischt nahtlos laufende Hintergrund-Atmosphaeren (90 s) aus den Rohaufnahmen.
Aufruf: python3 atmo.py <Ordner mit atmo-*.mp3> <Zielordner>"""
import subprocess, sys
import numpy as np
SR, LEN = 32000, 90
N = SR * LEN
src, out = sys.argv[1:3]
rng = np.random.default_rng(180)

def load(name, a, b):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{src}/atmo-{name}.mp3', '-ss', str(a), '-to', str(b),
                          '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)

def band(x, lo, hi):  # weicher Bandpass, ringfoermig, darum ohne Knacken an der Schleife
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    return np.fft.irfft(np.fft.rfft(x) * g, len(x))

def rms(x): return np.sqrt(np.mean(x ** 2)) + 1e-9

def put(buf, x, at):  # laeuft ueber das Ende hinaus wieder am Anfang weiter
    np.add.at(buf, (int(at) + np.arange(len(x))) % N, x)

def murmur(x, layers, dur, pitch):
    """Gemurmel: viele kurze, verschieden hohe Schnipsel uebereinander, kein Wort bleibt verstaendlich."""
    buf = np.zeros(N)
    for _ in range(int(layers * LEN / np.mean(dur))):
        n = int(rng.uniform(*dur) * SR); p = rng.uniform(*pitch)
        need = int(n * p) + 2
        if need >= len(x): continue
        s = rng.integers(0, len(x) - need)
        g = np.interp(np.arange(n) * p, np.arange(need), x[s:s + need])
        if rng.random() < .5: g = g[::-1]
        put(buf, g / max(rms(g), .02) * rng.uniform(.3, 1) * np.hanning(n), rng.integers(N))
    return buf / rms(buf)

def hall(x, sec, wet):
    t = np.arange(int(sec * SR)) / SR
    ir = rng.normal(size=len(t)) * np.exp(-6 * t / sec); ir /= np.sqrt(np.sum(ir ** 2))
    k = np.zeros(len(x)); k[:len(ir)] = ir
    return x + wet * band(np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(k), len(x)), 150, 3500)

def clinks(count):
    buf = np.zeros(N)
    for _ in range(count):
        t = np.arange(int(.35 * SR)) / SR; f = rng.uniform(2300, 3900)
        g = sum(np.sin(2 * np.pi * f * m * t) * np.exp(-t * d) * a for m, d, a in ((1, 16, 1), (1.51, 24, .6), (2.32, 40, .4)))
        put(buf, g * rng.uniform(.2, 1), rng.integers(N))
    return buf

def swell(depth):  # langsames An- und Abschwellen, passt nahtlos in die Schleife
    t = np.arange(N) / N * 2 * np.pi
    return 1 + depth * (np.sin(3 * t + 1) + .6 * np.sin(7 * t)) / 1.6

def chant(x, at, level, buf):
    x = x / rms(x) * level; a, b = int(1.2 * SR), int(1.8 * SR)
    x[:a] *= np.linspace(0, 1, a) ** 1.5; x[-b:] *= np.linspace(1, 0, b) ** 1.5
    put(buf, x, at * SR)

def save(name, l, r, ch, loud):
    y = np.stack([l + ch, r + ch], 1)
    y = np.tanh(y / rms(y) * .16) * .9
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                    '-af', f'volume={loud}dB', '-b:a', '96k', f'{out}/{name}.mp3'], input=y.astype(np.float32).tobytes(), check=True)

talk, low = load('kneipe', 0, 7.8), load('arena', .2, 3.7)
# Kneipe: Gemurmel, Glaeser, zweimal singt der Tresen mit
bed = lambda: hall(band(murmur(talk, 16, (.25, .9), (.75, 1.35)), 180, 2600), .5, .5) * swell(.2)
ch = np.zeros(N); pub = load('kneipe', 9.1, 27.6)
chant(pub, 20, 1.2, ch); chant(pub[:int(9.2 * SR)], 63, .95, ch)
save('kneipe', bed() + .5 * clinks(16), bed() + .5 * clinks(16), hall(band(ch, 200, 2400), .6, .6), 0)
# Arena: breites Raunen, Fangesang aus der Kurve
bed = lambda: hall(.8 * band(murmur(low, 14, (.4, 1.4), (.8, 1.2)), 150, 4000) + .5 * band(murmur(talk, 30, (.2, .7), (.7, 1.5)), 200, 2500), 1.8, .9) * swell(.25)
ch = np.zeros(N); ar = load('arena', 3.95, 19.7)
chant(ar, 24, 1.25, ch); chant(ar[:int(8.2 * SR)], 66, .95, ch)
save('arena', bed(), bed(), hall(band(ch, 150, 3500), 2, .8), 0)
# Finale: dichter, lauter, oefter
bed = lambda: hall(band(murmur(low, 26, (.3, 1.1), (.85, 1.5)), 200, 5500) + .4 * band(murmur(talk, 40, (.2, .6), (.9, 1.7)), 250, 3500), 2.2, 1) * swell(.35)
ch = np.zeros(N); fi = load('finale', 3.95, 19.7)
chant(fi, 14, 1.2, ch); chant(ar[:int(8.2 * SR)], 42, .9, ch); chant(fi, 62, 1.05, ch)
save('finale', bed(), bed(), hall(band(ch, 120, 4500), 2.2, .7), 2)
