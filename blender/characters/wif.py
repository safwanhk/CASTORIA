"""WIF: calm Shiba in a chunky pink knitted hat and a cream hoodie."""
from street import *

ORANGE, CREAM = srgb("#e0913a"), srgb("#fbeeda")


def head(P):
    Q = mirror(P)
    d = ell(Q, (0, 0.012, 1.40), (0.290, 0.262, 0.240))
    d = smin(d, ell(Q, (0.145, -0.065, 1.262), (0.182, 0.184, 0.148)), 0.09)
    d = smin(d, ell(Q, (0, -0.250, 1.300), (0.112, 0.125, 0.078)), 0.06)
    d = smin(d, ell(Q, (0.040, -0.320, 1.290), (0.054, 0.060, 0.043)), 0.03)
    d = smin(d, ell(Q, (0, -0.285, 1.235), (0.064, 0.074, 0.04)), 0.03)
    d = smin(d, cap(Q, (0, -0.235, 1.425), (0, -0.340, 1.348), 0.048, 0.035), 0.06)
    d = smax(d, -ell(Q, (0.110, -0.292, 1.408), (0.044, 0.05, 0.040)), 0.032)
    return smin(d, cap(Q, (0, 0.012, 1.2), (0, 0.012, 0.98), 0.15, 0.165), 0.07)


def fur(P):
    Q = mirror(P)
    n = wobble(P, 55) * 0.007 + wobble(P, 140) * 0.004
    c = np.repeat(ORANGE[None], len(P), 0)
    m = ell(Q, (0.150, -0.175, 1.235), (0.165, 0.18, 0.135))
    m = smin(m, ell(Q, (0.06, -0.33, 1.28), (0.095, 0.12, 0.080)), 0.03)
    m = smin(m, cap(Q, (0, -0.2, 1.2), (0, -0.2, 0.95), 0.15), 0.04)
    c = paint(c, CREAM, step(0.026, -0.026, m + n))
    c = paint(c, CREAM, 0.9 * step(0.012, -0.012, ell(Q, (0.095, -0.215, 1.478), (0.042, 0.07, 0.020)) + n * 0.7))
    return paint(c, srgb("#3a1d10"), 0.65 * step(0.010, -0.006, ell(Q, (0.110, -0.262, 1.408), (0.047, 0.05, 0.042))))


def knit(P):
    """Chunky ribs: (rib profile, stitch profile) in 0..1."""
    a = np.arctan2(P[:, 0], P[:, 1] - 0.030)
    return np.abs(np.cos(a * 15)), 0.5 + 0.5 * np.cos(P[:, 2] * 260 + 1.6 * np.cos(a * 30))


def rim(P):
    return 1.462 - 0.18 * (P[:, 1] - 0.03)  # sits high on the brow, low at the back


def beanie(P):
    r, s = knit(P)
    z = P[:, 2] - rim(P)
    dome = ell(P, (0, 0.030, 1.490), (0.300, 0.288, 0.292)) - (0.013 * r + 0.003 * s) * step(1.775, 1.70, P[:, 2])
    dome = smax(dome, 0.03 - z, 0.01)
    k = ell(P * V(1, 1, 0.30), (0, 0.030, 0.447), (0.325, 0.312, 0.30)) - 0.013 * r - 0.003 * s
    band = smax(k, np.abs(z - 0.048) - 0.050, 0.022)
    d = smin(dome, band, 0.006)
    return smax(d, -smax(ell(P, (0, 0.030, 1.440), (0.268, 0.255, 0.24)), z - 0.09, 0.01), 0.008)


def build(x=0.0, parent=None):
    C = Dresser("WIF", x, parent)
    C.basics()
    m_fur, paw, m_nose = dog_mats(C, "#e0913a", "#e39a48")
    C.add("Body", "Head", sculpt("wif-head", head, (-0.36, -0.44, 0.93), (0.36, 0.33, 1.68), 9000, 0.0095, True), m_fur, (0, 0.012, 1.13), fur)
    ec = (cast(head, V(*[(0.110, -0.6, 1.408)]), (0, 1, 0))[0] + V(0, 0.020, 0)).tolist()
    C.eyes(ec, (0.040, 0.035, 0.040), C.m("Iris", "#4a2412", 0.07, coat=1.0), 0.030, (-0.002, 0), pupil=0.62, glint=0.24)
    C.add("Body", "Nose", nose_geo((0, -0.386, 1.350)), m_nose, (0, -0.375, 1.345))
    smile(C, head, [(0, 1.268), (0.024, 1.252), (0.060, 1.250), (0.098, 1.264), (0.122, 1.286)], 1.318, C.line)
    pink = C.m("Fabric_Knit", "#ee7f9d", 0.85, sheen=0.45, bump=((260, 260, 260), 0.35, 0.002))
    C.add("Accessories", "Beanie", sculpt("wif-beanie", beanie, (-0.37, -0.33, 1.38), (0.37, 0.40, 1.83), 15000, 0.0075, True, deps=(knit, rim)), pink, (0, 0.03, 1.50))
    C.hands(paw)
    cream = C.m("Fabric_Hoodie", "#dcc4a6", 0.78, sheen=0.35, bump=CLOTH)
    C.hoodie(cream, C.m("Cord", "#e9d6bd", 0.6))
    C.add("Clothing", "Print_WIF", lettering("wif-print", "WIF", (0.0, 0.822), 0.066, hoodie, (-0.31, -0.09), weight=0.135, gap=0.10,
                                            back=chest_back, deps=(hoodie, trunk)), C.m("Print_Black", "#17120f", 0.55), (0, -0.2, 0.85), subsurf=0)
    dark = C.m("Fabric_Pants", "#2b2629", 0.8, sheen=0.25, bump=CLOTH)
    trousers(C, dark)
    cargo(C, dark)
    sneakers(C, "#ea7f98", "#f4eae8", "#f7eeee")
    return C
