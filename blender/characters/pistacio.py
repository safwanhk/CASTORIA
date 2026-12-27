"""PISTACIO: the round green one. Bulging eyes, orange lips, drool, wiry hairs, a moon patch and two flies.

Not symmetrical on purpose: seen from the front he matches the reference drawing,
so positions are given in its pixels and `at` turns them into metres.
"""
from hounds import *

PX = 0.00109


def at(px, py):
    return (px - 540) * PX, (1500 - py) * PX


GREEN, DEEP, LIGHT = srgb("#577f45"), srgb("#34552a"), srgb("#6a9355")
# centre, radius, gaze
EYE_R = (V(-0.098, -0.240, 1.152), 0.090, unit(V(-0.05, -0.93, 0.33)))
EYE_L = (V(0.186, -0.158, 1.205), 0.077, unit(V(0.10, -0.90, 0.42)))


def egg(P):
    d = ell(P, (0, 0, 0.561), (0.468, 0.385, 0.448))
    return smin(d, ell(P, (0.022, -0.010, 0.937), (0.402, 0.322, 0.322)), 0.20)


def lids(P):
    d = ell(P, (-0.100, -0.170, 1.170), (0.124, 0.122, 0.116))
    return np.minimum(d, ell(P, (0.176, -0.095, 1.224), (0.103, 0.108, 0.098)))


def feet(P):
    d = None
    for hip, ankle, toes in (((-0.205, 0.0, 0.20), (-0.222, -0.01, 0.050), ((-0.335, -0.075, 0.024), (-0.268, -0.165, 0.026), (-0.190, -0.135, 0.024))),
                             ((0.135, 0.0, 0.20), (0.145, -0.01, 0.050), ((0.125, -0.135, 0.024), (0.205, -0.165, 0.026), (0.262, -0.075, 0.024)))):
        leg = cap(P, hip, ankle, 0.048, 0.037)
        for t in toes:
            leg = smin(leg, cap(P, ankle, t, 0.030, 0.027), 0.022)
        d = leg if d is None else np.minimum(d, leg)
    return smax(d, 0.003 - P[:, 2], 0.010)


def arm(P):
    d = tube(P, [(-0.232, -0.300, 0.705), (-0.250, -0.385, 0.640), (-0.262, -0.405, 0.560)], [0.034, 0.028, 0.027])
    for f in ((-0.305, -0.400, 0.528), (-0.268, -0.418, 0.516), (-0.226, -0.402, 0.524)):
        d = smin(d, cap(P, (-0.262, -0.405, 0.560), f, 0.022, 0.021), 0.014)
    return d


def skin(P):
    d = smin(egg(P), lids(P), 0.045)
    d = smin(d, feet(P), 0.045)
    d = smin(d, arm(P), 0.018)
    d = smin(d, cap(P, (-0.20, 0.20, 0.20), (-0.29, 0.25, 0.165), 0.045, 0.024), 0.05)
    for c, r, _ in (EYE_R, EYE_L):  # sockets
        d = smax(d, -(np.linalg.norm(P - c, axis=1) - r - 0.001), 0.014)
    return d


def tint(P):
    n = wobble(P, 9) * 0.10
    c = np.repeat(GREEN[None], len(P), 0)
    c = paint(c, DEEP, 0.75 * step(0.50, 0.10, P[:, 2] + n * 0.4) * step(0.075, 0.14, P[:, 2]))
    c = paint(c, LIGHT, 0.45 * step(0.75, 1.20, P[:, 2] + n))
    return paint(c, DEEP, 0.35 * step(0.020, 0.0, np.abs(arm(P) - 0.012)) * (P[:, 1] < -0.2))


def on_skin(pts, lift=0.0):
    """Reference pixels -> points on the front of the body."""
    q = np.array([(x, -0.75, z) for x, z in (at(*p[:2]) for p in pts)], np.float32)
    return cast(skin, q, (0, 1, 0)) - V(0, lift, 0)


LIP = [(612, 520, 33), (640, 494, 40), (690, 479, 36), (748, 481, 31)]
SMIRK = [(622, 529), (650, 509), (695, 495), (742, 493)]


def lip_path():
    p = spline(np.hstack([on_skin(LIP, 0.004), np.array([[r[2] * PX] for r in LIP], np.float32)]), 14)
    return p[:, :3], p[:, 3]


def moon2d(q):
    a = np.linalg.norm(q - V(*at(815, 1038)), axis=1) - 82 * PX
    return smax(a, -(np.linalg.norm(q - V(*at(772, 985)), axis=1) - 76 * PX), 0.008)


def moon(P):
    d = smax(moon2d(P[:, [0, 2]]), np.abs(skin(P)) - 0.009, 0.007)
    return np.maximum(d, P[:, 1] + 0.05)


# base, tip (reference pixels), depth, waves
HAIRS = [((408, 372), (382, 308), -0.10, 1.0), ((452, 368), (442, 311), 0.02, 0.8), ((505, 385), (497, 280), -0.06, 1.1), ((533, 385), (533, 280), 0.05, 1.2),
         ((553, 385), (560, 316), -0.04, 0.9), ((612, 380), (600, 288), 0.03, 1.2), ((625, 375), (637, 268), -0.03, 1.2), ((385, 402), (340, 377), 0.06, 0.8),
         ((360, 445), (300, 392), -0.05, 1.0), ((345, 470), (240, 402), 0.02, 1.3), ((335, 492), (258, 460), -0.08, 1.2), ((290, 530), (243, 490), 0.08, 0.9),
         ((270, 560), (190, 498), 0.0, 1.2), ((275, 545), (185, 545), -0.07, 1.3), ((240, 610), (195, 586), 0.09, 0.9), ((235, 628), (157, 608), -0.03, 1.2),
         ((230, 650), (170, 658), 0.06, 1.0), ((205, 700), (118, 660), -0.06, 1.1), ((205, 720), (97, 740), 0.02, 1.4), ((185, 755), (135, 747), 0.10, 0.9),
         ((190, 790), (97, 772), -0.04, 1.4), ((170, 830), (90, 824), 0.05, 1.3), ((160, 880), (88, 884), -0.02, 1.2), ((165, 895), (108, 860), 0.10, 0.9),
         # a few more down the back, out of sight in the drawing
         ((500, 420), (505, 330), 0.17, 1.1), ((600, 420), (612, 335), 0.17, 1.0), ((400, 470), (350, 400), 0.19, 1.2), ((690, 440), (745, 365), 0.15, 1.1)]


def hairs():
    out = []
    for i, (a, b, y, waves) in enumerate(HAIRS):
        a, b = V(at(*a)[0], y, at(*a)[1]), V(at(*b)[0], y * 1.15, at(*b)[1])
        b = a + (b - a) * 1.22
        t = np.linspace(0, 1, 26, dtype=np.float32)[:, None]
        side = unit(np.cross(b - a, V(0, 1, 0)))
        amp = 0.13 * np.linalg.norm(b - a) * (1 if i % 2 else -1)
        path = a + (b - a) * t + side * amp * np.sin(t * TAU * waves) * step(0, 0.4, t)
        path[:, 1] += (0.010 * np.sin(t * 5 + i))[:, 0]
        out.append(sweep(path, 0.0062, 7, taper=np.append(np.linspace(1.1, 0.85, 25), 0.55)))
    return merge(*out)


def disc(c, d, r, thick):
    """Small glossy lens lying on a ball: centre, outward direction."""
    v, f = ball((0, 0, 0), 1.0, 20, 12)
    d = unit(d)
    s = unit(np.cross(d, V(0, 0, 1)))
    u = np.cross(s, d)
    return outward(c + (v[:, :1] * s + v[:, 1:2] * u) * r + v[:, 2:3] * d * thick, f)


def eye(C, tag, spec, white, black, shine):
    c, r, d = spec
    C.add("Body", "Eye_White_" + tag, ball(tuple(map(float, c)), r, 40, 24), white, c.tolist())
    t = r * 0.138  # a second ball that only shows as a round pupil
    C.add("Body", "Pupil_" + tag, ball(tuple(map(float, c + d * t)), r * 0.905, 40, 24), black, c.tolist())
    s = unit(np.cross(d, V(0, 0, 1)))
    u = np.cross(s, d)
    glints = [disc(c + g * r * 1.043, g, k * r, 0.004) for g, k in ((unit(d + s * 0.36 + u * 0.24), 0.20), (unit(d + s * 0.14 - u * 0.24), 0.085))]
    C.add("Body", "Eye_Glint_" + tag, merge(*glints), shine, c.tolist(), subsurf=0)


def fly(c, flip):
    c, x = V(*c), V(flip, 1, 1)
    body_ = merge(ball((0, 0, 0), 0.023, 18, 12), ball((-0.026, -0.006, 0.0), 0.018, 18, 12),
                  ball((0.012, 0.0, -0.026), 0.007, 10, 6), ball((-0.010, 0.0, -0.030), 0.006, 10, 6), ball((0.026, 0.0, -0.022), 0.006, 10, 6))
    eyes = merge(ball((-0.034, -0.019, 0.008), 0.006, 10, 6), ball((-0.018, -0.022, 0.009), 0.0055, 10, 6))
    wings = []
    for a in (-0.55, 0.35):
        d = V(math.sin(a), 0.15, math.cos(a))
        v, f = ball((0, 0, 0), 1.0, 18, 10)
        s = V(math.cos(a), 0, -math.sin(a))
        wings.append(outward(d * 0.044 + v[:, :1] * s * 0.017 + v[:, 2:3] * d * 0.029 + v[:, 1:2] * V(0, 1, 0) * 0.003, f))
    return [outward(v * x + c, f) for v, f in (body_, eyes, merge(*wings))]


def build(x=0.0, parent=None):
    C = Dresser("PISTACIO", x, parent)
    C.basics()
    skin_m = C.m("Skin", "#577f45", 0.68, sheen=0.12, sss=0.06, vcol=True, vary=0.03, bump=((95, 95, 95), 0.16, 0.003))
    C.add("Body", "Body", sculpt("pistacio-body", skin, (-0.54, -0.50, -0.02), (0.54, 0.45, 1.38), 17000, 0.0105, False,
                                 deps=(egg, lids, feet, arm)), skin_m, (0, 0, 0.2), tint)
    white, black, shine = C.m("Eye_White", "#f1efec", 0.18, coat=0.8), C.m("Pupil", "#050505", 0.06, coat=1.0), C.m("Eye_Glint", "#ffffff", 0.2)
    eye(C, "R", EYE_R, white, black, shine)
    eye(C, "L", EYE_L, white, black, shine)

    pts, rad = lip_path()
    line = spline(on_skin(SMIRK), 30)

    def lips(P):
        d = tube(P, pts, rad)
        k = np.min(np.linalg.norm((P[:, None] - line[None])[:, :, [0, 2]], axis=2), 1)
        return d + 0.010 * np.exp(-(k / 0.008) ** 2) * (P[:, 1] < pts[:, 1].max())

    lo, hi = pts.min(0) - 0.06, pts.max(0) + 0.06
    C.add("Body", "Lips", sculpt("pistacio-lips", lips, tuple(map(float, lo)), tuple(map(float, hi)), 2200, 0.0055, key=repr(np.round(pts, 4).tolist())),
          C.m("Lips", "#cf6a35", 0.42, coat=0.35, sss=0.1, bump=((160, 160, 160), 0.2, 0.002)), (pts[6]).tolist())
    q = line.copy()
    q[:, 1] = -0.75
    q = cast(lips, q, (0, 1, 0), 0.9)
    C.add("Body", "Lips_Line", sweep(q, 0.0046, 8, taper=np.sin(np.linspace(0.25, math.pi - 0.25, len(q))) ** 0.5), C.m("Lips_Line", "#6b2c14", 0.6), q[15].tolist())

    drip = on_skin([(628, 542), (629, 570), (630, 598)])
    y = float(min(drip[0, 1], cast(lips, V(*[(at(628, 540)[0], -0.75, at(628, 540)[1])]), (0, 1, 0), 0.9)[0, 1]))
    drip[:, 1] = [y + 0.004, y + 0.006, y + 0.006]
    p = spline(np.hstack([drip, np.array([[0.009], [0.0115], [0.0185]], np.float32)]), 10)

    def drool(P):
        return tube(P, p[:, :3], p[:, 3])

    C.add("Body", "Drool", sculpt("pistacio-drool", drool, tuple(map(float, p[:, :3].min(0) - 0.03)), tuple(map(float, p[:, :3].max(0) + 0.03)), 420, 0.0035,
                                  key=repr(np.round(p, 4).tolist())), C.m("Drool", "#9cc9e6", 0.05, coat=1.0, sss=0.1), p[5, :3].tolist())
    C.add("Body", "Moon", sculpt("pistacio-moon", moon, (0.19, -0.42, 0.38), (0.42, -0.10, 0.64), 1500, 0.0055, deps=(moon2d, skin, egg, lids, feet, arm)),
          C.m("Moon", "#a89d78", 0.8, bump=((220, 220, 220), 0.35, 0.002)), (0.3, -0.25, 0.5))
    C.add("Body", "Hair", hairs(), C.m("Hair", "#4b4b47", 0.45), (0, 0, 1.1), subsurf=0)

    black_f, white_f = C.m("Fly", "#0b0b0d", 0.15, coat=0.8), C.m("Fly_Eyes", "#f4f4f4", 0.3)
    wing = C.m("Fly_Wings", "#c9c6cf", 0.25, coat=0.5)
    a, b = fly((at(515, 155)[0], -0.02, at(515, 155)[1]), -1), fly((at(742, 105)[0], 0.03, at(742, 105)[1]), 1)
    for part, m, i in (("Flies", black_f, 0), ("Flies_Eyes", white_f, 1), ("Flies_Wings", wing, 2)):
        C.add("Accessories", part, merge(a[i], b[i]), m, (0.1, 0, 1.48), subsurf=0)
    return C
