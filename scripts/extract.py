"""Extract Nantou City (南投市區) features from a Geofabrik Taiwan .pbf into
compact JSON in local metres, so the 3D scene keeps true relative positions.

Coordinate system: origin at (LAT0, LON0); x = metres east, z = metres south
(Three.js convention: north is -z).
"""
import json, math, sys
import osmium
from shapely.geometry import Polygon, LineString, box, MultiPolygon
from shapely.ops import unary_union

PBF = sys.argv[1] if len(sys.argv) > 1 else "data/taiwan.pbf"
OUT = sys.argv[2] if len(sys.argv) > 2 else "src/data/osm.json"

# Bounding box: Nantou City core + Maoluo River + Bagua foothills (猴探井)
S, W, N, E = 23.884, 120.624, 23.966, 120.714
LAT0, LON0 = (S + N) / 2, (W + E) / 2
KX = 111320.0 * math.cos(math.radians(LAT0))
KY = 110540.0


def proj(lon, lat):
    return (round((lon - LON0) * KX, 1), round(-(lat - LAT0) * KY, 1))


def inside(lon, lat, pad=0.0):
    return (S - pad) <= lat <= (N + pad) and (W - pad) <= lon <= (E + pad)


BBOX = box(*proj(W, N), *proj(E, S))  # note z is flipped: minz is north

ROAD_W = {
    "motorway": 16, "trunk": 14, "primary": 13, "secondary": 11, "tertiary": 9,
    "unclassified": 7, "residential": 6, "living_street": 5, "service": 4.5,
    "motorway_link": 8, "trunk_link": 8, "primary_link": 8, "secondary_link": 7,
    "tertiary_link": 6, "track": 3.5, "footway": 2.5, "path": 2.2,
    "pedestrian": 4, "cycleway": 2.5, "steps": 2,
}
LANDUSE = {
    ("landuse", "farmland"): "farm", ("landuse", "orchard"): "orchard",
    ("landuse", "meadow"): "grass", ("landuse", "grass"): "grass",
    ("leisure", "park"): "park", ("leisure", "pitch"): "pitch",
    ("leisure", "stadium"): "pitch", ("leisure", "track"): "track",
    ("natural", "wood"): "forest", ("landuse", "forest"): "forest",
    ("natural", "scrub"): "forest", ("landuse", "cemetery"): "grass",
    ("natural", "grassland"): "grass", ("landuse", "recreation_ground"): "park",
    ("amenity", "school"): "school", ("amenity", "parking"): "parking",
    ("landuse", "industrial"): "industrial", ("landuse", "residential"): "residential",
    ("landuse", "commercial"): "commercial", ("landuse", "retail"): "commercial",
    ("natural", "sand"): "sand", ("natural", "shingle"): "sand",
}


def levels_of(tags):
    for k in ("building:levels", "levels"):
        v = tags.get(k)
        if v:
            try:
                return max(1, min(40, int(float(v.split(";")[0]))))
            except ValueError:
                pass
    return 0


def height_of(tags):
    v = tags.get("height")
    if v:
        try:
            return float(v.replace("m", "").strip())
        except ValueError:
            pass
    return 0.0


class H(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.buildings, self.water, self.land = [], [], []
        self.roads, self.rivers, self.pois = [], [], []

    # ---- closed ways & multipolygons -------------------------------------
    def area(self, a):
        t = a.tags
        kind = None
        if "building" in t or "building:part" in t:
            kind = "b"
        elif t.get("natural") == "water" or t.get("waterway") == "riverbank" or t.get("landuse") == "reservoir":
            kind = "w"
        else:
            for (k, v), name in LANDUSE.items():
                if t.get(k) == v:
                    kind = name
                    break
        if not kind:
            return
        try:
            polys = []
            for outer in a.outer_rings():
                pts = [(n.lon, n.lat) for n in outer]
                if not any(inside(lo, la, 0.002) for lo, la in pts):
                    continue
                ring = [proj(lo, la) for lo, la in pts]
                holes = [[proj(n.lon, n.lat) for n in inner] for inner in a.inner_rings(outer)]
                p = Polygon(ring, holes)
                if not p.is_valid:
                    p = p.buffer(0)
                polys.append(p)
        except osmium.InvalidLocationError:
            return
        for p in polys:
            p = p.intersection(BBOX)
            if p.is_empty:
                continue
            geoms = list(p.geoms) if hasattr(p, "geoms") else [p]
            for g in geoms:
                if not isinstance(g, Polygon) or g.area < 4:
                    continue
                if kind == "b":
                    self.buildings.append({
                        "p": g.simplify(0.4), "lv": levels_of(t), "h": height_of(t),
                        "n": t.get("name", ""), "t": t.get("building", ""),
                    })
                elif kind == "w":
                    self.water.append(g.simplify(1.0))
                else:
                    self.land.append((kind, g.simplify(1.0)))

    # ---- open ways --------------------------------------------------------
    def way(self, w):
        t = w.tags
        hw, ww = t.get("highway"), t.get("waterway")
        if hw not in ROAD_W and ww not in ("river", "stream", "canal", "drain", "ditch"):
            return
        try:
            nodes = [(n.ref, n.lon, n.lat) for n in w.nodes]
        except osmium.InvalidLocationError:
            return
        # keep consecutive runs of nodes inside bbox
        runs, cur = [], []
        for nd in nodes:
            if inside(nd[1], nd[2]):
                cur.append(nd)
            else:
                if len(cur) > 1:
                    runs.append(cur)
                cur = []
        if len(cur) > 1:
            runs.append(cur)
        for r in runs:
            if hw:
                self.roads.append({
                    "c": hw, "ids": [n[0] for n in r], "pts": [proj(n[1], n[2]) for n in r],
                    "name": t.get("name", ""), "oneway": t.get("oneway") == "yes",
                    "bridge": t.get("bridge") == "yes",
                })
            else:
                self.rivers.append({"c": ww, "name": t.get("name", ""),
                                    "pts": [proj(n[1], n[2]) for n in r]})

    def node(self, n):
        t = n.tags
        if "name" in t and inside(n.location.lon, n.location.lat) and (
            "amenity" in t or "tourism" in t or "historic" in t or "leisure" in t):
            self.pois.append({"n": t["name"], "p": proj(n.location.lon, n.location.lat),
                              "k": t.get("amenity") or t.get("tourism") or t.get("historic") or t.get("leisure")})


def ring(coords):
    c = list(coords)[:-1]
    return [v for xy in c for v in xy]


def main():
    h = H()
    h.apply_file(PBF, locations=True, idx="flex_mem")
    print("buildings", len(h.buildings), "roads", len(h.roads), "water", len(h.water),
          "land", len(h.land), "rivers", len(h.rivers), file=sys.stderr)

    # road graph: split at shared nodes
    use = {}
    for r in h.roads:
        for i, nid in enumerate(r["ids"]):
            use[nid] = use.get(nid, 0) + (1 if 0 < i < len(r["ids"]) - 1 else 2)
    node_index, nodes = {}, []

    def nidx(nid, xy):
        if nid not in node_index:
            node_index[nid] = len(nodes)
            nodes.append(list(xy))
        return node_index[nid]

    edges = []
    for r in h.roads:
        start = 0
        for i in range(1, len(r["ids"])):
            if i == len(r["ids"]) - 1 or use.get(r["ids"][i], 0) > 1:
                seg_pts = r["pts"][start:i + 1]
                a = nidx(r["ids"][start], seg_pts[0])
                b = nidx(r["ids"][i], seg_pts[-1])
                ls = LineString(seg_pts).simplify(0.6)
                mid = [v for xy in list(ls.coords)[1:-1] for v in xy]
                edges.append([a, b, r["c"], mid, 1 if r["oneway"] else 0,
                              1 if r["bridge"] else 0, r["name"]])
                start = i

    out = {
        "origin": [LAT0, LON0], "bbox": [S, W, N, E], "k": [KX, KY],
        "size": [round(BBOX.bounds[2] - BBOX.bounds[0]), round(BBOX.bounds[3] - BBOX.bounds[1])],
        "buildings": [[ring(b["p"].exterior.coords), b["lv"], b["h"], b["n"], b["t"]] for b in h.buildings],
        "water": [[ring(p.exterior.coords), [ring(i.coords) for i in p.interiors]] for p in h.water],
        "land": [[k, ring(p.exterior.coords)] for k, p in h.land],
        "rivers": [[r["c"], r["name"], [v for xy in LineString(r["pts"]).simplify(1.0).coords for v in xy]] for r in h.rivers],
        "nodes": nodes, "edges": edges, "roadWidth": ROAD_W, "pois": h.pois,
    }
    with open(OUT, "w") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("wrote", OUT, file=sys.stderr)


if __name__ == "__main__":
    main()
