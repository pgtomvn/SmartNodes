"""Tạc và tô các model 3D của SmartNodes, ghi ra assets/models/*.glb.

Mỗi vật là một trường khoảng cách (SDF) nên các khối nối liền nhau như nặn đất sét. Màu được "vẽ" lên
từng đỉnh theo lối hand-painted: sáng từ trên, hốc tối ngả hồng tím chứ không đen, mép lồi có viền sáng ấm.

Chạy:  pip install numpy scipy scikit-image fast-simplification && python tools/art/models.py
Đơn vị: 1 = một ô lưới. Trục Y hướng lên, mặt trước nhìn về +Z, gốc toạ độ ở giữa đáy.
"""
import json, struct, sys
from pathlib import Path
import numpy as np
import fast_simplification
from skimage.measure import marching_cubes

OUT = Path(__file__).resolve().parents[2] / "assets/models"
V = lambda *a: np.array(a, float)
length = lambda p: np.sqrt((p * p).sum(-1))
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def rgb(h):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])


# ---------- hình khối cơ bản ----------
def ball(p, c, r):
    r = np.broadcast_to(np.asarray(r, float), 3)
    q = p - c
    k0, k1 = length(q / r), length(q / r**2)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-9)


def stick(p, a, b, ra, rb):  # que tròn, hai đầu to nhỏ khác nhau
    a, b = V(*a), V(*b)
    t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
    return length(p - a - t[:, None] * (b - a)) - (ra + (rb - ra) * t)


def chain(p, pts, k=0.03):
    d = None
    for (a, ra), (b, rb) in zip(pts, pts[1:]):
        e = stick(p, a, b, ra, rb)
        d = e if d is None else smin(d, e, k)
    return d


def box(p, c, half, r):
    q = np.abs(p - c) - (V(*half) - r)
    return length(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


smax = lambda a, b, k: -smin(-a, -b, k)


def noise(p, f, seed=0):  # nhiễu mượt, rẻ, đủ để tay nặn không quá đều
    rng = np.random.default_rng(seed)
    out = 0
    for i in range(5):
        d = rng.normal(size=3); d /= np.linalg.norm(d)
        out = out + np.sin(p @ d * f * (1 + 0.35 * i) + rng.uniform(0, 6.3))
    return out / 5


class Shape:
    """Gom nhiều khối, mỗi khối một màu. Màu hoà vào nhau ở chỗ nối."""
    def __init__(self, p): self.p, self.d, self.c = p, None, None

    def add(self, d, color, k=0.03, soft=0.012):
        color = np.broadcast_to(color, (len(d), 3))
        if self.d is None: self.d, self.c = d, color.copy(); return self
        w = np.clip(0.5 + 0.5 * (self.d - d) / soft, 0, 1)[:, None]
        self.c = self.c * (1 - w) + color * w
        self.d = smin(self.d, d, k)
        return self

    def cut(self, d, k=0.01, tint=None, reach=0.012):
        self.d = smax(self.d, -d, k)
        if tint is not None: self.paint(np.clip(1 - d / reach, 0, 1), tint)
        return self

    def paint(self, mask, color):
        m = np.clip(mask, 0, 1)[:, None]
        self.c = self.c * (1 - m) + color * m
        return self


SHADE, GLOW = V(.66, .5, .74), rgb("#fff3c4")  # bóng đổ là màu gốc ngả hồng tím, không phải màu đen


def mesh(fn, lo, hi, step, tris, neighbours=None, ao=1.0, edge=1.0, top=0.16):
    """fn(p) -> Shape. Trả về đỉnh, pháp tuyến, màu, chỉ số tam giác."""
    lo, hi = V(*lo), V(*hi)
    axes = [np.arange(a, b + step, step) for a, b in zip(lo, hi)]
    grid = np.stack(np.meshgrid(*axes, indexing="ij"), -1).reshape(-1, 3)
    vol = fn(grid).d.reshape([len(a) for a in axes])
    v, f, _, _ = marching_cubes(vol, 0, spacing=(step,) * 3)
    v = v + lo
    f = f[:, ::-1]
    if len(f) > tris:
        v, f = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_count=tris)
        v = v.astype(float)
    e = step * 0.6
    grad = lambda q: np.stack([fn(q + d).d - fn(q - d).d for d in np.eye(3) * e], -1)
    for _ in range(2):  # kéo đỉnh về đúng mặt cong sau khi giảm tam giác
        g = grad(v); g /= np.maximum(length(g), 1e-9)[:, None]
        v = v - g * np.clip(fn(v).d, -step, step)[:, None]
    n = grad(v); n /= np.maximum(length(n), 1e-9)[:, None]
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    if (np.cross(b - a, c - a) * n[f[:, 0]]).sum() < 0: f = f[:, ::-1]

    col = fn(v).c
    size = (hi - lo).max()
    # Hốc tối: đi ra ngoài theo pháp tuyến mà vẫn gần bề mặt khác thì chỗ đó bị che.
    occ = 0
    for i, h in enumerate((0.02, 0.05, 0.1)):
        q = v + n * h * size
        d = fn(q).d
        if neighbours is not None: d = np.minimum(d, neighbours(q))
        occ = occ + np.clip(1 - d / (h * size), 0, 1) * (0.5, 0.3, 0.2)[i]
    # Độ cong: dương ở mép lồi, âm ở rãnh.
    h = size * 0.014
    curve = (sum(fn(v + d).d + fn(v - d).d for d in np.eye(3) * h) - 6 * fn(v).d) / h
    shade = np.clip(occ * 1.1 * ao + np.clip(-curve, 0, 1) * 0.4, 0, 1)[:, None]
    col = col * (1 - shade) + col * SHADE * shade
    lift = np.clip(n[:, 1] * 0.5 + 0.5, 0, 1)
    light = (np.clip(curve - 0.45, 0, 1) * 0.55 * edge * (0.35 + 0.65 * lift) + top * lift**3)[:, None]
    col = col + (GLOW - col) * np.clip(light, 0, 0.7)
    under = ((1 - lift) ** 2 * 0.4)[:, None]
    col = col * (1 - under) + col * SHADE * under
    return v, n, np.clip(col, 0, 1), f


# ---------- ghi GLB ----------
def write_glb(path, nodes):
    """nodes: [(tên, tên cha hoặc None, vị trí, mesh hoặc None)]"""
    blob, views, acc, meshes, out = bytearray(), [], [], [], []
    def put(a, ctype, kind, target, norm=False, mm=False):
        while len(blob) % 4: blob.append(0)
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": a.nbytes, "target": target})
        x = {"bufferView": len(views) - 1, "componentType": ctype, "count": len(a) if a.ndim > 1 else a.size, "type": kind}
        if norm: x["normalized"] = True
        if mm: x["min"], x["max"] = a.min(0).tolist(), a.max(0).tolist()
        blob.extend(a.tobytes()); acc.append(x)
        return len(acc) - 1
    index = {n[0]: i for i, n in enumerate(nodes)}
    for name, _, pos, m in nodes:
        node = {"name": name, "translation": [round(float(x), 5) for x in pos]}
        if m:
            v, n, c, f = m
            linear = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
            rgba = np.concatenate([linear, np.ones((len(c), 1))], 1)
            normal = np.concatenate([np.round(n * 127), np.zeros((len(n), 1))], 1).astype(np.int8)
            meshes.append({"name": name, "primitives": [{"material": 0, "attributes": {
                "POSITION": put(v.astype(np.float32), 5126, "VEC3", 34962, mm=True),
                "NORMAL": put(n.astype(np.float32), 5126, "VEC3", 34962),
                "COLOR_0": put(np.round(rgba * 65535).astype(np.uint16), 5123, "VEC4", 34962, norm=True)},
                "indices": put(f.astype(np.uint16).ravel(), 5123, "SCALAR", 34963)}]})
            assert len(v) < 65536
            node["mesh"] = len(meshes) - 1
        out.append(node)
    for name, parent, _, _ in nodes:
        if parent: out[index[parent]].setdefault("children", []).append(index[name])
    doc = {"asset": {"version": "2.0", "generator": "SmartNodes tools/art/models.py"}, "scene": 0,
           "scenes": [{"nodes": [index[n[0]] for n in nodes if n[1] is None]}], "nodes": out, "meshes": meshes,
           "materials": [{"name": "Paint", "pbrMetallicRoughness": {"metallicFactor": 0, "roughnessFactor": 0.9}}],
           "accessors": acc, "bufferViews": views, "buffers": [{"byteLength": len(blob)}]}
    while len(blob) % 4: blob.append(0)
    doc["buffers"][0]["byteLength"] = len(blob)
    head = json.dumps(doc, separators=(",", ":")).encode(); head += b" " * (-len(head) % 4)
    path.write_bytes(struct.pack("<4sII", b"glTF", 2, 28 + len(head) + len(blob)) + struct.pack("<I4s", len(head), b"JSON") + head + struct.pack("<I4s", len(blob), b"BIN\0") + blob)
    print(f"{path.name}: {sum(len(n[3][3]) for n in nodes if n[3])} tam giác, {path.stat().st_size // 1024} KB")


# ---------- rồng con ----------
CORAL, EMBER, BELLY, HORN, TEAL, PINK, INK = map(rgb, ("#ff8a55", "#f4646a", "#ffe2a0", "#fff2d6", "#4fcfc0", "#ff9fa8", "#7a3350"))
flip = lambda p, s: p * V(s, 1, 1)


def body(p):
    s = Shape(p)
    s.add(ball(p, V(0, .37, 0), (.25, .25, .225)), CORAL)
    s.add(ball(p, V(0, .53, .01), (.185, .2, .165)), CORAL, k=.09)
    s.paint(smooth(.62, .3, p[:, 1]) * smooth(.05, -.2, p[:, 2]) * .6, EMBER)
    # Bụng ghép từ các vảy ngang.
    plate = smax(ball(p, V(0, .4, .075), (.195, .245, .19)), -(p[:, 2] - .02), .02)
    groove = np.abs(((p[:, 1] - .5 * p[:, 0] ** 2 * 6) / .082) % 1 - .5) * .082
    plate = plate + .006 * smooth(.016, 0, groove)
    s.add(plate, BELLY, k=.008, soft=.006)
    s.paint(smooth(.022, .002, groove) * (np.abs(plate) < .02) * .3, rgb("#f0b36a"))
    for y, z, h, r in ((.67, -.15, .1, .05), (.53, -.205, .115, .058), (.37, -.225, .1, .052)):
        s.add(stick(p, (0, y, z), (0, y + h * .55, z - h), r, .008), TEAL, k=.022, soft=.008)
    return s


def head(p):  # gốc ở cổ
    s = Shape(p)
    m = flip(p, 1).copy(); m[:, 0] = np.abs(m[:, 0])  # đối xứng trái phải
    s.add(ball(p, V(0, .25, -.02), (.31, .27, .27)), CORAL)
    s.add(ball(m, V(.155, .13, .085), (.155, .125, .15)), CORAL, k=.09)          # má phính
    s.add(ball(p, V(0, .135, .23), (.165, .11, .15)), CORAL, k=.08)              # mõm
    s.add(ball(m, V(.075, .2, .325), (.05, .042, .045)), CORAL, k=.045)          # gò mũi
    s.add(stick(m, (.075, .385, .215), (.215, .4, .13), .034, .026), CORAL, k=.05)  # gờ mày
    s.paint(smooth(.13, .06, p[:, 1]) * smooth(.12, .2, p[:, 2]) * .9, BELLY)
    s.paint(smooth(.1, .02, length((m - V(.255, .14, .13)) * V(1, 1.35, 1))) * .85, PINK)
    s.paint(smooth(.33, .52, p[:, 1]) * .55, EMBER)
    s.cut(ball(m, V(.145, .275, .275), (.088, .108, .07)), .012, CORAL * .5 + EMBER * .5, .012)  # hốc mắt
    # Sừng cong có ngấn.
    horn = chain(m, [((.15, .42, -.08), .062), ((.205, .53, -.13), .05), ((.225, .63, -.205), .034), ((.205, .7, -.29), .008)], .03)
    t = (m[:, 1] * 1.0 - m[:, 2] * .6) / .052
    horn = horn + .003 * np.cos(t * 2 * np.pi)
    s.add(horn, HORN, k=.014, soft=.006)
    s.paint((s.d > horn - .004) * smooth(.45, .72, m[:, 1]) * (m[:, 0] > .1) * .6, rgb("#ffb38a"))
    # Mang quạt hai bên đầu.
    for dy, dz, r in ((.12, -.17, .03), (.02, -.21, .032), (-.08, -.17, .026)):
        s.add(stick(m, (.25, .2, -.04), (.35, .24 + dy, .02 + dz), .045, r * .42), TEAL, k=.03, soft=.01)
    for y, z, h in ((.5, -.03, .11), (.47, -.17, .12), (.35, -.27, .1)):
        s.add(stick(p, (0, y, z), (0, y + h * .75, z - h * .75), .052, .008), TEAL, k=.02, soft=.008)
    return s


def smile(p):  # miệng và lỗ mũi: lưới riêng thật mịn để nét vẽ sắc gọn, nằm sát mặt da
    def on_skin(x, y):  # dò từ trước vào tới khi chạm da
        z = np.linspace(.45, .1, 700); d = head(np.stack([np.full(700, x), np.full(700, y), z], -1)).d
        return z[np.argmax(d < 0)]
    if not hasattr(smile, "pts"):
        xs = np.linspace(-.14, .14, 15)
        smile.pts = [((x, .1 + 2.1 * x * x, on_skin(x, .1 + 2.1 * x * x)), .0085 * (1 - .5 * abs(x) / .14)) for x in xs]
        smile.nose = [(x, .212, on_skin(x, .212)) for x in (-.07, .07)]
    s = Shape(p).add(chain(p, smile.pts, .004), rgb("#a8465a"))
    for c in smile.nose: s.add(ball(p, V(*c), (.015, .019, .009)), rgb("#a8465a"), k=.001)
    return s


def arm(p):  # gốc ở vai, tay buông xuống
    s = Shape(p)
    s.add(chain(p, [((0, 0, 0), .068), ((.035, -.09, .01), .058), ((.03, -.165, .035), .062)]), CORAL)
    s.paint(smooth(-.08, -.2, p[:, 1]) * .7, EMBER)
    for x, z in ((-.02, .075), (.032, .09), (.08, .06)):
        s.add(stick(p, (x * .8 + .012, -.18, z * .6), (x + .012, -.222, z + .012), .024, .008), HORN, k=.014, soft=.006)
    return s


def leg(p):  # gốc ở hông
    s = Shape(p)
    s.add(ball(p, V(0, -.035, -.005), (.1, .115, .11)), CORAL)
    s.add(ball(p, V(.004, -.165, .04), (.098, .062, .13)), CORAL, k=.06)
    s.d = smax(s.d, -(p[:, 1] + .218), .02)
    s.paint(smooth(-.06, -.2, p[:, 1]) * .65, EMBER)
    for x in (-.058, .004, .066):
        s.add(stick(p, (x, -.183, .135), (x * 1.1, -.196, .185), .03, .01), HORN, k=.014, soft=.006)
    return s


def wing(p):  # gốc ở vai sau, cánh trái xoè về +X
    s = Shape(p)
    x, y = p[:, 0], p[:, 1]
    tips = [(.47, .3), (.45, .06), (.29, -.09)]
    bend = p[:, 2] + .35 * x * x
    # Màng cánh: giới hạn bởi xương trên, mép dưới lượn vòm giữa các ngón.
    region = np.maximum(y - (.12 + .75 * np.minimum(x, .24) - .15 * np.maximum(x - .24, 0) * 2), -(x + .01))
    region = np.maximum(region, x - .46)
    region = np.maximum(region, -(y + .1 + .02 * x))
    for c, r in (((.53, .18), .1), ((.4, -.06), .1), ((.17, -.16), .11), ((.58, -.12), .17)):
        region = smax(region, r - np.hypot(x - c[0], y - c[1]), .015)
    web = smax(region, np.abs(bend) - .011, .012)
    tone = BELLY + (rgb("#f08a4b") - BELLY) * smooth(.4, .02, np.hypot(x, y))[:, None]
    s.add(web, tone)
    q = p.copy(); q[:, 2] = bend
    s.add(chain(q, [((0, 0, 0), .04), ((.22, .285, 0), .028), ((tips[0][0], tips[0][1], 0), .01)]), CORAL, k=.014, soft=.006)
    for t in tips[1:]:
        s.add(chain(q, [((.2, .26, 0), .022), ((t[0] * .75 + .03, (t[1] + .2) / 2 + .02, 0), .017), ((t[0], t[1], 0), .008)]), CORAL, k=.012, soft=.006)
    s.add(stick(q, (.215, .285, 0), (.2, .36, .01), .022, .006), HORN, k=.01, soft=.006)
    return s


TAIL = [((0, 0, .03), .125), ((0, -.05, -.13), .1), ((0, -.045, -.27), .072), ((0, .03, -.385), .05), ((0, .125, -.45), .034)]


def tail(p):
    s = Shape(p)
    s.add(chain(p, TAIL, .05), CORAL)
    s.paint(smooth(-.1, -.42, p[:, 2]) * .6, EMBER)
    s.paint(smooth(-.05, -.13, p[:, 1] - .3 * np.maximum(-p[:, 2] - .25, 0)) * .8, BELLY)
    for y, z, h in ((.055, -.14, .075), (.04, -.27, .065)):
        s.add(stick(p, (0, y - .02, z), (0, y + h * .5, z - h * .8), .036, .006), TEAL, k=.018, soft=.008)
    spade = smax(ball(p, V(0, .19, -.475), (.1, .1, .042)), -ball(p, V(0, .06, -.43), (.045, .035, .08)), .03)
    s.add(smin(spade, stick(p, (0, .23, -.485), (0, .325, -.5), .05, .006), .05), TEAL, k=.02, soft=.01)
    return s


def dragon():
    P = {"Body": V(0, 0, 0), "Head": V(0, .66, .02), "ArmL": V(.19, .55, .06), "ArmR": V(-.19, .55, .06), "LegL": V(.135, .218, .01),
         "LegR": V(-.135, .218, .01), "WingL": V(.075, .56, -.15), "WingR": V(-.075, .56, -.15), "Tail": V(0, .27, -.17)}
    mirror = lambda fn: lambda p: fn(flip(p, -1))
    parts = {"Body": body, "Head": head, "ArmL": arm, "ArmR": mirror(arm), "LegL": leg, "LegR": mirror(leg), "WingL": wing, "WingR": mirror(wing), "Tail": tail}
    # Phần khác của thân cũng che sáng, trừ tay và cánh vì chúng cử động nhiều.
    solid = {k: parts[k] for k in ("Body", "Head", "LegL", "LegR", "Tail")}
    boxes = {"Body": ((-.32, .05, -.4), (.32, .82, .32), .0105, 3200), "Head": ((-.42, -.06, -.44), (.42, .78, .44), .011, 5200),
             "Tail": ((-.17, -.2, -.56), (.17, .37, .2), .0085, 1500), "Arm": ((-.1, -.26, -.1), (.14, .1, .14), .0065, 800),
             "Leg": ((-.13, -.24, -.14), (.14, .11, .23), .0075, 800), "Wing": ((-.06, -.16, -.16), (.52, .4, .06), .0065, 1200)}
    nodes = [("Dragon", None, V(0, 0, 0), None)]
    for name, fn in parts.items():
        lo, hi, step, tris = boxes.get(name) or boxes[name[:-1]]
        if name.endswith("R") and name != "Body": lo, hi = (-hi[0], lo[1], lo[2]), (-lo[0], hi[1], hi[2])
        around = lambda q, me=name: np.min([g(q + P[me] - P[k]).d for k, g in solid.items() if k != me], 0)
        ao = .5 if name[:3] in ("Win", "Arm") else .9
        parent = "Dragon" if name[:3] in ("Bod", "Leg") else "Body"
        nodes.append((name, parent, P[name], mesh(fn, lo, hi, step, tris, around, ao)))
    nodes.append(("Smile", "Head", V(0, 0, 0), mesh(smile, (-.17, .07, .15), (.17, .25, .4), .0045, 1100, ao=0, edge=0, top=0)))
    write_glb(OUT / "dragon.glb", nodes)


# ---------- bộ đồ vật của màn chơi và hành tinh ----------
def rock(seed, high, moss=.8):
    rng = np.random.default_rng(seed)
    dirs = rng.normal(size=(13, 3)); dirs /= np.linalg.norm(dirs, axis=1)[:, None]
    offs, tone = rng.uniform(.24, .345, 13), rng.uniform(-1, 1, 14)
    def fn(p):  # đẽo khối tròn bằng ít nhát lớn, mỗi mặt một sắc độ như quệt cọ to
        q = (p - V(0, high * .42, 0)) * V(1, .43 / (high * .6), 1)
        cuts = np.stack([q @ n - o for n, o in zip(dirs, offs)] + [length(q) - .43], -1)
        d = cuts[:, -1]
        for i in range(13): d = smax(d, cuts[:, i], .045)
        d = smax(d * .9 + .004 * noise(p, 20, seed), -p[:, 1], .02)
        w = np.exp(cuts * 70 - (cuts * 70).max(-1, keepdims=True)); w /= w.sum(-1, keepdims=True)
        plane = (w @ tone)[:, None]
        s = Shape(p).add(d, np.clip(rgb("#aab4e2") * (1 + .07 * plane) + V(.015, 0, .02) * plane, 0, 1))
        s.paint(smooth(.25 * high, high, p[:, 1]) * .5, rgb("#e6ebff"))
        s.paint(smooth(.3, 0, p[:, 1] + .05 * noise(p, 14, seed + 1)) * .6, rgb("#8a86cc"))
        s.paint(smooth(high * .7, high * .9, p[:, 1] + .1 * noise(p, 13, seed + 2)) * moss, rgb("#a6d65c"))
        for i in range(4):  # vài lỗ rỗ tím
            a, y = i * 2.4 + seed, high * (.3 + .13 * i)
            s.paint(smooth(.036, .02, np.hypot(np.arctan2(np.sin(np.arctan2(p[:, 2], p[:, 0]) - a), np.cos(np.arctan2(p[:, 2], p[:, 0]) - a)) * .35, p[:, 1] - y)) * .5, rgb("#8f80cc"))
        return s
    return mesh(fn, (-.5, -.03, -.5), (.5, high * 1.1 + .05, .5), .016, 1000, edge=1.25)


def tile(light, seed):
    def fn(p):  # phiến đá lát: mép vát mòn, một vết nứt, rêu len vào góc
        q = p.copy(); q[:, [0, 2]] += .009 * np.stack([noise(p, 11, seed), noise(p, 11, seed + 1)], -1)
        d = box(q, V(0, -.09, 0), (.475, .09, .475), .06) + .003 * noise(p, 13, seed + 2)
        r = np.random.default_rng(seed)
        s = Shape(p).add(d, rgb(light))
        s.paint((noise(p * V(1, 0, 1), 6, seed + 4) * .5 + .5) * .5, rgb(light) * V(1.05, 1.05, 1.02))
        a, t = r.uniform(-.3, .3, 2), r.uniform(0, 6.3)
        u, w = (p[:, 0] - a[0]) * np.cos(t) + (p[:, 2] - a[1]) * np.sin(t), -(p[:, 0] - a[0]) * np.sin(t) + (p[:, 2] - a[1]) * np.cos(t)
        crack = np.hypot(np.maximum(np.abs(u) - .13, 0), w + .04 * np.sin(u * 22)) + np.abs(p[:, 1]) * .5
        corner = V(*r.choice([-.48, .48], 2))
        s.paint(smooth(.26, .1, np.hypot(p[:, 0] - corner[0], p[:, 2] - corner[1]) + .06 * noise(p, 21, seed + 5)) * .8, rgb("#a8d468"))
        return s
    return mesh(fn, (-.52, -.2, -.52), (.52, .03, .52), .02, 760, ao=.7, edge=1.5)


def curve(pts, n):  # Catmull-Rom qua các điểm (x, y, z, bán kính)
    P = np.array([pts[0]] + list(pts) + [pts[-1]], float); out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    return np.array(out + [P[-2]])


def vine(p, pts, ridges=5, twist=9.0, depth=.09, n=7):
    """Thân gỗ xoắn: ống theo đường cong, mặt có các gờ quấn quanh. Trả về (khoảng cách, độ cao của gờ)."""
    C = curve(pts, n); best, ridge = np.full(len(p), 1e9), np.zeros(len(p))
    side = V(.31, .2, .93); along = 0.0
    for a, b in zip(C, C[1:]):
        ab = b[:3] - a[:3]; L = np.linalg.norm(ab); ax = ab / max(L, 1e-9)
        side = side - ax * (side @ ax); side /= np.linalg.norm(side); other = np.cross(ax, side)
        q = p - a[:3]; t = np.clip(q @ ax / L, 0, 1); q = q - t[:, None] * ab
        r = a[3] + (b[3] - a[3]) * t
        g = np.cos(ridges * np.arctan2(q @ other, q @ side) + twist * (along + t * L))
        g = np.sign(g) * np.abs(g) ** .7
        d = length(q) - r * (1 + depth * g)
        w = d < best; best[w], ridge[w] = d[w], g[w]; along += L
    return best * .85, ridge


BARK, BARK_LIT, BARK_DARK = map(rgb, ("#b98a68", "#e6c092", "#94665c"))
def wood(p, vines, k=.03, moss=.6):
    s = None
    for v in vines:
        d, g = vine(p, **v) if isinstance(v, dict) else vine(p, v)
        c = BARK + (BARK_LIT - BARK) * np.clip(g, 0, 1)[:, None] * .75 + (BARK_DARK - BARK) * np.clip(-g, 0, 1)[:, None] * .8
        s = Shape(p).add(d, c) if s is None else s.add(d, c, k=k, soft=.02)
    return s


def home_tree():
    """Cây cổ thụ trang chủ. 1 đơn vị = 50 đơn vị cảnh; gốc toạ độ ngang ngực rồng."""
    u = lambda *pts: [(x / 50, y / 50, z / 50, r / 50) for x, y, z, r in pts]
    vines = [dict(pts=u((53, -33, -36, 17), (46, -8, -40, 11), (36, 18, -42, 8.5), (12, 40, -40, 7), (-20, 50, -36, 4.6), (-50, 47, -32, 1.6)), ridges=6, twist=7, depth=.11, n=10),
             dict(pts=u((46, -6, -40, 7), (60, 14, -38, 5), (66, 36, -36, 3.6), (80, 56, -34, 1.6)), ridges=4),
             dict(pts=u((34, 20, -42, 5), (41, 38, -34, 3.4), (56, 54, -30, 1.5)), ridges=4),
             dict(pts=u((12, 40, -40, 4), (-4, 37, -28, 2.5), (-20, 41, -20, 1.6), (-31, 38, -16, .7)), ridges=4),
             dict(pts=u((38, 14, -40, 3.6), (31, 27, -26, 2.2), (33, 34, -14, 1.5), (27, 33, -8, .7)), ridges=4),
             dict(pts=u((50, -20, -34, 9), (34, -25, -18, 6), (22, -28, -14, 4), (12, -34, -14, 2)), ridges=5, depth=.1),
             dict(pts=u((52, -22, -34, 9), (62, -22, -14, 6.5), (56, -27, 2, 4.4), (66, -34, 12, 2)), ridges=5, depth=.1),
             dict(pts=u((46, -18, -40, 8), (24, -24, -44, 5), (0, -25, -40, 3.6), (-22, -34, -36, 2)), ridges=5, depth=.1)]
    def fn(p):
        s = wood(p, vines, k=.07)
        s.paint(smooth(-.3, -.62, p[:, 1] + .06 * noise(p, 17, 2)) * .65, rgb("#93c456"))
        return s
    return mesh(fn, (-1.08, -.72, -1.08), (1.72, 1.22, .32), .021, 15000, edge=1.1)


def root(p):  # rễ trồi lên khỏi mặt đất, nằm dọc theo X
    s = wood(p, [dict(pts=[(-.95, -.12, .1, .1), (-.55, .06, -.06, .15), (0, .12, .05, .17), (.5, .02, -.08, .12), (.95, -.12, .06, .05)], ridges=5, twist=9, depth=.11, n=8),
                 dict(pts=[(.1, .06, .04, .1), (.4, .03, .28, .07), (.7, -.1, .4, .03)], ridges=4)], k=.05)
    return s.paint(smooth(.02, -.06, p[:, 1]) * .6, rgb("#93c456"))


def stump(p):
    s = wood(p, [dict(pts=[(0, -.05, 0, .34), (0, .2, 0, .27), (0, .5, 0, .27)], ridges=9, twist=1.5, depth=.09, n=6)] +
             [dict(pts=[(.12 * np.cos(a), .06, .12 * np.sin(a), .16), (.4 * np.cos(a), .02, .4 * np.sin(a), .1), (.62 * np.cos(a), -.06, .62 * np.sin(a), .03)], ridges=4) for a in (.3, 1.7, 3.1, 4.6)], k=.06)
    r = np.hypot(p[:, 0], p[:, 2]); flat = p[:, 1] - .42 - .02 * np.cos(r * 60) * (r < .2) * .2
    s.d = smax(s.d, flat, .015)
    top = smooth(.395, .415, p[:, 1])
    s.paint(top * (r < .25), rgb("#fbdca6")); s.paint(top * (np.abs((r + .008 * noise(p, 14, 3)) / .055 % 1 - .5) < .16) * (r < .24) * .55, rgb("#dba066"))
    return s


def post(p):  # cọc gỗ cong để treo đèn; móc ở (.42, 1.55, 0)
    s = wood(p, [dict(pts=[(0, -.05, 0, .11), (-.05, .5, .02, .075), (.0, 1.1, 0, .068), (.13, 1.58, 0, .055), (.33, 1.7, 0, .042), (.44, 1.6, 0, .025)], ridges=4, twist=6, depth=.15, n=8),
                 dict(pts=[(-.03, .95, 0, .05), (-.16, 1.18, .02, .03), (-.2, 1.34, .02, .012)], ridges=3)], k=.04)
    return s.paint(smooth(.2, .0, p[:, 1]) * .6, rgb("#93c456"))


def lantern(p):  # gốc ở móc treo, bầu đèn tâm tại (0, -.42, 0)
    q = p - V(0, -.42, 0); R = length(q)
    s = Shape(p).add(np.hypot(np.hypot(p[:, 0], p[:, 2]) - .0, 0) + np.maximum(np.maximum(p[:, 1] + .02, -.2 - p[:, 1]), 0) - .012 - .008 * np.cos(p[:, 1] * 120), rgb("#8f7a86"))
    for a in range(4):
        t = a * np.pi / 4 + .3; n = V(np.cos(t), 0, np.sin(t))
        s.add(np.hypot(R - .185, q @ n) - .019, rgb("#a9745a"), k=.012)
    s.add(np.hypot(R - .185, q[:, 1]) - .021, rgb("#b98060"), k=.012)
    for y in (.19, -.19): s.add(ball(q, V(0, y, 0), (.085, .045, .085)), rgb("#c79a5b"), k=.015)
    return s


def mushroom(p):  # nấm chóp đỏ, đốm sáng, viền khía
    a = np.arctan2(p[:, 2], p[:, 0]); r = np.hypot(p[:, 0], p[:, 2])
    s = Shape(p).add(chain(p, [((0, 0, 0), .1), ((.02, .2, 0), .065), ((0, .42, 0), .06)], .05), rgb("#f1d3b4"))
    y = p[:, 1] - .36; bell = .31 * np.clip(1 - y / .56, 0, 1) ** .62 + .016 * np.cos(a * 11) * smooth(.4, 0, y)
    cap = smax((r - bell) * .72, -(y - .05 * np.cos(r * 9)), .05)
    s.add(cap, rgb("#f2695f"), k=.02, soft=.01)
    s.paint(smooth(.25, .6, y) * .6, rgb("#ffa184")); s.paint(smooth(.09, .0, y) * (cap < .02) * .5, rgb("#c94a72"))
    for i in range(11):
        h, t = .08 + .037 * i, i * 2.4; c = .31 * (1 - h / .56) ** .62
        s.add(ball(p, V(np.cos(t) * c, .36 + h, np.sin(t) * c), .042 - .002 * i), rgb("#ffe6cf"), k=.012, soft=.005)
    return s


def paint_flat(v, n, c, f): return v, n, np.clip(c, 0, 1), np.asarray(f)


def grass(seed, count, tall, colors):
    """Bụi cỏ: mỗi lá là một dải cong, gốc tối ngọn sáng."""
    r = np.random.default_rng(seed); V_, N_, C_, F_ = [], [], [], []
    for i in range(count):
        a, h, w, lean = r.uniform(0, 6.3), tall * r.uniform(.55, 1), r.uniform(.035, .055), r.uniform(.25, .75)
        o, out, side = V(*(r.uniform(-.12, .12, 2)), 0)[[0, 2, 1]], V(np.cos(a), 0, np.sin(a)), V(-np.sin(a), 0, np.cos(a))
        base = len(V_); tone = r.uniform(0, 1)
        for j in range(6):
            t = j / 5; m = o + out * lean * h * t ** 2 + V(0, h * (t - .28 * lean * t ** 3), 0)
            for e in (-1, 1):
                V_.append(m + side * e * w * (1 - t) ** .6 * (.6 + t)); N_.append(V(0, .8, 0) + out * -.3 + side * e * .45)
                C_.append((colors[0] * (1 - t) + (colors[1] * (1 - tone) + colors[2] * tone) * t) * (1.12 if e > 0 else .88))
            if j: k = base + 2 * j; F_ += [(k - 2, k - 1, k), (k - 1, k + 1, k)]
    N_ = np.array(N_); return paint_flat(np.array(V_), N_ / length(N_)[:, None], np.array(C_), F_)


def leaf(V_, N_, C_, F_, o, along, side, up, L, w, n, c):  # một lá tròn đầu, hơi gập
    b = len(V_)
    for t, e, m in ((0, 0, .86), (.32, 1, 1.04), (.68, .92, 1.08), (1, 0, 1.06), (.68, -.92, .98), (.32, -1, .94)):
        V_.append(o + along * L * t + side * w * e + up * .16 * w * abs(e)); N_.append(n); C_.append(c * m)
    F_ += [(b, b + 1, b + 5), (b + 1, b + 4, b + 5), (b + 1, b + 2, b + 4), (b + 2, b + 3, b + 4)]


def bush():
    """Bụi cây tròn: lõi cầu, ngoài phủ lá xếp như vảy. Trên vàng chanh, dưới ngả xanh ngọc."""
    r = np.random.default_rng(8); V_, N_, C_, F_ = [], [], [], []
    low, mid, high = rgb("#4fae76"), rgb("#9fd64c"), rgb("#f3ec62")
    tone = lambda y: low * (1 - 2 * y) + mid * 2 * y if y < .5 else mid * (2 - 2 * y) + high * (2 * y - 1)
    for i in range(14):
        for j in range(20):
            a, h = j * np.pi / 10, np.pi * i / 13; d = V(np.sin(h) * np.cos(a), np.cos(h), np.sin(h) * np.sin(a))
            V_.append(d * .44 * V(1, .9, 1) + V(0, .4, 0)); N_.append(d); C_.append(tone(np.clip(d[1] * .4 + .35, 0, 1)) * .86)
            if i: k, m = i * 20 + j, i * 20 + (j + 1) % 20; F_ += [(k - 20, m - 20, k), (m - 20, m, k)]
    count = 330
    for i in range(count):
        y = 1 - 1.75 * (i + .5) / count; a = i * 2.39996; q = np.sqrt(max(1 - y * y, 0)); d = V(q * np.cos(a), y, q * np.sin(a))
        down = V(0, -1, 0) + d * y + r.normal(size=3) * .28; down -= d * (down @ d); down /= np.linalg.norm(down)
        side = np.cross(down, d); n = d + r.normal(size=3) * .12
        leaf(V_, N_, C_, F_, d * V(.46, .42, .46) + V(0, .4, 0), down * .86 + d * .5, side, d, r.uniform(.11, .15), r.uniform(.042, .054), n / np.linalg.norm(n), tone(np.clip(y * .42 + .5 + r.uniform(-.12, .12), 0, 1)))
    return paint_flat(np.array(V_), np.array(N_), np.array(C_), F_)


def flowers():
    r = np.random.default_rng(4); V_, N_, C_, F_ = [], [], [], []
    up = V(0, 1, 0)
    for i in range(6):
        x, z = r.uniform(-.38, .38, 2); h = r.uniform(.2, .42); top = V(x * 1.15, h, z * 1.15); tilt = V(*r.normal(0, .25, 3)) + up; tilt /= np.linalg.norm(tilt)
        leaf(V_, N_, C_, F_, V(x, 0, z), (top - V(x, 0, z)) / h, V(1, 0, 0), V(0, 0, 1), h, .014, up, rgb("#7fc455"))
        u = np.cross(tilt, V(0, 0, 1)); u /= np.linalg.norm(u); w = np.cross(tilt, u)
        color = [rgb("#6f9df5"), rgb("#8f8cf5"), rgb("#ffffff")][i % 3]
        for k in range(5):
            a = k * 1.2566; o = u * np.cos(a) + w * np.sin(a)
            leaf(V_, N_, C_, F_, top, o + tilt * .25, np.cross(tilt, o), tilt, .1, .044, tilt, color)
        leaf(V_, N_, C_, F_, top - u * .03 + tilt * .025, u, w, tilt, .06, .032, tilt, rgb("#ffd34f"))
    return paint_flat(np.array(V_), np.array(N_), np.array(C_), F_)


def leaves(seed, count, colors):
    """Tán lá: các lá gập đôi toả quanh một khối tròn dẹt; bên trong tối, bên ngoài sáng."""
    r = np.random.default_rng(seed); V_, N_, C_, F_ = [], [], [], []
    for i in range(count):
        d = r.normal(size=3); d /= np.linalg.norm(d); rad = r.uniform(.35, 1) ** .6
        o = d * rad * V(.5, .34, .5)
        dir_ = d * V(1, .4, 1) + r.normal(size=3) * .45 + V(0, -.35, 0); dir_ /= np.linalg.norm(dir_)
        side = np.cross(dir_, V(0, 1, 0) + r.normal(size=3) * .35); side /= np.linalg.norm(side); up = np.cross(side, dir_)
        L, w = r.uniform(.15, .21), r.uniform(.05, .068)
        n = d * .9 + V(0, .5, 0) + up * .2; n /= np.linalg.norm(n)
        lit = np.clip((rad - .5) * .9 + d[1] * .6 + r.uniform(-.12, .2), 0, 1)
        c = colors[0] * (1 - 2 * lit) + colors[1] * 2 * lit if lit < .5 else colors[1] * (2 - 2 * lit) + colors[2] * (2 * lit - 1)
        leaf(V_, N_, C_, F_, o, dir_, side, up, L, w, n, c)
    return paint_flat(np.array(V_), np.array(N_), np.array(C_), F_)


def island(kind):
    """Mặt đất tròn bán kính 1 (nằm ngang), rìa đá tụt xuống. kind: 'clearing' cho màn chơi, 'home' cho trang chủ."""
    rings, spokes = 58, 150
    r = np.linspace(0, 1, rings) ** .85; a = np.arange(spokes) * 2 * np.pi / spokes
    R, A = np.meshgrid(r, a, indexing="ij"); q = np.stack([(R * np.cos(A)).ravel(), np.zeros(R.size), (R * np.sin(A)).ravel()], -1)
    def height(q):
        rr = np.hypot(q[:, 0], q[:, 2]) + .045 * noise(q, 7, 41)
        mid = smooth(.45, .75, rr) if kind == "clearing" else smooth(.05, .3, np.abs(q[:, 2]) * .6 + np.abs(q[:, 0]) * .25)
        return mid * (.022 * noise(q, 9, 5) + .008 * noise(q, 27, 6) + .012) - .5 * smooth(.86, 1.04, rr) ** 1.5
    y = height(q); v = q + V(0, 1, 0) * y[:, None]; e = 4e-3
    n = np.stack([height(q - V(e, 0, 0)) - height(q + V(e, 0, 0)), np.full(len(q), 2 * e), height(q - V(0, 0, e)) - height(q + V(0, 0, e))], -1); n /= length(n)[:, None]
    f = []
    for i in range(rings - 1):
        for j in range(spokes):
            k = (j + 1) % spokes; A_, B, C, D = i * spokes + j, i * spokes + k, (i + 1) * spokes + j, (i + 1) * spokes + k
            f += [(A_, B, C), (B, D, C)]
    rr = np.hypot(q[:, 0], q[:, 2]); c = np.broadcast_to(rgb("#d9a873"), v.shape).copy()
    mix = lambda m, col: c.__setitem__(slice(None), c * (1 - np.clip(m, 0, 1)[:, None]) + rgb(col) * np.clip(m, 0, 1)[:, None])
    mix(smooth(-.1, .5, noise(q, 16, 8)) * .55, "#ecc48d"); mix(smooth(.15, .6, noise(q, 24, 9)) * .5, "#c48f68")
    edge = rr if kind == "clearing" else .42 + np.abs(q[:, 2] + .06) * .7 + .15 * np.abs(q[:, 0])
    m = smooth(.6, .72, edge + .07 * noise(q, 12, 10) + .03 * noise(q, 31, 12)) 
    mix(m, "#8fcb4e"); mix(m * smooth(-.1, .5, noise(q, 19, 11)) * .7, "#c9e25a"); mix(m * smooth(.1, .5, noise(q, 11, 13)) * .6, "#5fb466")
    mix(smooth(-.05, -.13, y), "#c9a183"); mix(smooth(-.2, -.45, y), "#9a86c0")
    return paint_flat(v, n, c, f)


def pad(p):  # bệ xuất phát, mũi tên chỉ +Z
    r = np.hypot(p[:, 0], p[:, 2])
    s = Shape(p).add(smax(r - .43, np.abs(p[:, 1] - .03) - .035, .02), rgb("#6fcfc4"))
    s.cut(np.hypot(r - .335, p[:, 1] - .07) - .014, .01, rgb("#3fa39c"), .012)
    head_ = np.maximum(np.abs(p[:, 0]) * .72 + (p[:, 2] - .24) * .7, -(p[:, 2] - .02))
    shaft = np.maximum(np.abs(p[:, 0]) - .075, np.abs(p[:, 2] + .09) - .13)
    arrow = smax(np.minimum(head_, shaft), np.abs(p[:, 1] - .06) - .03, .015)
    return s.add(arrow, rgb("#fff0c9"), k=.006, soft=.004)


def shrine(p):  # bệ của ngôi sao đích
    r, a = np.hypot(p[:, 0], p[:, 2]), np.arctan2(p[:, 2], p[:, 0])
    s = Shape(p).add(smax(r - .41 - .012 * np.cos(a * 8), np.abs(p[:, 1] - .035) - .045, .025), rgb("#f0896a"))
    s.add(smax(r - .3, np.abs(p[:, 1] - .1) - .05, .03), rgb("#f2a04c"), k=.012)
    s.cut(np.hypot(r - .22, p[:, 1] - .15) - .018, .012, rgb("#d9684f"), .012)
    for i in range(6):
        t = i * np.pi / 3
        s.add(ball(p, V(np.cos(t) * .36, .085, np.sin(t) * .36), .036), rgb("#5fe0d6"), k=.008, soft=.004)
    return s


def star(p):  # tâm tại gốc, mặt nhìn +Z
    a = np.arctan2(p[:, 0], p[:, 1]); r = np.hypot(p[:, 0], p[:, 1])
    w = np.abs((a / (2 * np.pi / 5)) % 1 - .5) * 2  # 1 ở đỉnh cánh, 0 ở khe
    w = 1 - np.abs((a / (2 * np.pi / 5) + .5) % 1 - .5) * 2
    t = a - np.round(a / (2 * np.pi / 5)) * (2 * np.pi / 5)
    x, y = np.abs(r * np.sin(t)), r * np.cos(t)
    tip, notch = V(0, .36), .2 * V(np.sin(np.pi / 5), np.cos(np.pi / 5))
    e = notch - tip; nrm = V(-e[1], e[0]) / np.hypot(*e)
    d2 = (x - tip[0]) * nrm[0] + (y - tip[1]) * nrm[1]
    d = smax(d2 * .8 + np.abs(p[:, 2]) * .62, np.abs(p[:, 2]) - .13, .02) - .02
    s = Shape(p).add(d, rgb("#ffc23d"))
    s.paint(smooth(.05, .36, r) * .6, rgb("#ff9d2e"))
    s.paint(smooth(.2, 0, r) * .7, rgb("#fff0a8"))
    return s


def crystal(p):
    s = None
    for i, (x, z, h, r, lx, lz) in enumerate(((0, 0, .62, .13, .05, 0), (.15, .05, .4, .09, .28, .1), (-.13, .07, .34, .08, -.3, .12), (.0, -.14, .3, .075, 0, -.3))):
        y = p[:, 1]; q0, q1 = p[:, 0] - x - lx * y, p[:, 2] - z - lz * y
        side = np.max([q0 * np.cos(k * np.pi / 3 + i) + q1 * np.sin(k * np.pi / 3 + i) for k in range(6)], 0)
        d = np.maximum(side - r * (.75 + .5 * np.minimum(y / h, .7)), (side * 1.25 + (y - h)) * .62)
        col = rgb("#9a86f0") + (rgb("#ffc4e2") - rgb("#9a86f0")) * smooth(0, h, y)[:, None]
        if s is None: s = Shape(p).add(smax(d, -y, .01), col)
        else: s.add(smax(d, -y, .01), col, k=.008, soft=.004)
    return s


def kit():
    m = lambda fn, lo, hi, step, tris, **k: mesh(fn, lo, hi, step, tris, **k)
    z = V(0, 0, 0)
    write_glb(OUT / "kit.glb", [
        ("Rock1", None, z, rock(4, .66)), ("Rock2", None, z, rock(11, .78)), ("Rock3", None, z, rock(23, .6)), ("Boulder", None, z, rock(31, .7, .35)),
        ("TileA", None, z, tile("#fbeccb", 1)), ("TileB", None, z, tile("#ecd3a4", 7)),
        ("Pad", None, z, m(pad, (-.46, -.03, -.46), (.46, .12, .46), .013, 1400)),
        ("Shrine", None, z, m(shrine, (-.45, -.03, -.45), (.45, .19, .45), .014, 1600)),
        ("Star", None, z, m(star, (-.42, -.38, -.18), (.42, .42, .18), .013, 900, ao=.4)),
        ("Crystal", None, z, m(crystal, (-.35, -.03, -.35), (.4, .68, .3), .013, 700)),
        ("Root", None, z, m(root, (-1.1, -.2, -.3), (1.1, .36, .5), .017, 2600)), ("Stump", None, z, m(stump, (-.7, -.08, -.7), (.7, .47, .7), .017, 2200)),
        ("Post", None, z, m(post, (-.3, -.08, -.18), (.52, 1.82, .18), .013, 1700)), ("Lantern", None, z, m(lantern, (-.23, -.67, -.23), (.23, .02, .23), .0095, 2200, ao=.4)),
        ("Mushroom", None, z, m(mushroom, (-.38, -.03, -.38), (.38, .98, .38), .014, 1500)),
        ("Grass", None, z, grass(3, 15, .62, [rgb("#4fa65a"), rgb("#a5d94f"), rgb("#e3ee6a")])), ("Fern", None, z, grass(9, 9, .95, [rgb("#3f9a72"), rgb("#7fcf7a"), rgb("#b9e27a")])),
        ("Leaves", None, z, leaves(5, 230, [rgb("#3f9f7c"), rgb("#9ad34e"), rgb("#ffe95e")])), ("Bush", None, z, bush()), ("Flower", None, z, flowers())])


def places():
    z = V(0, 0, 0)
    write_glb(OUT / "clearing.glb", [("Clearing", None, z, island("clearing"))])
    write_glb(OUT / "home.glb", [("Ground", None, z, island("home")), ("Tree", None, z, home_tree())])


# ---------- bản đồ đảo và vật phẩm ----------
def isle(p):
    """Đảo bay: mặt cỏ phẳng bán kính 1 ở Y = 0, đáy đá thuôn xuống, cỏ rủ quanh mép."""
    r, a = np.hypot(p[:, 0], p[:, 2]), np.arctan2(p[:, 2], p[:, 0])
    rim = .93 + .05 * np.sin(a * 3 + .6) + .03 * np.sin(a * 7)
    y = p[:, 1]
    cone = (r - rim * np.clip(1 + y / 1.05, 0, 1) ** .62 - .05 * noise(p, 7, 21)) * .6
    s = Shape(p).add(smax(cone, y + .06, .06), rgb("#b9a4d6"))
    s.paint((np.sin(y * 17 + 3 * noise(p, 4, 3)) * .5 + .5) * .5, rgb("#8f8cc8")); s.paint(smooth(-.45, -.95, y) * .5, rgb("#7c83c4"))
    drip = -.23 - .06 * np.sin(a * 11) - .03 * np.sin(a * 23 + 1)
    turf = smax((r - rim - .035) * .8, np.maximum(y - .025 * noise(p, 5, 9) * smooth(.4, .8, r), drip - y), .05)
    s.add(turf, rgb("#8fcb4e"), k=.03, soft=.01)
    top = (y > drip)
    s.paint(top * smooth(-.1, .5, noise(p * V(1, 0, 1), 6, 11)) * .7, rgb("#c9e25a")); s.paint(top * smooth(.15, .5, noise(p * V(1, 0, 1), 5, 13)) * .5, rgb("#5fb466"))
    return s


def gem(p):  # tinh thể phải nhặt: viên kim cương tròn trịa, tâm tại gốc
    a = np.arctan2(p[:, 2], p[:, 0]); r = np.hypot(p[:, 0], p[:, 2]); k = np.pi / 3
    q = r * np.cos(a - np.round(a / k) * k); y = p[:, 1]
    d = smax(smax(q * .84 + y * .54 - .235, q * .8 - y * .6 - .235, .012), y - .19, .012) - .012
    facet = np.cos(np.round(a / k) * 2.3) * .5 + .5
    s = Shape(p).add(d, rgb("#3fd6cf"))
    s.paint(facet * .55, rgb("#8ff7ee")); s.paint(smooth(.0, -.3, y) * .5, rgb("#3a9fe0")); s.paint(smooth(.15, .19, y) * .8, rgb("#e6fffb"))
    return s


def wall(p):  # pha lê chặn đường: cụm tinh thể hồng kín cả ô
    s = None
    for i, (x, z, h, r, lx, lz) in enumerate(((0, .02, .78, .19, .03, 0), (.24, .1, .5, .14, .22, .1), (-.24, .08, .56, .15, -.2, .08), (.1, -.23, .46, .14, .1, -.2), (-.16, -.22, .4, .13, -.14, -.22), (.02, .28, .36, .12, 0, .24))):
        y = p[:, 1]; q0, q1 = p[:, 0] - x - lx * y, p[:, 2] - z - lz * y
        side = np.max([q0 * np.cos(k * np.pi / 3 + i) + q1 * np.sin(k * np.pi / 3 + i) for k in range(6)], 0)
        d = smax(smax(side - r, (side + (y - h)) * .75, .01), -y, .01)
        c = rgb("#ff9ccb") + (rgb("#c58bff") - rgb("#ff9ccb")) * (.35 * (i % 3))
        s = Shape(p).add(d, c) if s is None else s.add(d, c, k=.012, soft=.006)
    s.paint(smooth(.25, .8, p[:, 1]) * .75, rgb("#fff0fa")); s.paint(smooth(.16, 0, p[:, 1]) * .55, rgb("#8f6ad6"))
    return s


def stone(p):  # phiến đá đánh dấu màn trên bản đồ
    r, a = np.hypot(p[:, 0], p[:, 2]), np.arctan2(p[:, 2], p[:, 0])
    s = Shape(p).add(smax(r - .42 - .02 * np.sin(a * 3 + 1), np.abs(p[:, 1] - .03) - .07, .05), rgb("#fbeccd"))
    return s.paint(smooth(.33, .4, r) * .5, rgb("#d9bd9a"))


def snail(p):  # ốc sên trang trí, đầu nhìn +X
    s = Shape(p).add(chain(p, [((-.5, .05, 0), .03), ((-.2, .09, 0), .1), ((.2, .1, 0), .12), ((.4, .24, 0), .11), ((.44, .36, 0), .12)], .05), rgb("#ffd694"))
    m = p.copy(); m[:, 2] = np.abs(m[:, 2])
    s.add(stick(m, (.44, .42, .05), (.52, .62, .12), .024, .02), rgb("#ffd694"), k=.02); s.add(ball(m, V(.525, .65, .125), .045), rgb("#ffffff"), k=.005, soft=.004); s.add(ball(m, V(.56, .66, .135), .026), INK, k=.002, soft=.003)
    c = p - V(-.06, .43, 0); rr, a = np.hypot(c[:, 0], c[:, 1]), np.arctan2(c[:, 1], c[:, 0])
    d = ball(p, V(-.06, .43, 0), (.33, .33, .21))
    turn_ = np.abs((rr / .11 - a / (2 * np.pi)) % 1 - .5)
    s.add(d + .012 * smooth(.2, 0, turn_), rgb("#ffab4a"), k=.02, soft=.01)
    s.paint((d < .02) * smooth(.2, .06, turn_) * (s.d > d - .01) * .8, rgb("#dd6f38"))
    return s


def world():
    O = V(0, 0, 0)
    write_glb(OUT / "world.glb", [
        ("Isle", None, O, mesh(isle, (-1.12, -1.15, -1.12), (1.12, .1, 1.12), .034, 5200)),
        ("Gem", None, O, mesh(gem, (-.32, -.42, -.32), (.32, .24, .32), .011, 700, ao=.2, edge=1.5)),
        ("Wall", None, O, mesh(wall, (-.5, -.02, -.5), (.5, .84, .5), .015, 1500, edge=1.4)),
        ("Stone", None, O, mesh(stone, (-.5, -.08, -.5), (.5, .14, .5), .018, 500)),
        ("Snail", None, O, mesh(snail, (-.58, -.03, -.3), (.62, .82, .3), .014, 3200)),
    ])


if __name__ == "__main__":
    from concurrent.futures import ProcessPoolExecutor
    jobs = {"dragon": dragon, "kit": kit, "places": places, "world": world}  # gõ thêm tên để chỉ dựng phần đó
    with ProcessPoolExecutor(3) as pool:
        for job in [pool.submit(jobs[name]) for name in sys.argv[1:] or jobs]: job.result()
