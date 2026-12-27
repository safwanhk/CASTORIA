"""ANSEM: the black bull. Bronze horns, blue shades, black hoodie, gold chain with a bull coin."""
from street import *

COAT, SOFT, INNER = srgb("#1d1918"), srgb("#322a29"), srgb("#4a3432")
HORN = spline([(0.130, 0.045, 1.545, 0.066), (0.225, 0.035, 1.560, 0.064), (0.318, 0.015, 1.590, 0.054), (0.362, -0.005, 1.665, 0.040),
               (0.350, -0.015, 1.745, 0.024), (0.318, -0.015, 1.806, 0.007)], 22)


def horn(P):
    return tube(P, HORN[:, :3], HORN[:, 3])


def ear_space(Q):
    d = Q - V(0.215, 0.050, 1.445)
    c, s = math.cos(0.30), math.sin(0.30)  # tips droop a little
    return np.stack([d[:, 0] * c - d[:, 2] * s, d[:, 1], d[:, 0] * s + d[:, 2] * c], 1)


def ear_cup(Q):
    return ell(ear_space(Q), (0.095, -0.030, 0), (0.078, 0.034, 0.036))


def head(P):
    Q = mirror(P)
    d = ell(Q, (0, 0.020, 1.430), (0.246, 0.236, 0.215))
    d = smin(d, ell(Q, (0.100, -0.040, 1.285), (0.165, 0.180, 0.135)), 0.09)
    d = smin(d, tube(Q, [(0, -0.12, 1.385), (0, -0.265, 1.275)], [0.135, 0.118]), 0.06)
    d = smin(d, ell(Q, (0.044, -0.335, 1.262), (0.092, 0.075, 0.074)), 0.035)
    d = smin(d, ell(Q, (0, -0.290, 1.178), (0.088, 0.085, 0.042)), 0.025)
    d = smin(d, ell(Q, (0, -0.060, 1.625), (0.110, 0.130, 0.050)), 0.05)  # tuft
    d = smin(d, ell(Q, (0.105, -0.185, 1.505), (0.075, 0.05, 0.032)), 0.04)
    e = smax(ell(ear_space(Q), (0.085, 0, 0), (0.115, 0.036, 0.058)), -ear_cup(Q), 0.012)
    d = smin(d, e, 0.025)
    d = smax(d, -ell(Q, (0.050, -0.415, 1.283), (0.024, 0.026, 0.016)), 0.012)  # nostrils
    return smin(d, cap(Q, (0, 0.012, 1.2), (0, 0.012, 0.98), 0.155, 0.168), 0.07)


def coat(P):
    Q = mirror(P)
    n = wobble(P, 55) * 0.006
    c = np.repeat(COAT[None], len(P), 0)
    c = paint(c, SOFT, step(0.03, -0.03, ell(Q, (0, -0.33, 1.25), (0.15, 0.11, 0.105)) + n))
    c = paint(c, srgb("#0a0808"), step(0.008, -0.004, ell(Q, (0.050, -0.415, 1.283), (0.024, 0.026, 0.016))))
    return paint(c, INNER, 0.9 * step(0.010, -0.004, ear_cup(Q)))


def bull(q):
    """Front-on bull head, 2 units tall."""
    p = np.stack([np.abs(q[:, 0]), q[:, 1]], 1)
    d = smin(oval2(p, (0, 0.10), (0.42, 0.40)), oval2(p, (0, -0.48), (0.25, 0.30)), 0.25)
    d = smin(d, seg2(p, (0.38, 0.22), (0.68, 0.10), 0.09), 0.05)
    h = np.minimum(seg2(p, (0.30, 0.42), (0.72, 0.52), 0.11), seg2(p, (0.72, 0.52), (0.80, 0.92), 0.075))
    d = smin(d, h, 0.04)
    d = smax(d, -oval2(p, (0.19, 0.10), (0.085, 0.055)), 0.02)
    return smax(d, -oval2(p, (0.10, -0.55), (0.045, 0.06)), 0.02)


def build(x=0.0, parent=None):
    C = Dresser("ANSEM", x, parent)
    C.basics()
    fur = C.m("Fur", "#1d1918", 0.55, sheen=0.25, vcol=True, vary=0.10, bump=((150, 150, 38), 0.35, 0.004))
    C.add("Body", "Head", sculpt("ansem-head", head, (-0.42, -0.46, 0.93), (0.42, 0.33, 1.72), 9000, 0.0095, True,
                                 deps=(ear_space, ear_cup)), fur, (0, 0.012, 1.13), coat)
    m = [(0, 1.212), (0.040, 1.207), (0.085, 1.196), (0.118, 1.180)]
    smile(C, head, m, 1.262, C.m("Mouth_Line", "#070505", 0.5), 0.0048)
    C.pair("Body", "Horn", sculpt("ansem-horn", horn, (0.05, -0.06, 1.46), (0.42, 0.13, 1.83), 1700, 0.0075),
           C.m("Horn", "#b98a52", 0.30, metal=0.55, coat=0.4, bump=((30, 30, 120), 0.12, 0.003)), (0.16, 0.04, 1.55))
    C.hands(C.m("Fur_Hands", "#2e2523", 0.55, sheen=0.25, bump=((120, 120, 60), 0.12, 0.003)))
    black = C.m("Fabric_Hoodie", "#1b191c", 0.8, sheen=0.3, bump=CLOTH)
    C.hoodie(black, C.m("Cord", "#0e0d0f", 0.6))
    cloth = C.m("Fabric_Pants", "#1f1c1e", 0.8, sheen=0.25, bump=CLOTH)
    trousers(C, cloth)
    cargo(C, cloth)
    sneakers(C, "#17161a", "#eeeaea", "#d9961c")
    C.sunglasses(head, move=(0, 0.012, 0.018))
    lens = bpy.data.materials["ANSEM_Glasses_Lens"].node_tree.nodes
    next(n for n in lens if n.type == "BSDF_PRINCIPLED").inputs["Base Color"].default_value = (*map(float, srgb("#1c2f9c")), 1)

    gold = C.m("Metal_Gold", "#f2ae2b", 0.24, metal=1.0)
    C.add("Accessories", "Chain", D.chain(lambda P: np.minimum(hoodie(P), head(P))), gold, (0, 0, 1.13))
    R = 0.104
    y, top = (float(cast(hoodie, V(*[(0, -0.5, z)]), (0, 1, 0))[0, 1]) for z in (0.80, 0.93))
    tilt = math.atan2(top - y, 0.13)
    pos = V(0, min(y, (y + top) / 2) - 0.020, 0.862)
    a = np.arange(20) / 20 * TAU
    bail = sweep(np.stack([0 * a, np.cos(a) * 0.014, R + 0.012 + np.sin(a) * 0.019], 1), 0.0075, 8, 1.7, close=True, up=(1, 0, 0))
    C.add("Accessories", "Medallion", merge(lathe([(R * r, q) for r, q in COIN], pos, tilt=tilt), (spin(bail[0], tilt) + pos, bail[1])), gold, pos)
    C.add("Accessories", "Medallion_Face", lathe([(R * r, q) for r, q in ((0.87, -0.003), (0.87, -0.0075), (0.86, -0.0085), (0.5, -0.0085))], pos, tilt=tilt),
          C.m("Enamel", "#0f0d0f", 0.25, coat=0.6), pos)
    c, s = math.cos(tilt), math.sin(tilt)
    def plane(P):
        q = P - pos
        return -0.0085 - (q[:, 1] * c - q[:, 2] * s)
    icon = decal("ansem-bull", lambda q: bull((q - V(0, pos[2] - 0.004)) / 0.070) * 0.070, plane, tuple((pos - V(0.10, 0.05, 0.10)).tolist()),
                 tuple((pos + V(0.10, 0.05, 0.10)).tolist()), 900, 0.0045, h=0.0022, deps=(bull,), key=repr((tilt, pos.tolist())), sym=True)
    C.add("Accessories", "Medallion_Letter", icon, gold, pos, subsurf=0)
    return C
