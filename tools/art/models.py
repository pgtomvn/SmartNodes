"""Tạc rồng con của SmartNodes, ghi ra assets/models/dragon.glb.

Mỗi bộ phận là một trường khoảng cách (SDF) nên các khối nối liền nhau như đúc nhựa, mỗi vùng một màu phẳng.
Các đồ vật khác được dựng thẳng trong game, xem js/toyKit.js.

Chạy:  pip install numpy scipy scikit-image fast-simplification && python tools/art/models.py
Đơn vị: 1 = một ô lưới. Trục Y hướng lên, mặt trước nhìn về +Z, gốc toạ độ ở giữa đáy.
"""
import json, struct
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


def mesh(fn, lo, hi, step, tris):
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

    # Nhựa bóng thì mỗi vùng một màu phẳng. Màu gốc nào gần nhất thì lấy màu nhựa của nó.
    raw = fn(v).c
    tones = [(CORAL, "#ff6a3d"), (EMBER, "#ff6a3d"), (BELLY, "#fff0d6"), (TEAL, "#2ec4b6"), (HORN, "#ffffff"), (rgb("#a8465a"), "#8a2f3c")]
    near = np.argmin(np.stack([length(raw - t) for t, _ in tones], -1), -1)
    return v, n, np.stack([rgb(c) for _, c in tones])[near], f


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
    boxes = {"Body": ((-.32, .05, -.4), (.32, .82, .32), .0105, 3200), "Head": ((-.42, -.06, -.44), (.42, .78, .44), .011, 5200),
             "Tail": ((-.17, -.2, -.56), (.17, .37, .2), .0085, 1500), "Arm": ((-.1, -.26, -.1), (.14, .1, .14), .0065, 800),
             "Leg": ((-.13, -.24, -.14), (.14, .11, .23), .0075, 800), "Wing": ((-.06, -.16, -.16), (.52, .4, .06), .0065, 1200)}
    nodes = [("Dragon", None, V(0, 0, 0), None)]
    for name, fn in parts.items():
        lo, hi, step, tris = boxes.get(name) or boxes[name[:-1]]
        if name.endswith("R") and name != "Body": lo, hi = (-hi[0], lo[1], lo[2]), (-lo[0], hi[1], hi[2])
        parent = "Dragon" if name[:3] in ("Bod", "Leg") else "Body"
        nodes.append((name, parent, P[name], mesh(fn, lo, hi, step, tris)))
    nodes.append(("Smile", "Head", V(0, 0, 0), mesh(smile, (-.17, .07, .15), (.17, .25, .4), .0045, 1100)))
    write_glb(OUT / "dragon.glb", nodes)


if __name__ == "__main__":
    dragon()
