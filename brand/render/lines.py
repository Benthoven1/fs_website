# lines.py - the cosmos as a line drawing, for the foot of the press kit:
# the landing's rings, sphere and planets (js/main.js ORBITS) seen from its
# own camera, drawn as wire, with what lies behind a sphere left out.
#   python3 brand/render/lines.py > brand/cosmos-lines.svg
import math
P = math.pi
TUBE = 0.045
ORBITS = [  # radius, tilt (x, y), where the planet stands
    (3.0, (0, 0), 1.22), (3.8, (P / 2, 0), 2.1),
    (4.5, (P / 3.2, P / 5 + P / 2), 2.2), (5.0, (P / 3.2, P / 5), 0.95)]
CAM = (0, 2.6, 14.5)
d = math.hypot(CAM[1], CAM[2])
FWD = (0, -CAM[1] / d, -CAM[2] / d)
UP = (0, CAM[2] / d, -CAM[1] / d)
W, H, F = 1000, 860, 1290

def dot(a, b): return sum(x * y for x, y in zip(a, b))
def sub(a, b): return tuple(x - y for x, y in zip(a, b))
def project(p):
    v = sub(p, CAM); z = dot(v, FWD)
    return W / 2 + F * v[0] / z, H / 2 - F * dot(v, UP) / z, z
def tilt(p, t):  # three.js Euler XYZ: Rx * Ry
    x, y, z = p
    x, z = x * math.cos(t[1]) + z * math.sin(t[1]), -x * math.sin(t[1]) + z * math.cos(t[1])
    return x, y * math.cos(t[0]) - z * math.sin(t[0]), y * math.sin(t[0]) + z * math.cos(t[0])

balls = [((0, 0, 0), 1.25)] + [(tilt((R * math.cos(a), R * math.sin(a), 0), t), 0.42) for R, t, a in ORBITS]

def seen(p, own=None):
    v = sub(p, CAM); L = math.sqrt(dot(v, v)); u = tuple(x / L for x in v)
    for i, (c, r) in enumerate(balls):
        w = sub(c, CAM); s = dot(w, u); q = dot(w, w) - s * s
        if q < r * r * 0.9995:
            hit = s - math.sqrt(r * r - q)
            if L > hit + (0.02 if i == own else 0): return False
    return True

def path(at, n):  # at(0..1) -> x, y, visible; meets each edge exactly
    out, pen, was = [], False, None
    for i in range(n + 1):
        x, y, v = at(i / n)
        if was is not None and v != was:
            a, b = (i - 1) / n, i / n
            for _ in range(12):
                m = (a + b) / 2
                if at(m)[2] == was: a = m
                else: b = m
            X, Y, _v = at(b if v else a)
            out.append(("M" if v else "L") + f"{X:.1f} {Y:.1f}"); pen = v
        if v: out.append(("L" if pen else "M") + f"{x:.1f} {y:.1f}")
        pen = was = v
    return "".join(out)

def ring(R, t, side):
    def at(f):
        a = 2 * P * f
        p = tilt((R * math.cos(a), R * math.sin(a), 0), t)
        q = tilt((R * math.cos(a + .01), R * math.sin(a + .01), 0), t)
        x, y, z = project(p); x2, y2, _ = project(q)
        l = math.hypot(x2 - x, y2 - y) or 1; k = side * TUBE * F / z
        return x - (y2 - y) / l * k, y + (x2 - x) / l * k, seen(p)
    return path(at, 240)

def wire(i, lat, lon, turn):
    (cx, cy, cz), r = balls[i]; out = []
    def at(th, ph):
        x, y, z = r * math.sin(th) * math.cos(ph), r * math.cos(th), r * math.sin(th) * math.sin(ph)
        y, z = y * math.cos(turn) - z * math.sin(turn), y * math.sin(turn) + z * math.cos(turn)
        p = (cx + x, cy + y, cz + z); X, Y, _ = project(p)
        return X, Y, seen(p, i)
    m = 72 if i == 0 else 40
    for a in range(1, lat): out.append(path(lambda f: at(P * a / lat, 2 * P * f), m))
    for a in range(lon): out.append(path(lambda f: at(P * f, 2 * P * a / lon), m // 2))
    # Its outline: the circle where the lines of sight graze it
    w = sub(CAM, (cx, cy, cz)); L = math.sqrt(dot(w, w)); u = tuple(v / L for v in w)
    e = (u[2], 0, -u[0]); l = math.hypot(e[0], e[2]); e = tuple(v / l for v in e)
    g = (u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0])
    o, q = r * r / L, r * math.sqrt(1 - r * r / L / L)
    def rim(f):
        c, s = q * math.cos(2 * P * f), q * math.sin(2 * P * f)
        X, Y, _ = project(tuple((cx, cy, cz)[k] + o * u[k] + c * e[k] + s * g[k] for k in range(3)))
        return X, Y, True
    return "".join(out), path(rim, m) + "Z"

fine, edge, rings = [], [], []
for i in range(5):
    w, c = wire(i, 18 if i == 0 else 9, 36 if i == 0 else 18, 0.5 if i == 0 else 0.3 + i * .4)
    fine.append(w); edge.append(c)
for R, t, _ in ORBITS: rings += [ring(R, t, 1), ring(R, t, -1)]
print(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" fill="none" stroke="#1b1613">'
      f'<path stroke-width=".5" stroke-opacity=".26" d="{"".join(fine)}"/>'
      f'<path stroke-width=".7" stroke-opacity=".5" d="{"".join(rings)}"/>'
      f'<path stroke-width=".7" stroke-opacity=".5" d="{"".join(edge)}"/></svg>')
