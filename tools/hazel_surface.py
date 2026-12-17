"""Generate a repeatable, tileable, four-channel relief map for Hazel.
Run python3 tools/hazel_surface.py. Values are linear data, not sRGB.
"""
import math
import random
from pathlib import Path

SIZE = 256
TAU = math.tau
rng = random.Random(3861)
field = [rng.uniform(-1, 1) for _ in range(SIZE**2)]


def noise(u, v, nx, ny):
    x, y = u * nx, v * ny
    i, j = math.floor(x), math.floor(y)
    a, b = x-i, y-j
    a, b = a*a*(3-2*a), b*b*(3-2*b)
    left, right = i % nx, (i+1) % nx
    top, bottom = SIZE*(j % ny), SIZE*((j+1) % ny)
    return ((1-b)*((1-a)*field[top+left]+a*field[top+right])+
            b*((1-a)*field[bottom+left]+a*field[bottom+right]))


def sample(u, v):
    # Long fibres bend around knots. Wrap distances at the tile boundaries.
    warp = v+.018*noise(u,v,3,6)+.006*noise(u,v,6,13)
    knot = 0
    for cx, cy in ((.17,.23),(.62,.69),(.89,.43)):
        x = ((u-cx+.5) % 1-.5)*8
        y = ((v-cy+.5) % 1-.5)*14
        r = x*x+y*y
        warp += .054*y*math.exp(-r)
        knot += math.exp(-r*1.6)*(.25*math.sin(21*r)-.52)
    dust = noise(u,v,201,193)
    vein = noise(u,warp,5,97)
    growth = .5+.5*math.sin(TAU*(warp*16+.38*noise(u,v,3,13)))
    timber = (.28*noise(u,warp,3,27)+.19*vein+.065*dust+
              .11-.34*growth**5+knot-.27*max(0,-vein)**4)
    cleft = noise(u,warp,7,57)
    shake = (.32*cleft+.19*noise(u,v,4,19)+.13*dust+
             .13*noise(u,warp,13,121)-.38*max(0,-cleft)**3)
    broad = noise(u,v,5,5)
    chips = noise(u+.045*broad,v,19,19)
    rock = (.39*broad+.28*chips+.18*noise(u,v,53,53)+.18*dust-
            .28*max(0,1-abs(broad+.2*chips)*16))
    plaster = .23*broad+.24*noise(u,v,11,14)+.13*chips+.21*dust
    # Low-frequency marks read from the gameplay camera. Keep the fine
    # pores for the inspector. Warp only by periodic fields at tile seams.
    fibre=noise(u,warp,4,26)
    timber+=.23*fibre-.39*max(0,-fibre)**3+.09*noise(u,warp,2,9)
    shake+=.27*noise(u,warp,3,14)-.35*max(0,-cleft)**2
    rock+=.21*noise(u,v,8,7)-.32*max(0,-chips)**2
    lime=noise(u+.038*chips,v+.022*broad,7,9)
    plaster+=.29*lime-.42*max(0,-lime)**3+.12*noise(u,v,4,17)
    return bytes(max(0,min(255,round(128+136*h))) for h in (timber,rock,shake,plaster))


if __name__ == '__main__':
    target = Path(__file__).resolve().parents[1]/'assets/isle/hazel-relief.bin'
    target.write_bytes(b''.join(sample(x/SIZE,y/SIZE) for y in range(SIZE) for x in range(SIZE)))
