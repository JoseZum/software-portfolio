# The cloth of the hours: one whole day of sky on a single strip, art/hours-sky.webp.
# Height is altitude. Width is time and runs to the LEFT, so the evening is brighter in the west
# (right) and the morning in the east (left), as the cloth slides behind the clock (hours.css).
# python tools/sky.py   Needs numpy and Pillow.
from pathlib import Path
import numpy as np
from PIL import Image

WINDOW = 1 / 12         # the share of the day seen across the screen; .hours-cloth is 1 + 1/WINDOW wide
SIZE = (1200, 128)
STOPS = [0, .45, .76, 1]  # zenith ... horizon
DAY = {                 # 0 noon, .25 sunset, .5 midnight, .75 sunrise
    .00: '1b4674 37719c 7d9ea3 c2a066',
    .08: '1f4475 45749a 939c90 cba05c',  # the afternoon turns gold
    .13: '293f77 5f6f95 b5947a dda055',
    .17: '333974 7b6289 cd8058 eda04e',
    .21: '39306a 8a4771 d9623f f59c4a',  # sunset
    .25: '35285f 783a69 bf4e4b e88443',
    .29: '2b2355 5c3064 933f60 bd6055',  # the red cools to purple
    .33: '201c48 422859 663566 84496a',
    .37: '151538 2b2149 44305f 573f6c',  # and the purple to black
    .42: '0a0f28 171b3d 262a54 32355f',
    .47: '050916 0b142b 122341 1a3054',
    .55: '050916 0b152c 122542 1b3458',
    .61: '081024 101f40 1c345a 2a4a70',  # the blue hour
    .66: '101b40 20305f 3c4d7c 5c6a90',
    .70: '1b2b5c 3f4a80 7268a0 9b83a6',  # lavender
    .74: '27407a 62689f a98bab d8a2a6',  # rose
    .78: '2f5688 7d8fb4 d2a6a4 f0bf9c',  # peach
    .83: '2f6192 7ba3ba cdbfa4 eccb93',  # pale gold
    .89: '275885 5c90b0 a8b6a6 d8bc83',
    .95: '1f4d7b 437ca3 8aa6a5 c9aa70',
}

def linear(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def encoded(c): return np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]])
M2 = np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]])
def lab(rgb): return np.cbrt(linear(rgb) @ M1.T) @ M2.T       # OKLab, so blends never turn grey-brown
def rgb(l): return encoded((l @ np.linalg.inv(M2).T) ** 3 @ np.linalg.inv(M1).T)

times = sorted(DAY)
keys = lab(np.array([[[int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)] for c in DAY[t].split()] for t in times]))
fine = np.arange(2000) / 2000
day = np.stack([np.interp(fine, times, keys[:, s, k], period=1) for s in range(4) for k in range(3)], -1)
bell = np.exp(-.5 * (np.arange(-120, 121) / 32) ** 2); bell /= bell.sum()   # no corners between the hours
day = np.stack([np.convolve(np.r_[c[-120:], c, c[:120]], bell, 'valid') for c in day.T], -1).reshape(-1, 4, 3)

w, h = SIZE
at = (1 + WINDOW / 2 - (np.arange(w) + .5) / w * (1 + WINDOW)) % 1
rows = (np.arange(h) + .5) / h
column = np.stack([np.stack([np.interp(at, fine, day[:, s, k], period=1) for k in range(3)], -1) for s in range(4)])
i = np.clip(np.searchsorted(STOPS, rows) - 1, 0, 2); f = (rows - np.array(STOPS)[i]) / np.diff(STOPS)[i]
out = rgb(column[i] * (1 - f)[:, None, None] + column[i + 1] * f[:, None, None])
Image.fromarray(np.uint8(np.clip(out, 0, 1) * 255 + .5)).save(
    Path(__file__).parent.parent / 'art/hours-sky.webp', lossless=True, quality=100, method=6)
