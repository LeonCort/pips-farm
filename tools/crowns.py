"""Tree crowns: balls of overlapping, pointed leaves, as in Leon's two reference pictures (2026-12-21).

Blender -b --factory-startup --python-exit-code 1 --python tools/crowns.py

Lays every leaf like a shingle on a few overlapping balls, drops the ones no
one can see, and measures how much sky each corner sees. Writes a compact list
that src/isle/terrain-crowns.js unfolds. Y is up and distances are in metres.
"""
import base64, json, struct
from math import sin, cos, pi, sqrt
from pathlib import Path
from random import Random
from mathutils import Vector
from mathutils.bvhtree import BVHTree

# One leaf, seen flat: across, along, height over the ball. The two shoulders
# and the notch beneath them make the ivy-like outline.
LEAF = [(0, 0, 0), (-.50, .40, -.05), (-.27, .60, .01), (0, 1, -.10), (.27, .60, .01), (.50, .40, -.05), (0, .46, .075)]
# A needle bough: longer, with a saw edge instead of shoulders.
BOUGH = [(0, 0, 0), (-.46, .62, -.03), (-.23, .74, .02), (0, 1, -.07), (.23, .74, .02), (.46, .62, -.03), (0, .5, .10)]
FACES = [(0, 6, 1), (1, 6, 2), (2, 6, 3), (3, 6, 4), (4, 6, 5), (5, 6, 0)]
RAYS = []
for i in range(40):
    u = (i + .5) / 40
    RAYS.append((sqrt(u) * cos(i * 2.39996), sqrt(u) * sin(i * 2.39996), sqrt(1 - u)))

def lay(shape, root, down, out, width, length, twist, droop):
    """One leaf at root, pointing along down, facing out."""
    down = (down + out.cross(down) * twist).normalized()
    side = down.cross(out).normalized()
    pts = []
    for u, v, h in shape:
        # Curl over the ball, so the tip stands free and the edge is ragged.
        pts.append(root + side * (u * width) + down * (v * length) + out * (h * length - droop * v * v * length))
    return pts

def ball(rnd, c, r, squash, rows, width, length):
    leaves = []
    for row in range(rows):
        # From the skirt up to the cap: the upper rows overlap the lower ones.
        t = 1 - row / (rows - 1)
        polar = .10 + t * 1.98
        ring = max(3, round(2 * pi * sin(min(polar + .1, pi / 2)) * r / (width * .67)))
        for i in range(ring):
            a = (i + .5 * (row % 2) + .34 * (rnd.random() - .5)) * 2 * pi / ring
            p = polar + .13 * (rnd.random() - .5)
            out = Vector((cos(a) * sin(p), cos(p), sin(a) * sin(p)))
            down = Vector((cos(a) * cos(p), -sin(p), sin(a) * cos(p)))
            k = .86 + .3 * rnd.random()
            pts = lay(LEAF, out * (r * .955), down, out, width * k, length * k, .5 * (rnd.random() - .5), .11)
            leaves.append([Vector((c[0] + q.x, c[1] + q.y * squash, c[2] + q.z)) for q in pts])
    return leaves

def linden(seed):
    rnd = Random(seed)
    turn = rnd.random() * 6.28
    balls = []
    for i in range(3):
        a = turn + i * 2.094 + .3 * (rnd.random() - .5)
        r = .77 + .11 * rnd.random()
        balls.append(((.60 * cos(a), 1.99 + .15 * rnd.random(), .60 * sin(a)), r, .90))
    a = rnd.random() * 6.28
    balls.append(((.13 * cos(a), 2.70 + .1 * rnd.random(), .13 * sin(a)), .78 + .07 * rnd.random(), .93))
    leaves = []
    for c, r, q in balls:
        leaves += ball(rnd, c, r, q, 8, .37, .43)
    return balls, leaves

def pine(seed):
    """Skirts of boughs, each tucked under the one above."""
    rnd = Random(seed)
    leaves, balls = [], []
    tiers = 7
    for j in range(tiers):
        t = j / (tiers - 1)
        y, r = .62 + 1.82 * t, .90 * (1 - t) ** .86 + .13
        for layer in range(2):
            n = max(5, round(2 * pi * r / .30))
            for i in range(n):
                a = (i + .5 * layer + .31 * j + .3 * (rnd.random() - .5)) * 2 * pi / n
                out = Vector((cos(a), 0, sin(a)))
                slope = (out * (.80 - .22 * t) + Vector((0, -.62 - .22 * t, 0))).normalized()
                face = (out * .62 + Vector((0, .80, 0))).normalized()
                length = r * (.86 - .1 * layer) * (.9 + .22 * rnd.random()) + .07
                root = Vector((0, y + .36 + .085 * layer, 0)) + out * (.12 * r + .05)
                width = min(.40, .19 + .27 * r) * (.9 + .2 * rnd.random())
                leaves.append(lay(BOUGH, root, slope, face, width, length, .1 * (rnd.random() - .5), -.05))
        balls.append(((0, y + .10, 0), r * .56, .82))
    # A small upright tuft closes the top.
    for i in range(5):
        a = i * 2 * pi / 5
        out = Vector((cos(a), 0, sin(a)))
        leaves.append(lay(BOUGH, Vector((0, 3.03, 0)), (out * .42 + Vector((0, -.9, 0))).normalized(), (out * .9 + Vector((0, .4, 0))).normalized(), .15, .40, 0, 0))
    return balls, leaves

def inside(p, balls, margin):
    return any(((p.x - c[0]) ** 2 + ((p.y - c[1]) / q) ** 2 + (p.z - c[2]) ** 2) < (r * margin) ** 2 for c, r, q in balls)

def measure(balls, leaves):
    leaves = [l for l in leaves if not all(inside(p, balls, .93) for p in l)]
    verts = [p for l in leaves for p in l]
    tree = BVHTree.FromPolygons(verts, [tuple(i * 7 + k for k in f) for i in range(len(leaves)) for f in FACES])
    out = []
    for l in leaves:
        # Same turn as FACES, so the rays leave from the outside of the leaf.
        n = (l[6] - l[0]).cross(l[1] - l[0]).normalized() + (l[5] - l[0]).cross(l[6] - l[0]).normalized()
        n.normalize()
        side = n.orthogonal().normalized(); up = n.cross(side)
        shade, open_ = [], 0
        for p in l:
            dark = 0
            for x, y, z in RAYS:
                d = side * x + up * y + n * z
                o = p + n * .012
                hit = tree.ray_cast(o, d, .9)
                if hit[0] is not None or inside(o + d * .2, balls, .86):
                    dark += 1 if hit[0] is None else (1 - hit[3] / .9) ** .55
                else:
                    open_ += 1
            shade.append(1 - dark / len(RAYS))
        if open_ > 5:
            out.append((l, shade))
    return out

def pack(form):
    balls, leaves = form
    kept = measure(balls, leaves)
    b64 = lambda raw: base64.b64encode(raw).decode()
    mm = lambda v: round(v * 1000)
    print('leaves', len(leaves), 'kept', len(kept), 'height', max(p.y for l, _ in kept for p in l), 'reach', max(Vector((p.x, p.z)).length for l, _ in kept for p in l))
    return [[[mm(v) for v in (*c, r, q)] for c, r, q in balls],
            b64(struct.pack('<%dh' % (len(kept) * 21), *[mm(v) for l, _ in kept for p in l for v in p])),
            b64(bytes(max(0, min(255, round(s * 255))) for _, shade in kept for s in shade))]

models = {'linden': [pack(linden(s)) for s in (3, 11, 24, 38)], 'pine': [pack(pine(s)) for s in (5, 19)]}
path = Path(__file__).resolve().parents[1] / 'src/isle/terrain-crown-models.js'
path.write_text('// Tree crowns. Generated by tools/crowns.py in Blender.\n'
    '// Each form: its balls, seven corners per leaf in millimetres, and the sky each corner sees.\n'
    'const crownModels=' + json.dumps(models, separators=(',', ':')) + ';\n')
print(path, path.stat().st_size)
