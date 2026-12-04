"""Fetch building footprints for the Nantou City bbox from Overture Maps
(OSM + Microsoft ML + Google Open Buildings conflated), because OSM alone only
maps a few hundred buildings here. Output local-metre polygons + height."""
import json, math, sys
import duckdb
from shapely import wkb
from shapely.geometry import box, Polygon

RELEASE = sys.argv[1] if len(sys.argv) > 1 else "2026-11-18.0"
OUT = sys.argv[2] if len(sys.argv) > 2 else "src/data/buildings.json"
S, W, N, E = 23.884, 120.624, 23.966, 120.714
LAT0, LON0 = (S + N) / 2, (W + E) / 2
KX = 111320.0 * math.cos(math.radians(LAT0))
KY = 110540.0

con = duckdb.connect()
con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';")
q = f"""
SELECT ST_AsWKB(geometry) AS g, height, num_floors, names.primary AS name, class,
       sources[1].dataset AS src
FROM read_parquet('s3://overturemaps-us-west-2/release/{RELEASE}/theme=buildings/type=building/*', hive_partitioning=1)
WHERE bbox.xmin < {E} AND bbox.xmax > {W} AND bbox.ymin < {N} AND bbox.ymax > {S}
"""
try:
    con.execute("INSTALL spatial; LOAD spatial;")
except Exception as e:
    print("spatial ext:", e, file=sys.stderr)
rows = con.execute(q).fetchall()
print("rows", len(rows), file=sys.stderr)

BB = box(W, S, E, N)
out, srcs = [], {}
for g, height, floors, name, cls, src in rows:
    geom = wkb.loads(bytes(g)).intersection(BB)
    polys = list(geom.geoms) if hasattr(geom, "geoms") else [geom]
    for p in polys:
        if not isinstance(p, Polygon) or p.is_empty:
            continue
        pts = [(round((x - LON0) * KX, 1), round(-(y - LAT0) * KY, 1)) for x, y in list(p.exterior.coords)[:-1]]
        lp = Polygon(pts).simplify(0.4)
        if lp.is_empty or lp.area < 6 or not isinstance(lp, Polygon):
            continue
        flat = [v for xy in list(lp.exterior.coords)[:-1] for v in xy]
        out.append([flat, int(floors or 0), round(float(height or 0), 1), name or "", cls or ""])
        srcs[src] = srcs.get(src, 0) + 1
json.dump(out, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
print("buildings", len(out), srcs, file=sys.stderr)
