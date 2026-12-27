"""TRUMP: cartoon coin character. Golden swept hair, navy suit, long red tie, thumbs up."""
from street import *

SKIN, WARM = srgb("#eaa57c"), srgb("#d9805c")
EYE_R = (0.036, 0.028, 0.027)


def head(P):
    Q = mirror(P)
    d = ell(Q, (0, 0.022, 1.425), (0.232, 0.232, 0.228))
    d = smin(d, ell(Q, (0.075, -0.055, 1.285), (0.165, 0.168, 0.125)), 0.09)
    d = smin(d, ell(Q, (0, -0.145, 1.215), (0.082, 0.075, 0.046)), 0.06)
    d = smin(d, ell(Q, (0.088, -0.190, 1.462), (0.066, 0.036, 0.022)), 0.04)
    d = smax(d, -ell(Q, (0.088, -0.265, 1.415), (0.048, 0.040, 0.032)), 0.03)
    d = smin(d, tube(Q, [(0, -0.205, 1.430), (0, -0.248, 1.360)], [0.020, 0.032]), 0.03)
    d = smin(d, ell(Q, (0.026, -0.235, 1.350), (0.022, 0.026, 0.019)), 0.012)
    d = smin(d, ell(Q, (0, -0.205, 1.268), (0.060, 0.030, 0.026)), 0.03)
    e = ell(Q, (0.246, 0.035, 1.375), (0.034, 0.050, 0.066))
    e = smax(e, -ell(Q, (0.272, 0.012, 1.377), (0.020, 0.026, 0.040)), 0.012)
    d = smin(d, e, 0.018)
    return smin(d, cap(Q, (0, 0.030, 1.24), (0, 0.020, 1.00), 0.112, 0.120), 0.05)


def skin(P):
    Q = mirror(P)
    c = np.repeat(SKIN[None], len(P), 0)
    c = paint(c, WARM, 0.40 * step(0.03, -0.03, ell(Q, (0.130, -0.165, 1.320), (0.06, 0.07, 0.045))))
    c = paint(c, WARM, 0.35 * step(0.02, -0.02, ell(Q, (0, -0.25, 1.355), (0.04, 0.04, 0.028))))
    return paint(c, WARM, 0.6 * step(0.008, -0.006, ell(Q, (0.272, 0.012, 1.377), (0.022, 0.028, 0.042))))


QUIFF = spline([(-0.215, -0.090, 1.545, 0.050), (-0.145, -0.190, 1.605, 0.066), (-0.020, -0.235, 1.632, 0.074), (0.110, -0.222, 1.625, 0.066),
                (0.215, -0.160, 1.612, 0.046), (0.290, -0.115, 1.632, 0.010)], 26)


def hair(P):
    x, y, z = P.T
    Q = mirror(P)
    d = ell(P, (0, 0.040, 1.455), (0.268, 0.262, 0.232))
    a = np.arctan2(Q[:, 0], Q[:, 1])
    d = smax(d, 1.262 + 0.115 * step(1.35, 1.85, a) - z, 0.014)  # nape, higher over the ears
    face = np.maximum(-(y + 0.075 + 0.35 * np.maximum(1.50 - z, 0)), 1.560 - z)
    d = np.where(True, smax(d, np.minimum(-(y + 0.075), 1.560 - z), 0.02), d)
    d = smax(d, -ell(Q, (0.262, 0.020, 1.365), (0.060, 0.064, 0.070)), 0.012)
    q = tube(P, QUIFF[:, :3], QUIFF[:, 3])
    top = tube(P, [(-0.17, -0.02, 1.630), (0.0, -0.05, 1.665), (0.16, -0.01, 1.640)], [0.052, 0.064, 0.050])
    d = smin(smin(d, top, 0.05), q, 0.03)
    for sx in (-1, 1):  # sideburns
        d = smin(d, tube(P, [(sx * 0.232, -0.055, 1.50), (sx * 0.230, -0.070, 1.415), (sx * 0.220, -0.075, 1.365)], [0.030, 0.022, 0.008]), 0.02)
    front = step(-0.05, -0.16, y)
    comb = front * np.sin((z - 0.10 * x) * 150 + 9 * x) + (1 - front) * np.sin(z * 95 + 40 * y + 3 * np.sin(9 * x))
    return d - 0.0035 * comb


def jacket(P):
    Q = mirror(P)
    z = Q[:, 2]
    d = trunk(Q) - 0.032 - 0.016 * step(0.66, 0.50, z)
    d = d - 0.002 * np.sin(z * 40 + 2 * np.sin(Q[:, 0] * 12)) * step(0.55, 0.62, z) * step(0.86, 0.74, z)
    d = smax(d, 0.505 - z, 0.010)
    s, phi = arm_axis(Q)
    arm = tube(Q, ARM[:, :3], ARM[:, 3] - 0.010)
    arm = arm - 0.003 * np.exp(-((s - 0.205) / 0.07) ** 2) * np.sin(s * 72 + 1.5 * np.sin(phi + 0.6))
    e = ARM[-1, :3]
    d = smin(d, smax(arm, (Q - e) @ ARM_D - 0.008, 0.006), 0.045)
    d = smin(d, ell(Q, (0.135, 0.02, 1.030), (0.115, 0.095, 0.045)), 0.03)  # shoulders
    d = smax(d, z - 1.075, 0.012)
    d = smax(d, -smax(trunk(Q) - 0.008, 0.30 - z, 0.01), 0.008)
    d = smax(d, -np.maximum(Q[:, 0] - opening(z), Q[:, 1] + 0.03), 0.008)
    d = smax(d, -cap(Q, (0, 0.0, 1.0), (0, 0.0, 1.2), 0.128), 0.010)
    return smax(d, -cap(Q, e - ARM_D * 0.05, e + ARM_D * 0.1, 0.066), 0.008)


def opening(z):
    return 0.040 + 0.066 * step(0.70, 0.98, z)


def shirt(P):
    z = P[:, 2]
    d = smax(trunk(P) - 0.012, z - 1.03, 0.014)
    a = np.arctan2(np.abs(P[:, 0]), -(P[:, 1] - 0.02))
    r = np.linalg.norm(P[:, :2] - V(0, 0.022), axis=1)
    ring = np.maximum(np.abs(r - 0.134) - 0.009, np.abs(z - 1.055) - 0.048 + 0.028 * step(0.5, 0.0, a))
    return smax(smin(d, ring, 0.02), 0.55 - z, 0.01)


def tie_bed(P):
    z = P[:, 2]
    return trunk(P) - 0.018 - 0.016 * step(0.78, 0.66, z)


def tie(q):
    x, z = np.abs(q[:, 0]), q[:, 1]
    half = 0.017 + 0.034 * np.clip((0.965 - z) / 0.36, 0, 1)
    blade = np.maximum(x - half, np.maximum(z - 0.972, 0.540 + 0.95 * x - z))
    knot = np.maximum(x - 0.024 - 0.30 * (z - 0.965), np.abs(z - 0.990) - 0.028)
    return np.minimum(blade, smax(knot, 0 * x - 1, 0.004)) * 0.9


def thumb_up(P):
    """Closed hand with the thumb out along the forward side."""
    d = P - HAND_O
    q = np.stack([d @ ARM_D, d @ HAND_F, d @ HAND_S], 1)
    r = cap(q, (-0.05, 0, 0), (0.04, 0, 0), 0.052, 0.056)
    r = smin(r, ell(q, (0.075, 0, 0.005), (0.062, 0.074, 0.052)), 0.03)
    for y in (0.050, 0.017, -0.017, -0.048):
        c = tube(q, [(0.110, y, 0.0), (0.140, y, 0.028), (0.122, y, 0.062), (0.080, y, 0.062)], [0.024, 0.025, 0.024, 0.022])
        r = smin(r, c, 0.007)
    th = tube(q, [(0.045, 0.045, 0.016), (0.062, 0.095, 0.018), (0.052, 0.150, 0.014), (0.040, 0.178, 0.010)], [0.036, 0.033, 0.030, 0.027])
    return smin(r, th, 0.014)


def build(x=0.0, parent=None):
    C = Dresser("TRUMP", x, parent)
    C.basics()
    m_skin = C.m("Skin", "#eaa57c", 0.48, sheen=0.1, sss=0.14, vcol=True, bump=SKIN_BUMP)
    limb = C.m("Skin_Hands", "#e8a27a", 0.48, sheen=0.1, sss=0.14)
    blond = C.m("Hair", "#dfae4c", 0.42, coat=0.25, sheen=0.2, bump=((60, 60, 260), 0.35, 0.003))
    C.add("Body", "Head", sculpt("trump-head", head, (-0.32, -0.32, 0.86), (0.32, 0.30, 1.69), 8000, 0.0085, True), m_skin, (0, 0.02, 1.13), skin)
    C.add("Body", "Hair", sculpt("trump-hair", hair, (-0.32, -0.34, 1.22), (0.34, 0.34, 1.76), 7000, 0.0080, deps=()), blond, (0, 0.03, 1.45))
    ec = (cast(head, V(*[(0.088, -0.6, 1.412)]), (0, 1, 0))[0] + V(0, 0.017, 0)).tolist()
    C.eyes(ec, EYE_R, C.m("Iris", "#3f6d9c", 0.08, coat=1.0), 0.0195, (-0.002, -0.002), C.m("Eye_White", "#fbf7f2", 0.15, coat=0.8), pupil=0.5, glint=0.22)
    C.lids(ec, EYE_R, C.m("Eyelids", "#e09a70", 0.5), up=0.008, low=-0.015, slope=0.16, k=1.14)
    brow = line_on(head, [(0.036, 1.446), (0.066, 1.456), (0.105, 1.470), (0.146, 1.462)], 0.0125, out=0.003)
    C.pair("Body", "Brow", brow, C.m("Brow", "#d9a440", 0.5), (0.09, -0.2, 1.46))
    ink = C.m("Mouth", "#8a3a28", 0.5)
    pout = line_on(head, [(-0.062, 1.262), (-0.034, 1.273), (0, 1.276), (0.034, 1.273), (0.062, 1.262)], 0.0060)
    under = line_on(head, [(-0.030, 1.244), (0, 1.240), (0.030, 1.244)], 0.0034, 10)
    C.add("Body", "Mouth", merge(pout, under), ink, (0, -0.2, 1.27))
    fold = line_on(head, [(0.052, 1.334), (0.072, 1.308), (0.080, 1.278)], 0.0030, 12)
    C.pair("Body", "Cheek_Lines", fold, C.m("Crease", "#cf7f58", 0.5), (0.07, -0.2, 1.30))
    C.add("Body", "Hand_L", sculpt("hand", hand, (0.33, -0.20, 0.43), (0.70, 0.13, 0.80), 2600, 0.0065), limb, ARM[-1, :3])
    C.add("Body", "Hand_R", flipx(sculpt("trump-thumb", thumb_up, (0.33, -0.27, 0.43), (0.70, 0.13, 0.80), 2800, 0.0060)), limb, ARM[-1, :3] * V(-1, 1, 1))

    navy = C.m("Fabric_Suit", "#1c2a63", 0.68, sheen=0.3, bump=CLOTH)
    white = C.m("Fabric_Shirt", "#f3f1f3", 0.75, sheen=0.2, bump=CLOTH)
    red = C.m("Fabric_Tie", "#d01522", 0.45, sheen=0.3, coat=0.15, bump=CLOTH)
    C.add("Clothing", "Jacket", sculpt("trump-jacket", jacket, (-0.57, -0.29, 0.46), (0.57, 0.33, 1.14), 12000, 0.0080, True,
                                       deps=(trunk, arm_axis, opening)), navy, (0, 0.012, 0.56))
    C.add("Clothing", "Shirt", sculpt("trump-shirt", shirt, (-0.27, -0.21, 0.51), (0.27, 0.23, 1.14), 4200, 0.0075, True, deps=(trunk,)), white, (0, 0.012, 0.56))
    C.add("Clothing", "Tie", decal("trump-tie", tie, tie_bed, (-0.07, -0.26, 0.52), (0.07, -0.08, 1.04), 1500, 0.010, h=0.0036, back=chest_back,
                                   deps=(tie_bed, trunk), sym=True), red, (0, -0.18, 0.80), subsurf=0)
    e = ARM[-1, :3]
    cuff = sculpt("trump-cuff", lambda P: smax(cap(P, e - ARM_D * 0.05, e + ARM_D * 0.05, 0.071), np.abs((P - e) @ ARM_D - 0.002) - 0.020, 0.006),
                  tuple((e - 0.11).tolist()), tuple((e + 0.11).tolist()), 420, 0.0065)
    C.pair("Clothing", "Glove_Cuff", cuff, white, e)
    z = np.linspace(0.715, 1.000, 12)
    edge = np.stack([opening(z) + 0.010, 0 * z - 0.45, z], 1)
    wide = 0.012 + 0.066 * np.sin(np.linspace(0.05, 0.86, 12) * math.pi) ** 0.8
    lapel = patch(jacket, edge, edge + np.stack([wide, 0 * z, 0 * z + 0.012], 1), (0, 1, 0), 26, 7, 0.009)
    C.add("Clothing", "Jacket_Lapel_Panels", merge(lapel, flipx(lapel)), C.m("Fabric_Lapel", "#223273", 0.6, sheen=0.35, bump=CLOTH), (0, -0.18, 0.86))
    xs = np.linspace(0.115, 0.205, 6)
    flap = patch(jacket, np.stack([xs, 0 * xs - 0.45, 0 * xs + 0.628], 1), np.stack([xs, 0 * xs - 0.45, 0 * xs + 0.662], 1), (0, 1, 0), 14, 4, 0.007)
    C.add("Clothing", "Jacket_Pocket", merge(flap, flipx(flap)), navy, (0, -0.16, 0.65))
    dots = [cast(jacket, V(*[(0.064, -0.5, k)]), (0, 1, 0))[0] for k in (0.700, 0.620)]
    C.add("Clothing", "Jacket_Buttons", merge(*[ball(p, (0.011, 0.006, 0.011), 14, 8) for p in dots]), C.m("Button", "#0d1330", 0.35, coat=0.4), (0.06, -0.18, 0.66))
    pin = lambda P: jacket(P) - 0.009
    cx, cz, w, h = 0.152, 0.905, 0.021, 0.013
    box = lambda q, x0, x1, z0, z1: np.maximum(np.maximum(x0 - q[:, 0], q[:, 0] - x1), np.maximum(z0 - q[:, 1], q[:, 1] - z1))
    lo, hi = (cx - 0.035, -0.30, cz - 0.030), (cx + 0.035, -0.08, cz + 0.030)
    for n, col, fn, lift in (("Red", "#c8202c", lambda q: box(q, cx - w, cx + w, cz - h, cz + h), 0.004),
                             ("White", "#f6f3f3", lambda q: np.minimum(box(q, cx - w, cx + w, cz - 0.008, cz - 0.003), box(q, cx - w, cx + w, cz + 0.002, cz + 0.007)), 0.0052),
                             ("Blue", "#22397f", lambda q: box(q, cx - w, cx - 0.002, cz - 0.001, cz + h), 0.0064)):
        C.add("Accessories", f"Badge_{n}", decal(f"trump-pin-{n}", fn, pin, lo, hi, 260, lift, h=0.0021, back=chest_back, deps=(jacket, trunk, opening), key="p1"),
              C.m(f"Pin_{n}", col, 0.35, coat=0.4), (cx, -0.17, cz), subsurf=0)
    trousers(C, navy, straight)
    k = C.m("Leather_Shoes", "#0e0d10", 0.18, coat=0.8)
    lace = C.m("Lace", "#19181c", 0.6)
    low_shoes(C, skip=("Stripe",), Upper=k, Midsole=C.m("Rubber_Black", "#141317", 0.4), Outsole=C.m("Rubber_Sole", "#0b0a0c", 0.6), Panels=k, Laces=lace)
    return C
