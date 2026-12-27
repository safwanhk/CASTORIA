"""CHILLGUY: long-snouted brown dog, half-shut eyes, side smirk, grey jumper and rolled jeans."""
from street import *

TAN, INNER = srgb("#b9732c"), srgb("#96571d")
EYE_R = (0.053, 0.038, 0.043)


def shape(Q):
    d = ell(Q, (0, 0.040, 1.400), (0.222, 0.215, 0.240))
    d = smin(d, tube(Q, [(0, 0.0, 1.380), (0, -0.300, 1.318)], [0.212, 0.156]), 0.05)
    d = smin(d, ell(Q, (0, -0.040, 1.275), (0.196, 0.200, 0.120)), 0.07)
    return smin(d, cap(Q, (0, 0.030, 1.25), (0, 0.016, 0.98), 0.140, 0.145), 0.06)


def head(P):
    Q = mirror(P)
    e = ell(Q, (0.125, 0.075, 1.660), (0.068, 0.038, 0.104))
    e = smax(e, -ell(Q, (0.127, 0.042, 1.665), (0.042, 0.026, 0.062)), 0.012)
    return smin(shape(Q), e, 0.022)


def coat(P):
    Q = mirror(P)
    c = np.repeat(TAN[None], len(P), 0)
    return paint(c, INNER, 0.85 * step(0.008, -0.004, ell(Q, (0.127, 0.042, 1.665), (0.044, 0.028, 0.064))))


def snout(P):
    """The big black nose swallows the whole tip."""
    Q = mirror(P)
    d = ell(Q, (0, -0.338, 1.306), (0.152, 0.128, 0.142))
    return smax(d, Q[:, 1] + 0.285 - 0.25 * (Q[:, 2] - 1.32), 0.020)


def jumper(P):
    Q = mirror(P)
    z = Q[:, 2]
    d = long_sleeve(Q, body_shell(Q))
    a = np.arctan2(Q[:, 0], Q[:, 1] - 0.016)
    r = np.linalg.norm(Q[:, :2] - V(0, 0.016), axis=1)
    n = np.sqrt((np.maximum(np.abs(z - 1.075) - 0.024, 0)) ** 2 + (r - 0.166) ** 2) - 0.022 - 0.0030 * np.cos(a * 34)
    d = smin(d, n, 0.014)
    ribs = 0.0022 * np.cos(np.arctan2(Q[:, 0], Q[:, 1]) * 40) * step(0.622, 0.606, z)
    e = ARM[-1, :3]
    return smax(d - ribs, -cap(Q, e - ARM_D * 0.05, e + ARM_D * 0.1, 0.066), 0.012)


def turn_up(P):
    """Rolled hem of the jeans."""
    Q = P - V(0.161, 0.026, 0.150)
    r = np.linalg.norm(Q[:, :2], axis=1)
    d = np.sqrt(np.maximum(np.abs(Q[:, 2]) - 0.017, 0) ** 2 + (r - 0.132) ** 2) - 0.017
    return d - 0.0025 * np.sin(np.arctan2(Q[:, 0], Q[:, 1]) * 5)


def build(x=0.0, parent=None):
    C = Dresser("CHILLGUY", x, parent)
    C.basics()
    skin = C.m("Skin", "#b9732c", 0.50, sheen=0.25, sss=0.08, vcol=True, bump=SKIN_BUMP)
    limb = C.m("Skin_Hands", "#b9732c", 0.50, sheen=0.25, sss=0.08)
    C.add("Body", "Head", sculpt("chill-head", head, (-0.28, -0.48, 0.93), (0.28, 0.32, 1.79), 8500, 0.0090, True, deps=(shape,)), skin, (0, 0.02, 1.13), coat)
    C.add("Body", "Nose", sculpt("chill-nose", snout, (-0.20, -0.50, 1.13), (0.20, -0.22, 1.51), 2200, 0.0075, True),
          C.m("Nose", "#15100f", 0.58, coat=0.05, bump=((90, 90, 90), 0.05, 0.002)), (0, -0.34, 1.32))
    ec = (cast(head, V(*[(0.074, -0.6, 1.520)]), (0, 1, 0))[0] + V(0, 0.012, 0)).tolist()
    ink = C.m("Ink", "#17100d", 0.45)
    C.eyes(ec, EYE_R, ink, 0.0235, (-0.010, -0.006), C.m("Eye_White", "#fbf8f4", 0.15, coat=0.8), glint=0.24)
    C.lids(ec, EYE_R, C.m("Eyelids", "#a5631f", 0.5), up=0.007, slope=-0.05, k=1.13)
    brow = line_on(head, [(0.036, 1.574), (0.070, 1.584), (0.108, 1.574)], 0.0062, 14, out=0.002)
    C.pair("Body", "Brow", brow, ink, (0.07, -0.15, 1.58))
    # smirk: wraps under the snout and climbs one cheek
    t = np.linspace(-0.25, 1.0, 26)
    a = -0.2 + 1.35 * t
    P = np.stack([-np.sin(a) * 0.6, -0.10 - np.cos(a) * 0.6, 1.222 + 0.052 * np.maximum(t, 0) ** 2.2], 1)
    P = cast(head, P, V(0, -0.10, 0) + P * V(0, 0, 1) - P)
    tick = P[-1] + V(*[(0.0, -0.008, 0.010), (-0.004, 0.000, 0.0), (-0.002, 0.008, -0.014)])
    C.add("Body", "Mouth", merge(sweep(P, 0.0048, 8, taper=np.sin(np.linspace(0.3, math.pi - 0.3, 26)) ** 0.5), sweep(tick, 0.0040, 8)), ink, (-0.08, -0.25, 1.23))
    C.hands(limb)
    sage = C.m("Fabric_Jumper", "#98a392", 0.85, sheen=0.4, bump=CLOTH)
    C.add("Clothing", "Jumper", sculpt("chill-jumper", jumper, (-0.57, -0.29, 0.52), (0.57, 0.33, 1.15), 13000, 0.0082, True,
                                       deps=(trunk, arm_axis, body_shell, long_sleeve)), sage, (0, 0.012, 0.56))
    denim = C.m("Denim", "#4d7199", 0.82, sheen=0.25, bump=((300, 300, 700), 0.45, 0.002))
    trousers(C, denim, straight)
    cuff = sculpt("chill-cuff", turn_up, (0.0, -0.15, 0.09), (0.34, 0.20, 0.22), 1300, 0.0065)
    C.pair("Clothing", "Pants_Cuff", cuff, C.m("Denim_Cuff", "#6b8db2", 0.82, sheen=0.25, bump=((300, 300, 700), 0.45, 0.002)), (0.156, 0.022, 0.28))
    sneakers(C, "#efebe8", "#e4dfdb", "#17151a")
    return C
