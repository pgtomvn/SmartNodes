"""Vẽ các tấm 2D của SmartNodes bằng nét cọ: kết cấu cọ, nền vũ trụ, mắt rồng và icon.

Chạy:  pip install numpy scipy pillow && node tools/art/render.mjs && python tools/art/brush.py
render.mjs dựng bản phác (SVG, chữ) thành ảnh trong thư mục tạm; file này tô lại rồi ghi vào assets/.
"""
import os, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates, zoom

ROOT = Path(__file__).resolve().parents[2]
SKETCH = Path(os.environ.get("ART_TMP") or Path(tempfile.gettempdir()) / "smartnodes-art")
rng = np.random.default_rng(12)


def stamp(size, length_, bristles=7):
    """Một nét cọ nằm ngang: thân đặc, hai đầu tưa, có vệt lông cọ. Trả về (độ phủ, độ sáng lông cọ)."""
    h, w = size, int(size * length_)
    y, x = np.mgrid[-1:1:h * 1j, -1:1:w * 1j]
    rows = gaussian_filter(rng.normal(size=h), max(h / bristles / 3, .6)); rows /= np.abs(rows).max() + 1e-6
    ragged = gaussian_filter(rng.normal(size=h), max(h / 14, .5)); ragged /= np.abs(ragged).max() + 1e-6
    end = np.clip((1 - np.abs(x) - .12 - .12 * ragged[:, None]) * 7, 0, 1)
    body = np.clip((1 - np.abs(y) ** 2.4) * 3, 0, 1)
    dry = np.clip(1.15 + rows[:, None] * .7 - np.clip(x, 0, 1) * .55, 0, 1)
    return end * body * dry, np.repeat(rows[:, None], w, 1)


STAMPS = {}
def turned(size, length_, angle, i):
    key = (size, length_, round(angle / 7.5) * 7.5 % 360, i)
    if key not in STAMPS:
        a, b = stamp(size, length_)
        rot = lambda m: np.asarray(Image.fromarray(m.astype(np.float32)).rotate(key[2], expand=True, resample=Image.BILINEAR))
        STAMPS[key] = rot(a), rot(b)
    return STAMPS[key]


def layer(canvas, source, size, spacing, angle, opacity=.9, length_=3.5, jitter=.04, wrap=False, mask=None, relief=.05):
    H, W, C = canvas.shape
    ys, xs = np.mgrid[0:H:spacing, 0:W:spacing]
    pts = np.stack([ys.ravel(), xs.ravel()], 1) + rng.uniform(-spacing / 2, spacing / 2, (ys.size, 2))
    for y, x in pts[rng.permutation(len(pts))]:
        iy, ix = int(np.clip(y, 0, H - 1)), int(np.clip(x, 0, W - 1))
        if mask is not None and rng.random() > mask[iy, ix]: continue
        a, b = turned(size, length_, np.degrees(angle[iy, ix]) + rng.normal(0, 9), rng.integers(4))
        color = source[iy, ix] + rng.normal(0, jitter) + rng.normal(0, jitter * .5, C)
        h, w = a.shape
        rows, cols = np.arange(h) + iy - h // 2, np.arange(w) + ix - w // 2
        if wrap: rows, cols = rows % H, cols % W; ok = slice(None), slice(None)
        else: ok = (rows >= 0) & (rows < H), (cols >= 0) & (cols < W); rows, cols = rows[ok[0]], cols[ok[1]]
        if not len(rows) or not len(cols): continue
        al, br = a[ok[0]][:, ok[1]][..., None] * opacity, b[ok[0]][:, ok[1]][..., None]
        at = np.ix_(rows, cols)
        canvas[at] = canvas[at] * (1 - al) + (color + br * relief) * al


def flow(H, W, scale, seed, base=0.0, amount=1.0):
    r = np.random.default_rng(seed)
    n = zoom(r.normal(size=(int(H / scale) + 4, int(W / scale) + 4)), scale, order=3)[:H, :W]
    return base + n / n.std() * amount


def save(a, path, quality=82):
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8)).save(path, quality=quality, method=6)
    print(path.relative_to(ROOT), path.stat().st_size // 1024, "KB")


def brush_texture():
    N, out = 512, []
    tile = lambda s: gaussian_filter(rng.normal(size=(N, N)), s, mode="wrap")
    for size, space, len_, blur, relief in ((46, 17, 3.2, 26, .1), (15, 7, 5, 9, .3), (120, 40, 1.8, 60, .03)):
        src = tile(blur); src = (src / src.std() * .19 + .5)[..., None]
        ang = tile(60); ang = ang / ang.std() * .5 + .5
        c = np.full((N, N, 1), .5)
        for _ in range(2): layer(c, src, size, space, ang, .85, len_, .07, wrap=True, relief=relief)
        c = c[..., 0]; out.append(np.clip((c - c.mean()) / c.std() * .17 + .5, 0, 1))
    save(np.stack(out, -1), ROOT / "assets/textures/brush.webp", 80)


def load(path): return np.asarray(Image.open(path).convert("RGBA")).astype(float) / 255


# Mỗi chương một giờ trong ngày: cùng bản phác, đổi màu theo độ sáng rồi tô lại từ đầu.
# (màu chỗ tối, chỗ vừa, chỗ sáng, mức giữ màu gốc)
SKIES = {
    "sunset": ((.90, .50, .46), (1, .74, .50), (1, .95, .74), .16),
    "dusk": ((.47, .43, .76), (.80, .64, .90), (1, .87, .82), .16),
    "night": ((.23, .31, .64), (.44, .54, .90), (.84, .90, 1), .16),
}


def sky(name):
    low, mid, high, keep = SKIES[name]
    src = load(SKETCH / "space.png")[..., :3]
    t = src.mean(-1, keepdims=True); a, b = np.percentile(t, (3, 97)); t = np.clip((t - a) / (b - a), 0, 1)
    low, mid, high = (np.array(c) for c in (low, mid, high))
    ramp = np.where(t < .5, low + (mid - low) * t * 2, mid + (high - mid) * (t * 2 - 1))
    src = ramp * (1 - keep) + src * keep * np.array([1, .96, 1.02])
    backdrop(src, name, stars=name == "night")


def backdrop(src=None, name="space", stars=False):
    if src is None: src = load(SKETCH / "space.png")[..., :3]
    H, W, _ = src.shape
    lum = gaussian_filter(src.mean(-1), 5)
    gy, gx = np.gradient(lum); mag = np.hypot(gx, gy)
    swirl = flow(H, W, 240, 5, .35, .7)
    along = np.arctan2(gx, gy)  # vuông góc với hướng đổi sáng: nét cọ men theo hình
    w = np.clip(mag / .006, 0, 1)
    ang = np.arctan2(np.sin(2 * swirl) * (1 - w) + np.sin(2 * along) * w, np.cos(2 * swirl) * (1 - w) + np.cos(2 * along) * w) / 2
    # Mảng màu loang trước khi tô, để bầu trời có nóng có lạnh.
    warm = .6 * (flow(H, W, 260, 8, 0, 1)[..., None] * np.array([.030, .004, .018]) + flow(H, W, 180, 9, 0, 1)[..., None] * np.array([-.012, .016, .03]))
    s0 = gaussian_filter(src, (12, 12, 0)) + warm
    c = s0.copy()
    layer(c, s0, 84, 34, ang, .6, 3, .012, relief=.008)
    s1 = gaussian_filter(src, (4, 4, 0)) + warm * .8
    layer(c, s1, 34, 16, ang, .55, 3.4, .012, relief=.012)
    detail = np.clip(gaussian_filter(np.abs(src - gaussian_filter(src, (9, 9, 0))).sum(-1), 3) / .02, 0, 1)
    layer(c, gaussian_filter(src, (1.2, 1.2, 0)) + warm * .4, 16, 7, ang, .8, 3, .012, mask=.05 + .95 * detail, relief=.022)
    fine = np.clip(gaussian_filter(np.abs(src - gaussian_filter(src, (4, 4, 0))).sum(-1), 1.5) / .05, 0, 1)
    layer(c, src, 7, 3.4, ang, .9, 2.4, .015, mask=fine * .95, relief=.04)
    dots = load(SKETCH / "stars.png")
    a = dots[..., 3:] * .95
    c = c * (1 - a) + dots[..., :3] * a
    if stars:  # đêm: rắc thêm sao nhỏ ở nửa trên
        yy, xx = np.mgrid[0:H, 0:W]
        for _ in range(130):
            y, x, r = rng.uniform(0, H * .55), rng.uniform(0, W), rng.choice([1.4, 2, 2.8])
            box = slice(max(0, int(y) - 9), int(y) + 9), slice(max(0, int(x) - 9), int(x) + 9)
            m = np.exp(-((yy[box] - y) ** 2 + (xx[box] - x) ** 2) / r ** 2)[..., None] * rng.uniform(.5, 1)
            c[box] = c[box] * (1 - m) + np.array([1, .98, .86]) * m
    save(c, ROOT / ("assets/ui/space.webp" if name == "space" else f"assets/ui/sky/{name}.webp"), 80)


def puffy(img, depth, grain, tint=(1, .97, .86), gloss=.2, rough=.4):
    """Biến hình phẳng thành hình nặn được tô cọ: sáng trên trái, mép dưới tối, có vệt bóng."""
    H, W, _ = img.shape
    a, rgb = img[..., 3], img[..., :3]
    # Mỗi mảng màu phồng riêng: ranh giới là chỗ màu đổi đột ngột.
    edge = sum(np.hypot(*np.gradient(gaussian_filter(rgb[..., i] * a, .7))) for i in range(3)) > .12
    dist = distance_transform_edt((a > .5) & ~edge)
    hgt = gaussian_filter(np.sqrt(np.clip(dist / depth, 0, 1)), depth * .16)
    gy, gx = np.gradient(hgt * depth)
    n = np.stack([-gx, -gy, np.full_like(gx, .75)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    d = (n @ (np.array([-.5, -.72, .55]) / np.linalg.norm([-.5, -.72, .55])))
    g = np.clip(d + (grain - .5) * rough, 0, 1.2)
    ramp = np.clip((g - .28) / .5, 0, 1)[..., None]
    cold, light = np.array([.84, .86, .95]), np.array(tint) * 1.03
    c = rgb * (cold * (1 - ramp) + light * ramp) * (1 + (grain[..., None] - .5) * rough * .5)
    spec = np.clip((g - .93) / .12, 0, 1)[..., None] * gloss
    c = c + (np.array([1, .97, .85]) - c) * spec
    return np.concatenate([np.clip(c, 0, 1), a[..., None]], -1)


def grain_for(H, W, size):
    t = np.asarray(Image.open(ROOT / "assets/textures/brush.webp")).astype(float)[..., 1] / 255
    t = zoom(t, size, order=1, mode="grid-wrap")
    return np.tile(t, (H // t.shape[0] + 1, W // t.shape[1] + 1))[:H, :W]


def icons():
    for f in sorted(SKETCH.glob("icon-*.png")):
        im = load(f); g = grain_for(*im.shape[:2], .8)
        big = puffy(im, 15, g, rough=.12)
        small = Image.fromarray((big * 255).astype(np.uint8)).resize((144, 144), Image.LANCZOS)
        save(np.asarray(small) / 255, ROOT / f"assets/ui/icons/{f.stem[5:]}.webp", 84)


def blocks():
    for f in sorted(SKETCH.glob("block-*.png")):
        im = load(f); big = puffy(im, 17, grain_for(*im.shape[:2], .8), rough=.14, gloss=.26)
        small = Image.fromarray((big * 255).astype(np.uint8)).resize((216, 216), Image.LANCZOS)
        save(np.asarray(small) / 255, ROOT / f"assets/ui/blocks/{f.stem[6:]}.webp", 84)


def cuts():  # mảnh cắt lớn: gần như phẳng, chỉ hơi phồng ở mép
    for f in sorted(SKETCH.glob("cut-*.png")):
        im = load(f); H, W, _ = im.shape
        big = puffy(im, 16, grain_for(H, W, 1.1), rough=.13, gloss=.05)
        k = 1 if W < 700 else .75
        small = Image.fromarray((big * 255).astype(np.uint8)).resize((int(W * k), int(H * k)), Image.LANCZOS)
        save(np.asarray(small) / 255, ROOT / f"assets/ui/cut/{f.stem[4:]}.webp", 82)


def eye():
    N = 256; y, x = np.mgrid[-1:1:N * 1j, -1:1:N * 1j]
    r = np.hypot(x, y); g = grain_for(N, N, .7) - .5
    c = np.ones((N, N, 3)) * np.array([.99, .95, .88]) * (1 - .38 * np.clip(-y - .25, 0, 1))[..., None]
    def dab(m, col):
        nonlocal c; m = np.clip(m, 0, 1)[..., None]; c = c * (1 - m) + np.array(col) * m
    rr = np.hypot(x * 1.12, y * .92)
    dab((.84 - rr) * 22, (.13, .07, .24))
    t = np.clip((y + .6) / 1.2 + g * .5, 0, 1)[..., None]
    iris = np.array([.12, .3, .52]) * (1 - t) + np.array([.3, .92, .85]) * t
    m = np.clip((.74 - rr) * 16, 0, 1)[..., None]; c = c * (1 - m) + iris * m
    dab((.44 - np.hypot(x * 1.1, (y + .03) * .88)) * 14, (.1, .05, .2))
    dab((.235 - np.hypot(x + .27, (y + .34) * .85) + g * .05) * 16, (1, 1, .97))
    dab((.105 - np.hypot(x - .3, y - .32) + g * .04) * 16, (.85, 1, .97))
    dab((np.abs(x) * .22 - y - .8 + g * .1) * 10, (.2, .08, .26))
    save(c, ROOT / "assets/textures/eye.webp", 88)


def paper():
    """Giấy màu nước cho thẻ và nút: gần như phẳng, chỉ loang rất nhẹ. Lặp liền mạch."""
    N = 384
    soft = lambda sy, sx: (lambda a: a / a.std())(gaussian_filter(rng.normal(size=(N, N)), (sy, sx), mode="wrap"))
    c = np.full((N, N, 1), .5) + soft(36, 48)[..., None] * .03
    for _ in range(2): layer(c, c.copy(), 34, 17, 1.2 * soft(40, 60), .5, 2.8, .012, wrap=True, relief=.01)
    c = c + soft(.8, .8)[..., None] * .012
    save(np.repeat(c, 3, -1), ROOT / "assets/textures/paper.webp", 70)


if __name__ == "__main__":
    jobs = {"brush": brush_texture, "paper": paper, "eye": eye, "icons": icons, "backdrop": backdrop, "blocks": blocks, "cuts": cuts, **{name: lambda name=name: sky(name) for name in SKIES}}
    for name in sys.argv[1:] or jobs: jobs[name]()
