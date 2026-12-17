"""Build the local texture plates. Run from the repository root with numpy, scipy and Pillow."""
from pathlib import Path
from urllib.request import Request, urlopen
import numpy as np
from PIL import Image, ImageOps
from scipy.ndimage import gaussian_filter

out = Path('assets')
out.mkdir(exist_ok=True)
sin, cos, pi = np.sin, np.cos, np.pi


def expose(a, name, gain=1):
    a *= gain
    for radius, strength in [(1.3, .26), (5, .21), (22, .27), (68, .36)]:
        small = a[::4, ::4] if radius > 10 else a
        scale = len(a) // len(small)
        blur = gaussian_filter(small, (radius / scale, radius / scale, 0))
        a += strength * blur.repeat(scale, 0).repeat(scale, 1)
    a = 1 - np.exp(-a)
    Image.fromarray(np.uint8(a * 255)).save(out / (name + '.webp'), quality=95)


def scatter(a, x, y, rgb):
    h, w = a.shape[:2]
    u, v = np.int32((.5 + x * .37) * w), np.int32(h / 2 + y * .37 * w)
    np.add.at(a, (v.clip(0, h-1), u.clip(0, w-1)), rgb)


def loom():
    rng = np.random.default_rng(859)
    a = np.zeros((1800, 2400, 3), 'f')
    for i in range(150):
        t = rng.random((36, 3400)) * 2*pi
        s = rng.random((36, 1)) * 2*pi
        r = .31 + .055*cos(5*s+3*t) + .016*sin(12*s-4*t)
        f = s+2*t + .6*cos(3*t)
        noise = .001 + rng.power(.25, s.shape)*.013
        if i > 128:
            noise = rng.random(s.shape)**3*.15
        r += rng.normal(size=s.shape)*noise + rng.normal(size=t.shape)*noise*.3
        x = .78*cos(t) + .07*sin(2*t) + r*cos(f)*cos(t) + .10*sin(f)*sin(t)
        y = .45*sin(t) - .20*cos(t) + .13*sin(2*t+.6) + r*(.82*sin(f)+.55*cos(f)*sin(t))
        y += .062
        l = (.29 + .71*cos(4*s+3*t)**4) * (.26 + .74*rng.power(.29, s.shape))
        l *= .5 + .5*rng.random(t.shape)**4
        l += (rng.random(t.shape) > .9975) * 7
        c = (.5 + .5*sin(2*t-1.4+.6*sin(f)))**2
        b = (.5 + .5*cos(t-.75+.7*sin(f)))**3
        rgb = np.stack([.04+.44*b, .10+.92*c, 1.66-.52*c], -1)
        scatter(a, x, y, rgb * l[...,None])
    expose(a, 'loom', .31)


def horse():
    url = 'https://upload.wikimedia.org/wikipedia/commons/d/dd/Muybridge_race_horse_animated.gif'
    src = Image.open(urlopen(Request(url, headers={'User-Agent': 'InteractionAtlas/1.0 (https://github.com/gelbius-foundry)'})))
    sheet = Image.new('L', (300*src.n_frames, 180))
    for i in range(src.n_frames):
        src.seek(i)
        frame = src.convert('L').crop((0, 0, 300, 180))
        mask = ImageOps.invert(frame).point(lambda a: max(0,min(255,(a-81)*1.8)))
        sheet.paste(mask,(i*300,0))
    sheet.save(out / 'gallop.png')


if __name__ == '__main__':
    import sys
    for task in (sys.argv[1:] or ['loom','horse']):
        {'loom': loom, 'horse': horse}[task]()
