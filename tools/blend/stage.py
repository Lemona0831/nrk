"""턴제판 배경 모델을 Blender로 만든다. 모양을 짓고, 구석의 그늘(AO)을 구워 turn/models/*.js로 내보낸다.
실행: pip install bpy (Blender 5.3, Python 3.13) 뒤 python tools/blend/stage.py [cloister|crypt|chapel ...]
좌표는 게임과 같다: x 오른쪽, y 위, z 앞(카메라 쪽)."""
import base64, json, math, os, random, struct, sys
import bpy

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'turn', 'models')
MATS = ['stone', 'trim', 'wood', 'iron', 'gold', 'bone', 'dirt', 'dark', 'cloth']
TAU = math.tau


class Kit:
    """면을 모으는 상자. part()로 떼어 두면 따로 내보내 여러 자리에 찍는다"""

    def __init__(self):
        self.v, self.f, self.m = [], [], []
        self.inst = {}

    def face(self, pts, mat):
        i = len(self.v)
        self.v += [tuple(p) for p in pts]
        self.f.append(tuple(range(i, i + len(pts))))
        self.m.append(MATS.index(mat))

    def grid(self, rows, mat, close=False):
        """점의 줄들을 이어 면으로. close면 줄마다 고리"""
        base = len(self.v)
        n = len(rows[0])
        for r in rows:
            self.v += [tuple(p) for p in r]
        for j in range(len(rows) - 1):
            for i in range(n if close else n - 1):
                a, b = base + j * n + i, base + j * n + (i + 1) % n
                self.f.append((a, b, b + n, a + n))
                self.m.append(MATS.index(mat))

    def box(self, x, y, z, w, h, d, mat='stone', ry=0, rz=0, rx=0, bev=0.04, cut=1.1):
        """가운데 바닥이 (x, y, z)인 상자. 모서리를 깎고, 큰 면은 그늘이 고이도록 나눈다"""
        b = min(bev, w / 4, h / 4, d / 4)
        cy, sy, cz, sz, cx, sx = math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz), math.cos(rx), math.sin(rx)

        def P(px, py, pz):
            py -= h / 2
            py, pz = py * cx - pz * sx, py * sx + pz * cx
            px, py = px * cz - py * sz, px * sz + py * cz
            px, pz = px * cy + pz * sy, -px * sy + pz * cy
            return (x + px, y + h / 2 + py, z + pz)
        W, D = w / 2, d / 2

        def ring(yy, e):
            c = [(-W + b, D - e), (W - b, D - e), (W - e, D - b), (W - e, -D + b), (W - b, -D + e), (-W + b, -D + e), (-W + e, -D + b), (-W + e, D - b)]
            pts = []
            for i in range(8):
                (x0, z0), (x1, z1) = c[i], c[(i + 1) % 8]
                k = max(1, math.ceil((w if i in (0, 4) else d) / cut)) if i % 2 == 0 else 1
                pts += [(x0 + (x1 - x0) * t / k, z0 + (z1 - z0) * t / k) for t in range(k)]
            return [P(px, yy, pz) for px, pz in pts]
        n = max(1, math.ceil(h / cut))
        rows = [ring(0, b)] + [ring(b + (h - 2 * b) * i / n, 0) for i in range(n + 1)] + [ring(h, b)]
        self.grid(rows, mat, True)
        self.face(rows[-1], mat)
        self.face(rows[0][::-1], mat)

    def lathe(self, x, z, prof, mat='stone', seg=12, y=0, ry=0, wob=None):
        """(반지름, 높이) 줄을 돌려 만든다. wob(각도, 높이)는 반지름에 곱하는 값"""
        rows = [[(x + r * (wob(a, h) if wob else 1) * math.sin(a), y + h, z + r * (wob(a, h) if wob else 1) * math.cos(a)) for a in (ry + TAU * i / seg for i in range(seg))] for r, h in prof]
        self.grid(rows, mat, True)
        self.face(rows[-1], mat)

    def tube(self, pts, r0, r1, mat, seg=6):
        """길을 따라 굵기가 변하는 대롱"""
        rows = []
        for i, p in enumerate(pts):
            a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
            t = norm(sub(b, a))
            u = norm(cross(t, (0, 0, 1) if abs(t[2]) < 0.9 else (1, 0, 0)))
            w = cross(t, u)
            r = r0 + (r1 - r0) * i / max(1, len(pts) - 1)
            rows.append([tuple(p[k] + r * (math.cos(q) * u[k] + math.sin(q) * w[k]) for k in range(3)) for q in (TAU * j / seg for j in range(seg))])
        self.grid(rows, mat, True)
        self.face(rows[-1], mat)
        self.face(rows[0][::-1], mat)

    def ball(self, x, y, z, rx, ry, rz, mat, seg=8, rows=5):
        self.grid([[(x + rx * math.sin(b) * math.sin(a), y - ry * math.cos(b), z + rz * math.sin(b) * math.cos(a)) for a in (TAU * i / seg for i in range(seg))] for b in (math.pi * (0.02 + 0.96 * j / rows) for j in range(rows + 1))], mat, True)

    def mould(self, path, prof, mat='trim', close=False):
        """평면(x, y) 위의 길을 따라 단면 (바깥쪽, z)을 끈다: 아치 둘레의 쇠시리"""
        rows, n = [], len(path)
        for i, (px, py, pz) in enumerate(path):
            a = path[(i - 1) % n] if close or i else path[0]
            b = path[(i + 1) % n] if close or i < n - 1 else path[-1]
            tx, ty = b[0] - a[0], b[1] - a[1]
            L = math.hypot(tx, ty) or 1
            nx, ny = -ty / L, tx / L
            rows.append([(px + nx * o, py + ny * o, pz + q) for o, q in prof])
        if close:
            rows.append(rows[0])
        self.grid(rows, mat, True)

    def slab(self, outer, holes, z, d, mat='stone', cut=0.0):
        """구멍 뚫린 벽: 바깥선과 구멍들을 채워 두께를 준다"""
        c = bpy.data.curves.new('slab', 'CURVE')
        c.dimensions, c.fill_mode, c.extrude = '2D', 'BOTH', d / 2
        for loop in [outer] + holes:
            s = c.splines.new('POLY')
            s.points.add(len(loop) - 1)
            for q, (px, py) in zip(s.points, loop):
                q.co = (px, py, 0, 1)
            s.use_cyclic_u = True
        o = bpy.data.objects.new('slab', c)
        me = o.to_mesh()
        base = len(self.v)
        self.v += [(v.co.x, v.co.y, z + v.co.z) for v in me.vertices]
        for p in me.polygons:
            self.f.append(tuple(base + i for i in p.vertices))
            self.m.append(MATS.index(mat))
        o.to_mesh_clear()
        bpy.data.objects.remove(o)

    def put(self, name, x, y, z, ry=0, s=1, rx=0, rz=0):
        self.inst.setdefault(name, []).append([round(t, 3) for t in (x, y, z, rx, ry, rz, s)])


def sub(a, b): return tuple(p - q for p, q in zip(a, b))
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def norm(a):
    n = math.sqrt(sum(p * p for p in a)) or 1
    return tuple(p / n for p in a)


def gothic(cx, y0, w, spring, k=1.0, n=9):
    """뾰족 아치 선: 왼쪽 아래에서 꼭대기를 지나 오른쪽 아래까지. k가 클수록 뾰족하다"""
    h, r = w / 2, w / 2 * (1 + k)
    top = math.acos((r - h) / r)
    left = [(cx - h + r - r * math.cos(top * i / n), y0 + spring + r * math.sin(top * i / n)) for i in range(n + 1)]
    return [(cx - h, y0)] + left + [(2 * cx - x, y) for x, y in left[-2::-1]] + [(cx + h, y0)]


MOULD = [(0, 0), (0.0, 0.2), (0.1, 0.26), (0.18, 0.18), (0.26, 0.24), (0.36, 0.14), (0.36, 0)]
def ring_of(path, z): return [(x, y, z) for x, y in path]


def column(K, x, z, h, r=0.3, base=True, mat='stone', seg=10, y=0):
    """주춧돌, 몸통, 잎사귀 기둥머리"""
    if base:
        K.box(x, y, z, r * 3.6, 0.28, r * 3.6, 'trim')
        K.lathe(x, z, [(r * 1.65, 0.28), (r * 1.7, 0.36), (r * 1.3, 0.44), (r * 1.4, 0.54), (r, 0.62)], 'trim', seg, y)
    K.lathe(x, z, [(r, 0.6 if base else 0)] + [(r, h * t / 5) for t in range(1 if base else 0, 5)] + [(r, h - 0.7)], mat, seg, y)
    K.lathe(x, z, [(r * 1.15, h - 0.72), (r * 1.2, h - 0.64), (r * 0.98, h - 0.6), (r * 1.1, h - 0.4), (r * 1.6, h - 0.17)], 'trim', seg * 2, y, wob=lambda a, t: 1 + 0.12 * math.cos(a * seg) * (t > h - 0.6))
    K.box(x, y + h - 0.18, z, r * 3.5, 0.18, r * 3.5, 'trim')


def monk(K, x, y, z, s=1, face=1, hold='sword', wings=False):
    """두건 쓴 석상. 얼굴은 비어 있다"""
    fold = lambda a, h: 1 + (0.09 * math.cos(a * 7 + 0.4) + 0.05 * math.cos(a * 13)) * max(0, 1 - h / (2.3 * s))
    K.lathe(x, z, [(0.78 * s, 0), (0.72 * s, 0.15 * s), (0.6 * s, 0.8 * s), (0.5 * s, 1.5 * s), (0.56 * s, 2.0 * s), (0.5 * s, 2.3 * s), (0.26 * s, 2.52 * s)], 'trim', 22, y, wob=fold)
    K.ball(x, y + 2.78 * s, z, 0.33 * s, 0.42 * s, 0.36 * s, 'trim', 10, 6)
    K.ball(x + 0.02 * face, y + 2.74 * s, z + 0.2 * s, 0.2 * s, 0.28 * s, 0.2 * s, 'dark', 8, 5)
    hx, hy, hz = x, y + 1.62 * s, z + 0.62 * s
    for d in (-1, 1):
        K.tube([(x + d * 0.46 * s, y + 2.12 * s, z), (x + d * 0.56 * s, y + 1.7 * s, z + 0.3 * s), (hx + d * 0.06, hy, hz)], 0.19 * s, 0.15 * s, 'trim', 8)
    if hold == 'sword':
        K.box(hx, y + 0.05, hz + 0.02, 0.13 * s, 1.5 * s, 0.05 * s, 'iron', bev=0.02)
        K.box(hx, y + 1.5 * s, hz + 0.02, 0.6 * s, 0.09 * s, 0.09 * s, 'iron', bev=0.02)
        K.box(hx, y + 1.55 * s, hz + 0.02, 0.08 * s, 0.4 * s, 0.08 * s, 'iron', bev=0.02)
    if wings:
        for d in (-1, 1):
            for i in range(7):
                a = 0.15 + i * 0.2
                L = (2.3 - i * 0.2) * s
                bx, by = x + d * 0.3 * s, y + 2.1 * s
                tx, ty = bx + d * math.sin(a) * L * 0.9, by + math.cos(a) * L - i * 0.22 * s
                K.tube([(bx, by - i * 0.12 * s, z - 0.35 * s), ((bx + tx) / 2 + d * 0.15 * s, (by + ty) / 2 + 0.12 * s, z - 0.5 * s - i * 0.02), (tx, ty - 0.1 * s, z - 0.42 * s)], 0.14 * s, 0.05 * s, 'trim', 5)


def skull(K):
    K.ball(0, 0.17, 0, 0.13, 0.14, 0.155, 'bone', 9, 6)
    K.box(0, 0, 0.06, 0.15, 0.11, 0.12, 'bone', bev=0.03)
    for d in (-1, 1):
        K.ball(d * 0.052, 0.15, 0.128, 0.036, 0.04, 0.035, 'dark', 6, 3)
    K.ball(0, 0.095, 0.145, 0.016, 0.026, 0.02, 'dark', 4, 2)


def bone(K):
    K.tube([(-0.26, 0.04, 0), (0, 0.045, 0.01), (0.26, 0.04, 0)], 0.03, 0.03, 'bone', 5)
    for d in (-1, 1):
        for e in (-1, 1):
            K.ball(d * 0.27, 0.045, e * 0.035, 0.045, 0.04, 0.04, 'bone', 5, 3)


def candle(K):
    K.lathe(0, 0, [(0.075, 0), (0.085, 0.03), (0.07, 0.1), (0.07, 0.36), (0.055, 0.4)], 'bone', 7)


def grave(K):
    p = gothic(0, 0, 0.8, 0.75, 0.6, 5)
    K.slab(p, [], 0, 0.2, 'trim')
    K.box(0, 0.45, 0.11, 0.08, 0.5, 0.05, 'stone', bev=0.01)
    K.box(0, 0.7, 0.11, 0.32, 0.08, 0.05, 'stone', bev=0.01)
    K.box(0, -0.02, 0, 1.0, 0.14, 0.42, 'stone')


def pew(K):
    for d in (-1, 1):
        K.box(d * 1.3, 0, 0, 0.12, 0.95, 0.6, 'wood', bev=0.03)
        K.box(d * 1.3, 0.55, 0.28, 0.14, 0.75, 0.14, 'wood', bev=0.03)
    K.box(0, 0.42, -0.04, 2.6, 0.08, 0.5, 'wood', bev=0.02)
    for i in range(3):
        K.box(0, 0.62 + i * 0.2, 0.28, 2.6, 0.15, 0.06, 'wood', bev=0.02)


def rubble(K):
    r = random.Random(3)
    for _ in range(5):
        K.box(r.uniform(-0.4, 0.4), r.uniform(-0.05, 0.03), r.uniform(-0.3, 0.3), r.uniform(0.2, 0.55), r.uniform(0.16, 0.36), r.uniform(0.2, 0.42), 'stone', ry=r.uniform(0, 3), rz=r.uniform(-0.3, 0.3), bev=0.05)


def stand(K, arms=(-0.9, -0.45, 0, 0.45, 0.9)):
    """여러 갈래 촛대. 초의 자리는 flames로 따로 알려 준다"""
    for i in range(3):
        a = TAU * i / 3 + 0.5
        K.tube([(0, 0.35, 0), (math.sin(a) * 0.3, 0.2, math.cos(a) * 0.3), (math.sin(a) * 0.48, 0.03, math.cos(a) * 0.48)], 0.05, 0.04, 'gold', 5)
    K.lathe(0, 0, [(0.05, 0.3), (0.05, 1.1), (0.12, 1.2), (0.05, 1.3), (0.05, 2.3), (0.13, 2.42), (0.05, 2.54), (0.045, 2.95)], 'gold', 7)
    for a in arms:
        top = 3.0 - abs(a) * 0.12
        if a:
            K.tube([(0, 2.42, 0), (a * 0.5, 2.36, 0), (a * 0.9, 2.5, 0), (a, 2.7, 0), (a, top, 0)], 0.04, 0.035, 'gold', 5)
        K.lathe(a, 0, [(0.05, top - 0.03), (0.13, top), (0.13, top + 0.03)], 'gold', 8)
        K.lathe(a, 0, [(0.065, top + 0.03), (0.06, top + 0.4), (0.045, top + 0.43)], 'bone', 7)


PARTS = {'skull': skull, 'bone': bone, 'candle': candle, 'grave': grave, 'pew': pew, 'rubble': rubble, 'stand': stand}


def tree(K, r, p, d, L, w, n):
    q, pts = p, [p]
    for _ in range(4):
        d = norm((d[0] + r.uniform(-0.25, 0.25), d[1] + r.uniform(-0.12, 0.2), d[2] + r.uniform(-0.12, 0.12)))
        q = tuple(a + b * L / 4 for a, b in zip(q, d))
        pts.append(q)
    K.tube(pts, w, w * 0.62, 'wood', 6 if n > 2 else 4)
    if n:
        for _ in range(3 if n > 1 else 2):
            tree(K, r, r.choice(pts[2:]) if n < 4 else pts[-1], norm((d[0] + r.uniform(-1, 1), d[1] + r.uniform(-0.3, 0.5), d[2] + r.uniform(-0.5, 0.5))), L * 0.68, w * 0.55, n - 1)


def cloister(K, F):
    """달빛 회랑: 뾰족 아치가 이어진 회랑 너머로 묘지가 보인다"""
    r = random.Random(11)
    z, bay, top = -4.6, 4.3, 8.6
    xs = [-10.75 + bay * i for i in range(6)]
    holes = [gothic((a + b) / 2, 1.15, bay - 1.15, 2.7, 0.75, 10) for a, b in zip(xs, xs[1:])]
    eyes = [[(a + 0.44 * math.cos(t), 7.35 + 0.44 * math.sin(t)) for t in (TAU * i / 12 for i in range(12))] for a in xs]
    K.slab([(-15, 0), (15, 0), (15, top), (-15, top)], holes + eyes, z, 0.7)
    for a, b in zip(xs, xs[1:]):
        c = (a + b) / 2
        K.mould(ring_of(gothic(c, 1.15, bay - 1.15, 2.7, 0.75, 10), z + 0.34), MOULD)
        # 안쪽의 작은 쌍아치
        for d in (-1, 1):
            K.mould(ring_of(gothic(c + d * 0.78, 1.15, 1.5, 2.3, 0.7, 7)[1:-1], z), [(-0.05, -0.09), (-0.05, 0.09), (0.09, 0.07), (0.09, -0.07)], 'trim')
        K.mould([(c + 0.42 * math.cos(t), 5.45 + 0.42 * math.sin(t), z) for t in (TAU * i / 14 for i in range(14))], [(-0.07, -0.08), (-0.07, 0.08), (0.07, 0.08), (0.07, -0.08)], 'trim', True)
        column(K, c, z, 2.5, 0.12, True, 'trim', 8, 1.15)
        K.box(c, 0.98, z, bay - 0.8, 0.22, 1.15, 'trim')
        for i in range(3):
            K.mould(ring_of(gothic(c - 1 + i, 0.18, 0.72, 0.3, 0.6, 5), z + 0.34), [(0, 0), (0, 0.07), (0.08, 0.07), (0.08, 0)], 'trim')
    for x in xs:
        column(K, x, z + 0.55, 5.4, 0.27)
        for d in (-1, 1):
            column(K, x + d * 0.36, z + 0.42, 4.2, 0.12, True, 'trim', 8)
        K.mould([(x + 0.52 * math.cos(t), 7.35 + 0.52 * math.sin(t), z + 0.34) for t in (TAU * i / 14 for i in range(14))], [(-0.06, 0), (-0.06, 0.12), (0.08, 0.12), (0.08, 0)], 'trim', True)
        # 천장으로 뻗는 갈비뼈
        K.tube([(x, 5.4, z + 0.55), (x, 7.1, z + 1.0), (x, 8.3, z + 2.2), (x, 8.9, z + 4)], 0.17, 0.17, 'trim', 6)
    K.box(0, top - 0.15, z + 0.12, 30, 0.32, 1.1, 'trim')
    for i in range(58):
        K.box(-14.3 + i * 0.5, top - 0.42, z + 0.44, 0.22, 0.26, 0.24, 'trim', bev=0.02)
    # 석상 둘
    for x, f in ((-8.6, 1), (8.6, -1)):
        K.box(x, 0, z + 1.35, 1.7, 0.35, 1.5, 'trim'); K.box(x, 0.35, z + 1.35, 1.35, 0.7, 1.2, 'stone')
        monk(K, x, 1.05, z + 1.35, 0.95, f)
    # 부러진 기둥
    column(K, 6.4, -2.6, 1.9, 0.36); K.tube([(4.6, 0.36, -3.1), (5.6, 0.36, -3.4), (6.9, 0.36, -3.3)], 0.35, 0.35, 'stone', 10)
    # 묘지: 회랑 너머
    K.box(0, -0.5, -15, 46, 0.55, 19, 'dirt', cut=3)
    for _ in range(24):
        K.put('grave', r.uniform(-15, 15), 0, r.uniform(-15, -7), r.uniform(-0.4, 0.4), r.uniform(0.9, 1.5), 0, r.uniform(-0.16, 0.16))
    tree(K, random.Random(5), (-1.6, 0, -10.5), (0.15, 1, 0), 2.4, 0.36, 4)
    tree(K, random.Random(9), (8.4, 0, -12), (-0.2, 1, 0), 2.4, 0.32, 4)
    # 먼 종탑
    K.box(5.4, 0, -21, 3.6, 9.5, 3.6, 'stone', cut=3); K.lathe(5.4, -21, [(2.9, 9.4), (2.5, 9.9), (0.05, 15)], 'dark', 4, 0, math.pi / 4)
    for d in (-0.75, 0.75): K.mould(ring_of(gothic(5.4 + d, 6, 0.9, 1.4), -19.18), [(-0.4, 0), (-0.4, 0.05), (0.1, 0.05), (0.1, 0)], 'dark')
    K.box(-9, 0, -23, 9, 6.5, 4, 'stone', cut=3); K.lathe(-9, -23, [(6.5, 6.4), (0.1, 10)], 'dark', 4, 0, math.pi / 4)
    for x, zz in ((-3.0, -3.0), (3.1, -3.0)):
        K.put('stand', x, 0, zz); F.append([x, 0, zz, 1])
    for _ in range(9): K.put('rubble', r.choice((-1, 1)) * r.uniform(8.8, 10.5), 0, r.uniform(-2.5, 4), r.uniform(0, 6), r.uniform(0.7, 1.3))


def crypt(K, F):
    """납골당: 낮은 갈비 천장, 해골이 쌓인 벽감, 열린 돌관"""
    r = random.Random(23)
    z, top = -5.4, 8.2
    cols, rows = [-9.9, -7.7, -5.5, -3.3, 3.3, 5.5, 7.7, 9.9], [0.95, 2.6, 4.25]
    holes = [gothic(x, y, 1.6, 0.62, 0.5, 6) for x in cols for y in rows]
    door = gothic(0, 0, 3.0, 2.5, 0.8, 10)
    K.slab([(-15, 0), (15, 0), (15, top), (-15, top)], [door[1:-1] + [(1.5, 0.02), (-1.5, 0.02)]] + holes, z, 1.1)
    K.box(0, 0, z - 0.75, 30, top, 0.3, 'dark', cut=3)
    for x in cols:
        for y in rows:
            K.mould(ring_of(gothic(x, y, 1.6, 0.62, 0.5, 6), z + 0.54), [(0, 0), (0, 0.12), (0.14, 0.16), (0.2, 0.08), (0.2, 0)], 'trim')
            K.box(x, y - 0.12, z + 0.5, 1.95, 0.15, 0.42, 'trim')
            n = r.randint(3, 5)
            for i in range(n):
                K.put('skull', x - 0.62 + 1.24 * i / (n - 1), y + 0.03, z + 0.28 + r.uniform(-0.05, 0.1), r.uniform(-0.5, 0.5), r.uniform(1.15, 1.4))
            if r.random() < 0.65:
                for i in range(n - 1):
                    K.put('skull', x - 0.42 + 0.84 * i / max(1, n - 2), y + 0.36, z + 0.24, r.uniform(-0.6, 0.6), r.uniform(1.1, 1.3))
    # 문과 창살
    for o in (0, 0.42): K.mould(ring_of(gothic(0, 0, 3.0 + o * 2, 2.5, 0.8, 10), z + 0.5 + o * 0.3), MOULD)
    for i in range(9): K.box(-1.35 + i * 0.3375, 0, z + 0.05, 0.08, 3.4 + 1.1 * (1 - abs(i - 4) / 4), 0.08, 'iron', bev=0.02)
    for y in (0.8, 1.9, 3.0): K.box(0, y, z + 0.08, 2.95, 0.1, 0.1, 'iron', bev=0.02)
    K.put('skull', 0, 5.35, z + 0.95, 0, 2.6)
    # 기둥과 갈비 천장
    for x in (-11.4, -2.35, 2.35, 11.4):
        column(K, x, z + 0.95, 5.2, 0.34)
    for x0, x1 in ((-11.4, -2.35), (-2.35, 2.35), (2.35, 11.4)):
        c, w = (x0 + x1) / 2, x1 - x0
        K.mould(ring_of([(a, 5.2 + (b - 5.2) * min(1, 5.2 / w)) for a, b in gothic(c, 5.2, w, 0, 0.45, 10)], z + 0.9), MOULD)
    for x in (-11.4, -2.35, 2.35, 11.4):
        K.tube([(x, 5.1, z + 0.95), (x, 6.6, z + 1.5), (x, 7.7, z + 3), (x, 8.2, z + 5.5)], 0.2, 0.2, 'trim', 6)
    # 돌관 셋: 하나는 열려 있다
    for x, zz, ry, open_ in ((-8.6, -3.75, 0.08, 1), (8.6, -3.8, -0.06, 0), (5.0, -4.0, 0, 0)):
        K.box(x, 0, zz, 2.9, 0.22, 1.5, 'trim', ry); K.box(x, 0.22, zz, 2.6, 0.85, 1.2, 'stone', ry)
        for i in range(4):
            a = -0.98 + i * 0.65
            K.box(x + a * math.cos(ry) + 0.62 * math.sin(ry), 0.36, zz - a * math.sin(ry) + 0.62 * math.cos(ry), 0.42, 0.55, 0.06, 'trim', ry, bev=0.02)
        if open_:
            K.box(x, 1.07, zz, 2.3, 0.02, 0.9, 'dark', ry); K.box(x + 0.5, 1.02, zz + 0.62, 2.8, 0.2, 1.3, 'trim', ry + 0.35, 0, 0.5)
            K.put('skull', x - 0.8, 1.08, zz, 0.6, 1.3)
        else:
            K.box(x, 1.07, zz, 2.85, 0.2, 1.42, 'trim', ry); K.box(x, 1.27, zz, 2.0, 0.14, 0.7, 'trim', ry)
    # 뼈 더미와 매달린 새장
    for cx, cz, n in ((-5.4, -3.6, 16), (9.6, 1.2, 9), (-9.8, 2.0, 9)):
        for i in range(n):
            h = 0.24 * (i // 6)
            K.put('skull', cx + r.uniform(-0.8, 0.8) * (1 - h), h, cz + r.uniform(-0.4, 0.4), r.uniform(-1.5, 1.5), r.uniform(1.1, 1.4), 0, r.uniform(-0.6, 0.6))
            K.put('bone', cx + r.uniform(-1.2, 1.2), 0.02, cz + r.uniform(-0.6, 0.7), r.uniform(0, 3), r.uniform(1, 1.5))
    for x, y in ((-6.2, 4.6), (6.6, 5.0)):
        zz = -3.0
        for i in range(8): K.box(x, y + 1.7 + i * 0.28, zz, 0.12 if i % 2 else 0.05, 0.26, 0.05 if i % 2 else 0.12, 'iron', bev=0.01)
        K.lathe(x, zz, [(0.55, 0), (0.6, 0.08), (0.55, 0.12)], 'iron', 10, y); K.lathe(x, zz, [(0.55, 1.2), (0.3, 1.55), (0.05, 1.7)], 'iron', 10, y)
        for i in range(10): K.tube([(x + 0.55 * math.sin(TAU * i / 10), y + 0.1, zz + 0.55 * math.cos(TAU * i / 10)), (x + 0.55 * math.sin(TAU * i / 10), y + 1.22, zz + 0.55 * math.cos(TAU * i / 10))], 0.03, 0.03, 'iron', 4)
        K.put('skull', x, y + 0.12, zz, r.uniform(-0.5, 0.5), 1.4)
    for x in (-3.05, 3.05):
        K.put('stand', x, 0, -3.4); F.append([x, 0, -3.4, 1])
    for _ in range(26):
        x, zz = r.choice((-1, 1)) * r.uniform(3.4, 10), r.choice((-4.55, -4.4, -4.6))
        s = r.uniform(0.7, 1.3); K.put('candle', x, 0, zz, 0, s); F.append([x, 0, zz, 0, s])
    for _ in range(6): K.put('rubble', r.choice((-1, 1)) * r.uniform(8.8, 10.5), 0, r.uniform(-1.5, 4), r.uniform(0, 6), r.uniform(0.7, 1.2))


def chapel(K, F):
    """예배당: 색유리 창틀, 다발 기둥, 날개 달린 석상, 제단"""
    r = random.Random(37)
    z, top = -7.6, 14
    wins = [gothic(x, 1.9, 2.5, 3.6, 0.8, 9) for x in (-8.55, -4.3, 4.3, 8.55)]
    rose = [(2.62 * math.cos(t), 6.6 + 2.62 * math.sin(t)) for t in (TAU * i / 28 for i in range(28))]
    K.slab([(-17, 0), (17, 0), (17, top), (-17, top)], wins + [rose], z, 0.8)
    for x in (-8.55, -4.3, 4.3, 8.55):
        K.mould(ring_of(gothic(x, 1.9, 2.5, 3.6, 0.8, 9), z + 0.38), MOULD); K.box(x, 1.62, z + 0.5, 3.3, 0.3, 0.7, 'trim')
        for d in (-0.62, 0.62): K.mould(ring_of(gothic(x + d, 1.9, 1.24, 2.7, 0.8, 7)[1:-1], z + 0.1), [(-0.05, -0.06), (-0.05, 0.08), (0.05, 0.08), (0.05, -0.06)], 'trim')
        K.box(x, 1.9, z + 0.1, 0.12, 3.9, 0.14, 'trim', bev=0.02)
        K.mould([(x + 0.5 * math.cos(t), 6.55 + 0.5 * math.sin(t), z + 0.1) for t in (TAU * i / 12 for i in range(12))], [(-0.05, -0.06), (-0.05, 0.08), (0.05, 0.08), (0.05, -0.06)], 'trim', True)
    K.mould([(x, y, z + 0.38) for x, y in rose[::-1]], [(-a, b) for a, b in MOULD], 'trim', True)
    for i in range(12):
        t = TAU * i / 12; K.tube([(0.7 * math.cos(t), 6.6 + 0.7 * math.sin(t), z + 0.1), (2.6 * math.cos(t), 6.6 + 2.6 * math.sin(t), z + 0.1)], 0.055, 0.055, 'trim', 4)
        q = t + TAU / 24; K.mould([(1.98 * math.cos(q) + 0.42 * math.cos(u), 6.6 + 1.98 * math.sin(q) + 0.42 * math.sin(u), z + 0.1) for u in (TAU * j / 8 for j in range(8))], [(-0.04, -0.05), (-0.04, 0.06), (0.04, 0.06), (0.04, -0.05)], 'trim', True)
    K.mould([(0.72 * math.cos(t), 6.6 + 0.72 * math.sin(t), z + 0.1) for t in (TAU * i / 14 for i in range(14))], [(-0.07, -0.06), (-0.07, 0.1), (0.07, 0.1), (0.07, -0.06)], 'trim', True)
    # 다발 기둥과 천장 갈비
    for x, zz in ((-10.9, -6.8), (-6.4, -6.8), (6.4, -6.8), (10.9, -6.8)):
        K.box(x, 0, zz, 1.7, 0.6, 1.5, 'trim'); column(K, x, zz, 8.4, 0.42, False, y=0.5)
        for dx, dz in ((-0.45, 0.2), (0.45, 0.2), (0, 0.48)): column(K, x + dx, zz + dz, 8.4, 0.15, False, 'trim', 8, 0.5)
        K.tube([(x, 8.8, zz + 0.3), (x, 10.6, zz + 1), (x, 12.2, zz + 3)], 0.26, 0.26, 'trim', 6)
        for d in (-1, 1): K.tube([(x, 8.8, zz + 0.3), (x + d * 0.9, 10.7, zz + 0.4), (x + d * 2.2, 12.2, zz + 0.4)], 0.17, 0.17, 'trim', 6)
    for x in (-10.8, 10.8):
        K.box(x, 0, -1.6, 2.2, 0.7, 2.2, 'trim'); column(K, x, -1.6, 13, 0.62, False, y=0.6)
        for i in range(4): column(K, x + 0.66 * math.cos(i * TAU / 4 + 0.785), -1.6 + 0.66 * math.sin(i * TAU / 4 + 0.785), 13, 0.2, False, 'trim', 8, 0.6)
    # 단과 제단
    for i in range(3): K.box(0, i * 0.34, -5.6 - i * 0.45, 12.6 - i * 1.3, 0.34, 4.2 - i * 0.9, 'trim', bev=0.05)
    K.box(0, 1.02, -6.5, 3.5, 0.16, 1.3, 'trim'); K.box(0, 1.18, -6.5, 3.1, 0.95, 1.0, 'stone'); K.box(0, 2.13, -6.5, 3.7, 0.18, 1.4, 'trim')
    for i in range(5): K.mould(ring_of(gothic(-1.2 + i * 0.6, 1.24, 0.42, 0.4, 0.6, 5), -5.99), [(0, 0), (0, 0.06), (0.07, 0.06), (0.07, 0)], 'gold')
    K.box(0, 2.31, -6.5, 0.12, 1.3, 0.12, 'gold', bev=0.03); K.box(0, 3.05, -6.5, 0.75, 0.12, 0.12, 'gold', bev=0.03); K.box(0, 2.31, -6.5, 0.5, 0.12, 0.4, 'gold')
    for x in (-1.3, -0.95, 0.95, 1.3): K.put('candle', x, 2.31, -6.35, 0, 1.1); F.append([x, 2.31, -6.35, 0, 1.1])
    # 석상
    for x, f in ((-6.4, 1), (6.4, -1)):
        K.box(x, 0, -4.9, 1.6, 0.3, 1.5, 'trim'); K.box(x, 0.3, -4.9, 1.25, 1.15, 1.15, 'stone'); K.box(x, 1.45, -4.9, 1.5, 0.18, 1.4, 'trim')
        monk(K, x, 1.63, -4.9, 1.05, f, 'sword', True)
    for x, zz, ry, rz in ((-8.2, -3.1, 0.25, 0), (8.1, -3.0, -0.3, 0), (9.1, -0.9, -0.5, 0.0), (-9.6, 0.4, 0.7, 0)): K.put('pew', x, 0, zz, ry + math.pi, 1, 0, rz)
    K.put('pew', 7.0, 0.52, 3.6, 0.5, 1, 1.45)
    for x, zz, s in ((-3.1, -3.0, 1.12), (3.1, -3.0, 1.12)): K.put('stand', x, 0, zz, 0, s); F.append([x, 0, zz, 1, s])
    for _ in range(10): K.put('rubble', r.choice((-1, 1)) * r.uniform(8.8, 10.4), 0, r.uniform(-2.6, 4.2), r.uniform(0, 6), r.uniform(0.6, 1.2))


def bake(K, floor=True, rays=48):
    """사방을 둘러싼 모양이 가리는 만큼 어둡게. 게임이 빛을 비추므로 그늘만 굽는다"""
    me = bpy.data.meshes.new('k')
    me.from_pydata([(x, -z, y) for x, y, z in K.v], [], K.f)
    for i in range(len(MATS)):
        me.materials.append(bpy.data.materials.new(MATS[i]))
    me.polygons.foreach_set('material_index', K.m)
    o = bpy.data.objects.new('k', me)
    S = bpy.context.scene
    S.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=0.0005)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.mesh.quads_convert_to_tris()
    bpy.ops.object.mode_set(mode='OBJECT')
    g = None
    if floor:
        bpy.ops.mesh.primitive_plane_add(size=80)
        g = bpy.context.object
        g.select_set(False)
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
    a = me.color_attributes.new('ao', 'BYTE_COLOR', 'CORNER')
    me.color_attributes.active_color = a
    S.render.engine = 'CYCLES'
    S.cycles.device = 'CPU'
    S.cycles.samples = rays
    S.world = S.world or bpy.data.worlds.new('w')
    S.world.light_settings.distance = 1.6
    S.render.bake.target = 'VERTEX_COLORS'
    bpy.ops.object.bake(type='AO')
    n = len(me.loops)
    col = [0.0] * (n * 4)
    a.data.foreach_get('color', col)
    groups = {}
    for p in me.polygons:
        q = groups.setdefault(MATS[p.material_index], (bytearray(), bytearray()))
        for l in p.loop_indices:
            c = me.vertices[me.loops[l].vertex_index].co
            q[0].extend(struct.pack('<3h', *(max(-32767, min(32767, round(t * 512))) for t in (c.x, c.z, -c.y))))
            q[1].append(max(0, min(255, round(col[l * 4] * 255))))
    tris = len(me.polygons)
    for ob in (o, g):
        if ob: bpy.data.objects.remove(ob)
    return {k: [base64.b64encode(bytes(p)).decode(), base64.b64encode(bytes(q)).decode()] for k, (p, q) in groups.items()}, tris


def main():
    names = sys.argv[1:] or ['cloister', 'crypt', 'chapel']
    for name in names:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        K, flames = Kit(), []
        globals()[name](K, flames)
        main_, n = bake(K)
        parts, total = {}, n
        for p, at in K.inst.items():
            Q = Kit()
            PARTS[p](Q)
            g, m = bake(Q, p in ('grave', 'pew', 'stand', 'rubble'))
            parts[p] = {'g': g, 'at': at}
            total += m * len(at)
        data = {'g': main_, 'parts': parts, 'flames': [[round(v, 3) for v in f] for f in flames]}
        path = os.path.join(OUT, name + '.js')
        os.makedirs(OUT, exist_ok=True)
        with open(path, 'w') as f:
            f.write('/* tools/blend/stage.py가 Blender로 만든 모델. 손으로 고치지 않는다 */\n(window.MODELS = window.MODELS || {}).%s = %s;\n' % (name, json.dumps(data, separators=(',', ':'))))
        print('::', name, '삼각형', n, '+ 되풀이', total - n, os.path.getsize(path) // 1024, 'KB', flush=True)


main()
