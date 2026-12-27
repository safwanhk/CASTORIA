"""WHALE: the white whale. Water spout, long mouth line, grey hoodie with a whale print, fluke tail."""
from street import *

WHITE, SHADE = srgb("#e9e9f5"), srgb("#c9cade")
CEN = V(0, -0.020, 1.360)


def mouth_z(a):
    """Height of the mouth line by angle away from straight ahead."""
    a = np.abs(a)
    return 1.408 - 0.100 * step(0.15, 0.90, a) + 0.034 * step(0.90, 1.22, a)


def body(P):
    Q = mirror(P)
    d = ell(Q, CEN, (0.268, 0.292, 0.262))
    d = smin(d, ell(Q, (0, -0.120, 1.395), (0.205, 0.235, 0.165)), 0.08)  # upper jaw
    return smin(d, cap(Q, (0, 0.0, 1.25), (0, 0.012, 0.98), 0.185, 0.165), 0.09)


def head(P):
    Q = mirror(P)
    a = np.arctan2(Q[:, 0], -(Q[:, 1] - CEN[1]))
    z = Q[:, 2] - mouth_z(a)
    near = step(1.32, 1.18, a)
    d = body(P) + 0.007 * np.exp(-(z / 0.007) ** 2) * near
    k = np.abs((Q[:, 0] + 0.026) % 0.052 - 0.026)  # throat grooves
    return d + 0.0045 * np.exp(-(k / 0.0045) ** 2) * step(-0.030, -0.060, z) * near * step(1.12, 1.17, Q[:, 2])


def tint(P):
    Q = mirror(P)
    a = np.arctan2(Q[:, 0], -(Q[:, 1] - CEN[1]))
    k = np.abs((Q[:, 0] + 0.026) % 0.052 - 0.026)
    c = np.repeat(WHITE[None], len(P), 0)
    low = step(-0.02, -0.07, Q[:, 2] - mouth_z(a)) * step(1.32, 1.18, a)
    c = paint(c, SHADE, 0.35 * low)
    return paint(c, srgb("#a9abc6"), 0.45 * low * step(0.009, 0.002, k))


def drop(P, pts):
    p = spline(pts, 16)
    return tube(P, p[:, :3], p[:, 3])


def spout(P):
    Y = 0.045
    d = drop(P, [(0.000, Y, 1.585, 0.030), (-0.002, Y, 1.650, 0.021), (-0.012, Y, 1.720, 0.026), (-0.034, Y - 0.01, 1.775, 0.046)])
    d = smin(d, drop(P, [(0.000, Y, 1.590, 0.024), (-0.030, Y, 1.665, 0.018), (-0.085, Y, 1.720, 0.024), (-0.150, Y - 0.01, 1.722, 0.042)]), 0.012)
    d = smin(d, drop(P, [(0.000, Y, 1.590, 0.022), (-0.040, Y, 1.635, 0.013), (-0.080, Y, 1.655, 0.016), (-0.122, Y - 0.01, 1.640, 0.026)]), 0.010)
    return smin(d, drop(P, [(0.000, Y, 1.590, 0.022), (0.026, Y, 1.660, 0.015), (0.050, Y, 1.710, 0.019), (0.090, Y - 0.01, 1.728, 0.032)]), 0.010)


TAIL = spline([(0, 0.13, 0.600, 0.085), (0, 0.235, 0.565, 0.078), (0, 0.335, 0.605, 0.058), (0, 0.375, 0.700, 0.040), (0, 0.380, 0.770, 0.034)], 20)


def tail(P):
    Q = mirror(P)
    d = tube(Q, TAIL[:, :3], TAIL[:, 3])
    q = Q - V(0, 0.385, 0.785)
    c, s = math.cos(0.62), math.sin(0.62)
    f = np.stack([q[:, 0] * c + q[:, 2] * s, q[:, 1], -q[:, 0] * s + q[:, 2] * c], 1)
    fl = ell(f, (0.085, 0, 0.004), (0.108, 0.026, 0.050))
    return smin(d, fl, 0.030)


def icon(q):
    """Little whale, about 2 units wide."""
    d = smin(oval2(q, (-0.22, -0.10), (0.62, 0.42)), seg2(q, (0.20, -0.18), (0.62, 0.12), 0.13), 0.25)
    d = smin(d, seg2(q, (0.62, 0.12), (0.68, 0.42), 0.075), 0.10)
    d = smin(d, np.minimum(oval2(q, (0.50, 0.58), (0.20, 0.105)), oval2(q, (0.88, 0.58), (0.20, 0.105))), 0.06)
    return smax(d, -oval2(q, (-0.52, -0.02), (0.055, 0.055)), 0.01)


def build(x=0.0, parent=None):
    C = Dresser("WHALE", x, parent)
    C.basics()
    m = dict(rough=0.32, coat=0.35, sss=0.08)
    skin = C.m("Skin", "#e9e9f5", vcol=True, **m)
    limb = C.m("Skin_Limbs", "#e6e6f3", **m)
    C.add("Body", "Head", sculpt("whale-head", head, (-0.33, -0.42, 0.93), (0.33, 0.33, 1.67), 11000, 0.0080, True, deps=(body, mouth_z)), skin, (0, 0.012, 1.13), tint)
    a = np.linspace(-1.20, 1.20, 60)
    d = np.stack([np.sin(a), -np.cos(a), 0 * a], 1)
    P = CEN * V(1, 1, 0) + d * 0.6
    P[:, 2] = mouth_z(a)
    P = cast(head, P, -d)
    C.add("Body", "Mouth", sweep(P, 0.0050, 8, taper=np.sin(np.linspace(0.22, math.pi - 0.22, 60)) ** 0.5), C.m("Mouth", "#16141c", 0.4), (0, -0.3, 1.36))
    e = V(math.sin(0.76), -math.cos(0.76), 0)
    q = CEN * V(1, 1, 0) + e * 0.6 + V(0, 0, 1.418)
    ec = (cast(head, q[None], -e)[0] - e * 0.019).tolist()
    C.eyes(ec, (0.040, 0.040, 0.047), rad=0.026, glint=0.30)
    water = C.m("Water", "#118cf0", 0.06, coat=1.0, sss=0.05)
    C.add("Accessories", "Spout", merge(sculpt("whale-spout", spout, (-0.22, -0.03, 1.54), (0.15, 0.12, 1.84), 2400, 0.0055), ball((0.076, 0.04, 1.662), 0.015, 18, 10)),
          water, (0, 0.045, 1.60))
    C.add("Body", "Tail", sculpt("whale-tail", tail, (-0.24, 0.02, 0.46), (0.24, 0.46, 0.94), 2600, 0.0080, True), limb, (0, 0.17, 0.60))
    C.hands(limb)
    C.hoodie(C.m("Fabric_Hoodie", "#cfcdd6", 0.78, sheen=0.35, bump=CLOTH), C.m("Cord", "#e6e4ea", 0.6))
    s = 0.062
    C.add("Clothing", "Print_Whale", decal("whale-print", lambda q: icon((q - V(-0.008, 0.817)) / s) * s, hoodie, (-0.09, -0.31, 0.765), (0.09, -0.09, 0.885), 900, 0.004,
                                           h=0.0022, back=chest_back, deps=(hoodie, icon, trunk, oval2, seg2)), C.m("Print_Navy", "#232c4d", 0.5), (0, -0.2, 0.84), subsurf=0)
    dark = C.m("Fabric_Pants", "#29272b", 0.8, sheen=0.25, bump=CLOTH)
    trousers(C, dark)
    cargo(C, dark)
    sneakers(C, "#2348c4", "#efedf3", "#2348c4", outsole="#2348c4")
    return C
