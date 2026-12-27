"""Pieces shared by the second wave of characters (ANSEM, TRUMP, WIF, CHILLGUY, WHALE)."""
from hounds import *


LONG = spline([(0.104, 0.014, 0.58, 0.138), (0.132, 0.006, 0.46, 0.142), (0.148, 0.012, 0.34, 0.136), (0.158, 0.022, 0.23, 0.130), (0.162, 0.026, 0.155, 0.134)], 18)


def leg_tubes(P, bunch):
    Q = mirror(P)
    z = Q[:, 2]
    d = tube(Q, LONG[:, :3], LONG[:, 3])
    phi = np.arctan2(Q[:, 1] - 0.02, Q[:, 0] - 0.155)
    d = d - bunch * np.sin(z * 100 + 1.3 * np.sin(phi + 0.8)) * step(0.33, 0.24, z) * step(0.10, 0.16, z)
    d = d - 0.004 * np.sin(z * 55 + 2 * np.sin(phi * 2)) * np.exp(-((z - 0.44) / 0.06) ** 2)
    d = smin(d, ell(Q, (0, 0.014, 0.58), (0.222, 0.168, 0.13)), 0.03)
    d = smax(d, 0.018 - Q[:, 0] - 2 * np.maximum(z - 0.40, 0), 0.02)  # keep the legs apart
    return smax(smax(d, z - 0.64, 0.02), 0.112 - z - 0.20 * (Q[:, 1] - 0.02), 0.014)


def baggy(P):
    return leg_tubes(P, 0.009)


def straight(P):
    return leg_tubes(P, 0.0025)


def trousers(C, mat, fn=baggy):
    geo = sculpt(fn.__name__ + "-pants", fn, (-0.33, -0.20, 0.06), (0.33, 0.22, 0.68), 7500, 0.0085, True, deps=(leg_tubes,))
    C.add("Clothing", "Pants", geo, mat, (0, 0.014, 0.58))


def cargo(C, mat):
    """Boxy thigh pockets with a flap, sewn on the outside of each leg."""
    y = np.linspace(-0.075, 0.080, 8)
    row = lambda z: np.stack([0 * y + 0.45, y, 0 * y + z], 1)
    bag = patch(baggy, row(0.300), row(0.412), (-1, 0, 0), 18, 9, 0.013)
    y = np.linspace(-0.082, 0.087, 8)
    flap = patch(baggy, row(0.386), row(0.432), (-1, 0, 0), 18, 5, 0.021)
    g = merge(bag, flap)
    C.add("Clothing", "Pants_Pocket", merge(g, flipx(g)), mat, (0, 0.014, 0.45))


def low_shoes(C, skip=(), **mats):
    """Ankle and bow vanish under long trousers; only the lower laces stay."""
    full = D.shoe_parts
    def parts():
        p = full()
        v, f = p["Laces"]
        p["Laces"] = v[:416], f[(f < 416).all(1)]
        return p
    D.shoe_parts = parts
    try:
        C.shoes(skip=("Tongue", "Collar", *skip), **mats)
    finally:
        D.shoe_parts = full


def sneakers(C, upper, panels, stripe, sole="#efecee", lace="#f3efe9", outsole=None):
    u, w = C.leather("Leather_Main", upper), C.m("Rubber_White", sole, 0.42)
    low_shoes(C, Upper=u, Midsole=w, Outsole=C.m("Rubber_Sole", outsole, 0.5) if outsole else w,
            Panels=C.leather("Leather_Panels", panels), Stripe=C.leather("Leather_Stripe", stripe), Laces=C.m("Lace", lace, 0.75))


def flat(col):
    """One colour for a painted part."""
    return lambda P: np.repeat(srgb(col)[None], len(P), 0)
