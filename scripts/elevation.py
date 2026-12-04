"""Build a real elevation grid for the same bbox used by extract.py, from the
open AWS Terrain Tiles (Terrarium encoding; SRTM/ALOS based), so the Bagua
hills and the Maoluo River valley keep their true relative shape."""
import io, json, math, sys, urllib.request
from PIL import Image

S, W, N, E = 23.884, 120.624, 23.966, 120.714
Z = 14
NX, NY = 180, 160  # ~50 m spacing
OUT = sys.argv[1] if len(sys.argv) > 1 else "src/data/elev.json"


def tile_xy(lon, lat):
    n = 2 ** Z
    x = (lon + 180) / 360 * n
    y = (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n
    return x, y


cache = {}


def tile(tx, ty):
    if (tx, ty) not in cache:
        url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{tx}/{ty}.png"
        with urllib.request.urlopen(url, timeout=30) as r:
            cache[(tx, ty)] = Image.open(io.BytesIO(r.read())).convert("RGB")
    return cache[(tx, ty)]


def elev_at(lon, lat):
    fx, fy = tile_xy(lon, lat)
    tx, ty = int(fx), int(fy)
    px, py = (fx - tx) * 256, (fy - ty) * 256
    # bilinear within tile (clamped at borders is fine at this scale)
    x0, y0 = min(int(px), 254), min(int(py), 254)
    ax, ay = px - x0, py - y0
    im = tile(tx, ty)

    def h(x, y):
        r, g, b = im.getpixel((x, y))
        return r * 256 + g + b / 256 - 32768

    return (h(x0, y0) * (1 - ax) * (1 - ay) + h(x0 + 1, y0) * ax * (1 - ay)
            + h(x0, y0 + 1) * (1 - ax) * ay + h(x0 + 1, y0 + 1) * ax * ay)


vals = []
for j in range(NY):
    lat = N - (N - S) * j / (NY - 1)
    for i in range(NX):
        lon = W + (E - W) * i / (NX - 1)
        vals.append(round(elev_at(lon, lat), 1))

json.dump({"nx": NX, "ny": NY, "bbox": [S, W, N, E], "h": vals}, open(OUT, "w"), separators=(",", ":"))
print("tiles", len(cache), "min", min(vals), "max", max(vals), file=sys.stderr)
