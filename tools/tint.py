"""Färbt die Kachelbilder Ton in Ton: prototype/art/<name>.webp -> <name>-t.webp.
Entspricht mix-blend-mode:luminosity mit 38 % Deckkraft. Fest eingerechnet, weil iOS gemischte Bilder nicht an runden Ecken abschneidet."""
import numpy as np
from pathlib import Path
from PIL import Image
ART = Path(__file__).parent.parent / 'prototype/art'
TILE = dict(x01='f58d78', cricket='a6cf52', coach='84b8f2', clock='ffc43a', shanghai='c79df0', bobs='74cdb2', cup='f0d3a0')
TILE.update({f'x01-{n}': TILE['x01'] for n in (101, 301, 701)})  # Seiten der X01-Kachel
W = np.array([.3, .59, .11])
def tint(rgb, tile):
    m = np.array([int(tile[i:i + 2], 16) for i in (0, 2, 4)]) / 255
    c = np.clip((rgb - .5) * 1.1 + .5, 0, 1); l = c @ W
    b = m + (l - m @ W)[..., None]                      # Farbe der Kachel, Helligkeit des Bildes
    lo, hi, L = b.min(-1, keepdims=True), b.max(-1, keepdims=True), l[..., None]
    b = np.where(lo < 0, L + (b - L) * L / np.maximum(L - lo, 1e-9), b)
    b = np.where(hi > 1, L + (b - L) * (1 - L) / np.maximum(hi - L, 1e-9), b)
    return .62 * m + .38 * b
if __name__ == '__main__':
    for k, tile in TILE.items():
        a = tint(np.asarray(Image.open(ART / f'{k}.webp').convert('RGB')) / 255, tile)
        Image.fromarray((a.clip(0, 1) * 255).round().astype('uint8')).save(ART / f'{k}-t.webp', quality=84, method=6)
    for c in ('ffd257', '18211d'): print(c, '#' + ''.join(f'{round(x * 255):02x}' for x in tint(np.array([[int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)]]), TILE['clock'])[0]))
