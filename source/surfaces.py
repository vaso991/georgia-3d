"""Packs photographed CC0 textures into site/data/surf*.webp (Pillow, NumPy, SciPy).

usage: python3 -I source/surfaces.py <folder with the raw files> <output folder>

The raw folder holds ph/<name>.Diffuse.jpg and ph/<name>.nor_gl.jpg (Poly Haven, 1k) and
acg/<name>/<name>_1K-PNG_*.png (ambientCG, unzipped). README lists the names and licences.

Each output is one grey picture, four 512 px squares wide, so that the graphics card gets four
clean channels. Surfaces: brightness against the average, relief sideways, relief upwards,
warmth against the average (128 = no change in all four). Leaves: brightness, one random number
a leaf, unused, cover.
"""
import sys, math, random
import numpy as np
from PIL import Image
from scipy import ndimage as nd
RAW, OUT = sys.argv[1:3]
N = 512
SURFACES = [  # name, low-pass width that evens out blotches (in pixels of 1024), contrast
    ('asphalt_04', 60, 1.5), ('rectangular_paving', 120, 1.2), ('plaster_grey_04', 70, 1.3), ('red_brick', 160, 1.),
    ('concrete_wall_006', 90, 1.1), ('stone_wall_04', 200, .85), ('stone_block_wall', 120, 1.1), ('roof_09', 200, .9),
    ('bark_brown_02', 80, .9), ('grass_path_2', 110, .9), ('leafy_grass', 90, 1.)]
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
byte = lambda a: np.clip(np.round(a * 255), 0, 255).astype(np.uint8)
def half(a): return a.reshape(N, 2, N, 2).mean((1, 3))
def save(i, chans):
    Image.fromarray(np.concatenate(chans, 1)).save(f'{OUT}/surf{i}.webp', quality=72, method=6)
for i, (name, soft, gain) in enumerate(SURFACES):
    c = lin(np.asarray(Image.open(f'{RAW}/ph/{name}.Diffuse.jpg').convert('RGB')) / 255.)
    n = np.asarray(Image.open(f'{RAW}/ph/{name}.nor_gl.jpg').convert('RGB')) / 255.
    y = c @ [.2126, .7152, .0722]
    ratio = half(y / nd.gaussian_filter(y, soft, mode='wrap'))
    ratio = 1 + (ratio / ratio.mean() - 1) * gain
    w = half((c[..., 0] - c[..., 2]) / (y + .02)); w -= nd.gaussian_filter(w, soft / 2, mode='wrap')
    save(i, [byte(ratio / 2), byte(half(n[..., 0])), byte(half(n[..., 1])), byte(.5 + w * .35)])

def leaves(name, boxes, up):
    """Cut-outs of single leaves, stalk down: brightness and cover."""
    p = f'{RAW}/acg/{name}/{name}_1K-PNG_'
    col = lin(np.asarray(Image.open(p + 'Color.png').convert('RGB')) / 255.) @ [.2126, .7152, .0722]
    al = np.asarray(Image.open(p + 'Opacity.png').convert('L')) / 255.
    out = []
    for x0, y0, x1, y1 in boxes:
        a, y = al[y0:y1, x0:x1], col[y0:y1, x0:x1]
        y = np.where(a > .5, y / y[a > .5].mean(), 1.)
        im = Image.merge('LA', [Image.fromarray(byte(np.clip(y, 0, 2) / 2)), Image.fromarray(byte(a))])
        out.append(im.rotate(up, expand=True) if up else im)
    return out
random.seed(5)
R = random.uniform
class Card:
    def __init__(s): s.y = np.full((N, N), .5); s.id = np.full((N, N), .5); s.a = np.zeros((N, N))
    def put(s, im, x, y, length, ang, shade, squash=1.):
        """Lays a leaf with its stalk at x, y, pointing `ang` degrees clockwise from up."""
        k = length / im.height
        im = im.resize((max(2, int(im.width * k * squash)), max(2, int(length))), Image.LANCZOS)
        S = 2 * im.height + im.width; big = Image.new('LA', (S, S), (128, 0)); big.paste(im, (S // 2 - im.width // 2, S // 2 - im.height))
        big = np.asarray(big.rotate(-ang, resample=Image.BICUBIC, fillcolor=(128, 0))) / 255.
        x0, y0 = int(x) - S // 2, int(y) - S // 2
        u0, v0, u1, v1 = max(0, x0), max(0, y0), min(N, x0 + S), min(N, y0 + S)
        if u1 <= u0 or v1 <= v0: return
        b = big[v0 - y0:v1 - y0, u0 - x0:u1 - x0]; m = b[..., 1]; sl = (slice(v0, v1), slice(u0, u1))
        # what lies above throws a little shade on what lies below
        s.y[sl] *= 1 - .3 * nd.gaussian_filter(m, 5) * (1 - m)
        s.y[sl] = s.y[sl] * (1 - m) + b[..., 0] * shade * m; s.id[sl] = np.where(m > .5, R(0, 1), s.id[sl]); s.a[sl] = np.maximum(s.a[sl], m)
    def twig(s, x0, y0, x1, y1, w):
        n = int(math.hypot(x1 - x0, y1 - y0)); yy, xx = np.mgrid[0:N, 0:N]
        dx, dy = x1 - x0, y1 - y0; t = np.clip(((xx - x0) * dx + (yy - y0) * dy) / (n * n), 0, 1)
        d = np.hypot(xx - x0 - t * dx, yy - y0 - t * dy); m = np.clip(w * (1 - .5 * t) - d + .5, 0, 1)
        s.y = s.y * (1 - m) + .3 * m; s.a = np.maximum(s.a, m)
    def done(s, i): save(i, [byte(s.y), byte(s.id), np.full((N, N), 128, np.uint8), byte(s.a)])
def broad(i, ims, size, count, spread):
    """A leafy branch end: side twigs off a stem that comes in at the bottom."""
    c = Card(); tips = []
    for a in (-62, -34, -12, 12, 36, 64):
        r = N * R(.33, .43); b = (N / 2, N * (.98 - abs(a) * .002)); q = (b[0] + math.sin(math.radians(a)) * r * 1.02, b[1] - math.cos(math.radians(a)) * r * 1.75 - N * .02)
        q = (min(max(q[0], 60), N - 60), max(q[1], 70)); c.twig(*b, *q, 4); tips.append((b, q))
    spots = []
    for k in range(count):
        (b, q) = tips[k % 6]; t = .28 + .74 * ((k // 6 + R(0, 1)) / (count / 6)); spots.append((t, b, q))
    for t, b, q in sorted(spots, key=lambda s: s[0] + R(-.35, .35)):
        x, y = b[0] + (q[0] - b[0]) * t, b[1] + (q[1] - b[1]) * t; base = math.degrees(math.atan2(q[0] - b[0], b[1] - q[1])); L = size * R(.75, 1.12); a = base + R(-spread, spread)
        ex, ey = x + math.sin(math.radians(a)) * L, y - math.cos(math.radians(a)) * L
        if min(ex, ey, N - ex, N - ey) < 14: a = math.degrees(math.atan2(N / 2 - x, y - N / 2)) + R(-50, 50)
        c.put(random.choice(ims), x, y, L, a, R(.72, 1.18), R(.6, 1.))
    c.done(i)
broad(11, leaves('LeafSet010', [(582, 46, 922, 467), (69, 49, 478, 472), (613, 510, 923, 992), (77, 515, 451, 1006)], 0), 150, 48, 75)
broad(12, leaves('LeafSet004', [(112, 43, 349, 497), (383, 45, 636, 506), (661, 63, 929, 479), (424, 554, 642, 979), (690, 562, 924, 976)], 0), 122, 66, 80)
broad(13, leaves('LeafSet024', [(400, 4, 625, 330), (48, 7, 297, 335), (737, 7, 972, 331), (736, 348, 965, 677), (54, 353, 286, 671), (399, 361, 630, 676)], 0), 84, 96, 80)
c = Card(); sprays = leaves('LeafSet019', [(292, 66, 729, 277), (79, 320, 920, 624), (42, 657, 953, 998)], -90)  # stalks point right
for a, x, y, L in [(-40, .5, .97, 330), (40, .5, .97, 330), (-68, .48, .8, 250), (66, .52, .8, 250), (-22, .47, .75, 330), (24, .53, .72, 320), (0, .5, .95, 440), (-50, .5, .55, 230), (48, .5, .52, 230), (4, .5, .5, 240)]:
    c.put(random.choice(sprays[1:]), x * N, y * N, L, a + R(-6, 6), R(.8, 1.15), 1.)
c.done(14)
c = Card(); needles = leaves('PineNeedles001', [(524, 86, 956, 155), (606, 228, 936, 313), (598, 365, 982, 436), (582, 529, 999, 640), (563, 661, 997, 699), (578, 822, 971, 922)], -90)
needles = [Image.merge('LA', [im.split()[0].point(lambda v: 118 + v // 8), im.split()[1].rotate(180)]) for im in needles] + [Image.merge('LA', [im.split()[0], im.split()[1]]) for im in needles]
tufts = [(.5, .3), (.27, .42), (.74, .4), (.38, .62), (.64, .64), (.5, .5)]
for x, y in tufts: c.twig(N * .5, N * .98, x * N, y * N, 5)
for x, y in sorted(tufts, key=lambda t: -t[1]):
    for k in range(34): c.put(random.choice(needles), x * N, y * N, R(115, 160), k * 360 / 34 + R(-8, 8), R(.75, 1.25), R(1.3, 2.))
c.done(15)
