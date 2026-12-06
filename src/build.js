// Scene construction: terrain, land texture, roads, buildings, trees, landmarks, clouds.
import * as THREE from 'three';
import {
  osm, elev, bld, H, X0, X1, Z0, Z1, WIDTH, DEPTH, ll2xz, rng, pointInPoly, polyArea, centroid,
  occMark, occGet, OCC_CELL, OCC_W, OCC_H, occ,
} from './geo.js';

export const uniforms = { uTime: { value: 0 }, uWind: { value: 0.35 }, uNight: { value: 0 } };

let _grad;
export function toonGradient() {
  if (_grad) return _grad;
  const d = new Uint8Array([152, 206, 255]);
  _grad = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  _grad.minFilter = _grad.magFilter = THREE.NearestFilter;
  _grad.needsUpdate = true;
  return _grad;
}
export function toon(params = {}) {
  return new THREE.MeshToonMaterial({ gradientMap: toonGradient(), ...params });
}

const C = (hex) => new THREE.Color(hex);

// ---------------------------------------------------------------------------
// Terrain + painted land-use texture
// ---------------------------------------------------------------------------
const LAND_COL = {
  residential: '#efe5cf', commercial: '#f6dccb', industrial: '#e6d9cb', school: '#f3e6c4',
  parking: '#dcd8d0', farm: '#cfe79a', orchard: '#a9d77f', grass: '#bfe596', park: '#93d67c',
  pitch: '#86cf6e', track: '#ec9f7d', forest: '#74c06a', sand: '#ece0bb',
};
const LAND_ORDER = ['residential', 'commercial', 'industrial', 'school', 'parking', 'farm', 'orchard',
  'grass', 'forest', 'park', 'pitch', 'track', 'sand'];
export const WATER_HEX = '#7cc8f0';

function paintLand() {
  const CW = 2048, CH = Math.round((CW * DEPTH) / WIDTH);
  const s = CW / WIDTH;
  const cv = document.createElement('canvas');
  cv.width = CW; cv.height = CH;
  const g = cv.getContext('2d');

  // base: lowland grass -> deeper hill green, from the real DEM
  const small = document.createElement('canvas');
  small.width = elev.nx; small.height = elev.ny;
  const sg = small.getContext('2d');
  const img = sg.createImageData(elev.nx, elev.ny);
  const lo = C('#c3e6a0'), hi = C('#86c878'), tmp = new THREE.Color();
  const hmin = Math.min(...elev.h), hmax = Math.max(...elev.h);
  for (let i = 0; i < elev.h.length; i++) {
    const t = Math.min(1, Math.max(0, (elev.h[i] - hmin - 25) / (hmax - hmin - 60)));
    tmp.copy(lo).lerp(hi, Math.pow(t, 0.7));
    img.data[i * 4] = tmp.r * 255; img.data[i * 4 + 1] = tmp.g * 255; img.data[i * 4 + 2] = tmp.b * 255; img.data[i * 4 + 3] = 255;
  }
  sg.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true;
  g.drawImage(small, 0, 0, CW, CH);

  const P = (x, z) => [(x - X0) * s, (z - Z0) * s];
  const pathFlat = (flat) => {
    for (let i = 0; i < flat.length; i += 2) {
      const [px, py] = P(flat[i], flat[i + 1]);
      i === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
    }
    g.closePath();
  };

  // farm stripes pattern (rice paddies)
  const pc = document.createElement('canvas'); pc.width = pc.height = 16;
  const pg = pc.getContext('2d');
  pg.fillStyle = LAND_COL.farm; pg.fillRect(0, 0, 16, 16);
  pg.fillStyle = '#bfdf88'; pg.fillRect(0, 0, 16, 4); pg.fillRect(0, 8, 16, 2);
  const farmPattern = g.createPattern(pc, 'repeat');

  for (const kind of LAND_ORDER) {
    for (const [k, flat] of osm.land) {
      if (k !== kind) continue;
      g.beginPath(); pathFlat(flat);
      g.fillStyle = kind === 'farm' ? farmPattern : LAND_COL[kind];
      g.fill();
      if (kind === 'park' || kind === 'pitch' || kind === 'school') {
        g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2; g.stroke();
      }
    }
  }

  // rivers & streams (Maoluo River gets a pebbly riverbed)
  g.lineCap = 'round'; g.lineJoin = 'round';
  const RW = { river: 46, stream: 7, canal: 7, drain: 4, ditch: 3 };
  const strokeLine = (flat) => {
    g.beginPath();
    for (let i = 0; i < flat.length; i += 2) {
      const [px, py] = P(flat[i], flat[i + 1]);
      i === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
    }
    g.stroke();
  };
  for (const [c, , flat] of osm.rivers) if (c === 'river') { g.strokeStyle = '#e9dfc4'; g.lineWidth = 120 * s; strokeLine(flat); }
  for (const [c, , flat] of osm.rivers) if (c === 'river') { g.strokeStyle = '#a7dcef'; g.lineWidth = (RW.river + 14) * s; strokeLine(flat); }
  for (const [c, , flat] of osm.rivers) { g.strokeStyle = WATER_HEX; g.lineWidth = Math.max(2, RW[c] * s); strokeLine(flat); }
  for (const [outer, holes] of osm.water) {
    g.beginPath(); pathFlat(outer); for (const h of holes) pathFlat(h);
    g.fillStyle = WATER_HEX; g.fill('evenodd');
    g.strokeStyle = '#bfe8f7'; g.lineWidth = 3; g.stroke();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildTerrain() {
  const segX = elev.nx - 1, segZ = elev.ny - 1;
  const geo = new THREE.PlaneGeometry(WIDTH, DEPTH, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  geo.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, H(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();

  const mat = toon({ map: paintLand() });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uniforms.uTime;
    sh.vertexShader = 'varying vec3 vWPos;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform float uTime;\nvarying vec3 vWPos;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      {
        vec3 c = diffuseColor.rgb;
        float isW = step(0.6, c.b) * step(c.r, 0.35) * step(0.4, c.g) * step(c.g, 0.72);
        float w1 = sin(vWPos.x * 0.11 + uTime * 1.3 + sin(vWPos.z * 0.05) * 2.0);
        float w2 = sin(vWPos.z * 0.13 - uTime * 1.0 + sin(vWPos.x * 0.045) * 2.0);
        float sp = smoothstep(0.90, 0.99, w1 * w2);
        diffuseColor.rgb = mix(c, vec3(1.0), sp * isW * 0.85);
      }`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;

  // Diorama "floating island" soil skirt
  const skirt = new THREE.Group();
  const soil = toon({ vertexColors: true });
  const edges = [
    [[X0, Z1], [X1, Z1]], [[X1, Z1], [X1, Z0]], [[X1, Z0], [X0, Z0]], [[X0, Z0], [X0, Z1]],
  ];
  const BOT = -90;
  for (const [[ax, az], [bx, bz]] of edges) {
    const n = 200, P = [], Cc = [], I = [];
    const top = C('#8fcf6e'), mid = C('#b98a5c'), bot = C('#8a6142');
    for (let k = 0; k <= n; k++) {
      const t = k / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = H(x, z);
      P.push(x, y, z, x, y - 6, z, x, BOT, z);
      Cc.push(top.r, top.g, top.b, mid.r, mid.g, mid.b, bot.r, bot.g, bot.b);
      if (k < n) {
        const o = k * 3;
        I.push(o, o + 3, o + 1, o + 1, o + 3, o + 4, o + 1, o + 4, o + 2, o + 2, o + 4, o + 5);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
    g.setIndex(I); g.computeVertexNormals();
    soil.side = THREE.DoubleSide;
    skirt.add(new THREE.Mesh(g, soil));
  }
  return { mesh, skirt };
}

// ---------------------------------------------------------------------------
// Roads (ribbons draped on terrain) + graph for agents
// ---------------------------------------------------------------------------
const MAJOR = new Set(['motorway', 'trunk', 'primary', 'secondary', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link']);
const MID = new Set(['tertiary', 'tertiary_link', 'unclassified']);
const MINOR = new Set(['residential', 'living_street', 'service']);
export const DRIVE = new Set([...MAJOR, ...MID, ...MINOR]);
export const WALK = new Set(['footway', 'path', 'pedestrian', 'cycleway', 'steps', 'track', 'residential', 'living_street', 'service', 'tertiary', 'unclassified']);

function roadStyle(c) {
  if (MAJOR.has(c)) return { col: '#8b94a7', y: 0.6, side: '#f3ead9', sw: 4, dash: true };
  if (MID.has(c)) return { col: '#9ea6b4', y: 0.55, side: '#f3ead9', sw: 2.5, dash: true };
  if (MINOR.has(c)) return { col: '#b6bbc5', y: 0.5 };
  return { col: '#e9d4a6', y: 0.42 };
}

export function buildGraph() {
  const nodes = osm.nodes, W = osm.roadWidth;
  const edges = osm.edges.map(([a, b, c, mid, oneway, bridge, name], id) => {
    const pts = [nodes[a], ...Array.from({ length: mid.length / 2 }, (_, i) => [mid[i * 2], mid[i * 2 + 1]]), nodes[b]];
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { id, a, b, c, pts, cum, len: cum[cum.length - 1], oneway: !!oneway, bridge: !!bridge, name, w: W[c] || 5 };
  }).filter((e) => e.len > 0.5);
  const adj = new Map();
  for (const e of edges) {
    if (!adj.has(e.a)) adj.set(e.a, []);
    if (!adj.has(e.b)) adj.set(e.b, []);
    adj.get(e.a).push(e); adj.get(e.b).push(e);
  }
  return { edges, adj, nodes };
}

function resample(pts, step = 10) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / step));
    for (let k = 1; k <= n; k++) out.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  return out;
}

// Height of a point along an edge, lifting bridges over the river valley.
export function edgeY(e, x, z, t) {
  const h = H(x, z);
  if (!e.bridge) return h;
  const ha = H(e.pts[0][0], e.pts[0][1]), hb = H(e.pts[e.pts.length - 1][0], e.pts[e.pts.length - 1][1]);
  return Math.max(h, ha + (hb - ha) * t) + 1.2;
}

export function buildRoads(graph) {
  const P = [], Cc = [], I = [];
  const col = new THREE.Color();
  const push = (x, y, z, c) => { P.push(x, y, z); Cc.push(c.r, c.g, c.b); return P.length / 3 - 1; };
  const rail = [];

  function ribbon(e, pts, cumT, w, yoff, hex, dash = 0) {
    col.set(hex);
    let prev = -1;
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(pts.length - 1, i + 1)];
      let tx = p1[0] - p0[0], tz = p1[1] - p0[1];
      const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      const nx = -tz, nz = tx, [x, z] = pts[i];
      const y = edgeY(e, x, z, cumT[i]) + yoff;
      const a = push(x + nx * w / 2, y, z + nz * w / 2, col);
      const b = push(x - nx * w / 2, y, z - nz * w / 2, col);
      if (prev >= 0 && (!dash || Math.floor(cumT[i] * e.len / 4) % 2 === 0)) I.push(prev, a, prev + 1, prev + 1, a, b);
      prev = a;
    }
  }

  for (const e of graph.edges) {
    const st = roadStyle(e.c);
    const pts = resample(e.pts, e.bridge ? 4 : 10);
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = cum[cum.length - 1] || 1, cumT = cum.map((c) => c / L);
    if (st.side) ribbon(e, pts, cumT, e.w + st.sw, st.y - 0.15, st.side);
    ribbon(e, pts, cumT, e.w, st.y, st.col);
    if (st.dash && e.len > 20) {
      const dp = resample(e.pts, 2);
      const dc = [0];
      for (let i = 1; i < dp.length; i++) dc.push(dc[i - 1] + Math.hypot(dp[i][0] - dp[i - 1][0], dp[i][1] - dp[i - 1][1]));
      ribbon(e, dp, dc.map((c) => c / (dc[dc.length - 1] || 1)), 0.45, st.y + 0.08, '#fff6d8', 1);
    }
    if (e.bridge) rail.push({ e, pts, cumT });
    for (const [x, z] of pts) occMark(x, z, e.w / 2 + (st.side ? 2 : 0));
  }

  // junction disks to close gaps between ribbons
  for (const [n, list] of graph.adj) {
    if (list.length < 2) continue;
    let best = null;
    for (const e of list) if (!best || e.w > best.w) best = e;
    const st = roadStyle(best.c);
    const [x, z] = graph.nodes[n];
    const isB = list.some((e) => e.bridge);
    const y = (isB ? Math.max(...list.map((e) => edgeY(e, x, z, e.a === n ? 0 : 1))) : H(x, z)) + st.y - 0.01;
    col.set(st.col);
    const r = best.w / 2, c0 = push(x, y, z, col), seg = 12;
    for (let k = 0; k <= seg; k++) {
      const a = (k / seg) * Math.PI * 2;
      push(x + Math.cos(a) * r, y, z + Math.sin(a) * r, col);
      if (k > 0) I.push(c0, c0 + k + 1, c0 + k);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
  geo.setIndex(I);
  geo.computeVertexNormals();
  const mat = toon({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;

  // cute white bridge railings
  const RP = [], RI = [];
  for (const { e, pts, cumT } of rail) {
    for (const side of [1, -1]) {
      let prev = -1;
      for (let i = 0; i < pts.length; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(pts.length - 1, i + 1)];
        let tx = p1[0] - p0[0], tz = p1[1] - p0[1];
        const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
        const ox = -tz * (e.w / 2 + 0.6) * side, oz = tx * (e.w / 2 + 0.6) * side;
        const [x, z] = pts[i], y = edgeY(e, x, z, cumT[i]) + 0.6;
        RP.push(x + ox, y - 1.6, z + oz, x + ox, y + 1.1, z + oz);
        const v = RP.length / 3 - 2;
        if (prev >= 0) RI.push(prev, v, prev + 1, prev + 1, v, v + 1);
        prev = v;
      }
    }
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(RP, 3));
  rg.setIndex(RI); rg.computeVertexNormals();
  const rails = new THREE.Mesh(rg, toon({ color: '#fbf6ec', side: THREE.DoubleSide }));
  rails.castShadow = true;
  return { mesh, rails };
}

// ---------------------------------------------------------------------------
// Buildings
// ---------------------------------------------------------------------------
const WALLS = ['#fde7cf', '#f9d3cf', '#d3e9f6', '#d9eed2', '#e5daf4', '#fbe8b3', '#f7d9bf', '#efebe4', '#fff3e3', '#dff1ee'];
const ROOFS = ['#ece4d6', '#ece4d6', '#e3ddd2', '#7fb3d9', '#f28b7c', '#9fd09a', '#f2c46d'];

function windowTextures() {
  const mk = (night) => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = night ? '#000' : '#fff'; g.fillRect(0, 0, 64, 64);
    if (night) { g.fillStyle = '#ffcf7a'; g.fillRect(18, 18, 28, 26); }
    else {
      g.fillStyle = '#8fb3cc'; g.fillRect(15, 15, 34, 32);
      g.fillStyle = '#b5e2f7'; g.fillRect(18, 18, 28, 26);
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.beginPath(); g.moveTo(22, 40); g.lineTo(34, 20); g.lineTo(39, 20); g.lineTo(27, 40); g.fill();
      g.fillStyle = '#8fb3cc'; g.fillRect(31, 18, 2, 26);
      g.fillStyle = '#e7ddd0'; g.fillRect(12, 47, 40, 3);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  return { day: mk(false), night: mk(true) };
}

function levelsFor(b, i, area, cx, cz) {
  const [, floors, height] = b;
  if (height > 2) return height;
  if (floors > 0) return floors * 3.3;
  const r = rng(i * 2654435761 + 7);
  const dCenter = Math.hypot(cx - 0, cz - 0);
  let f;
  if (area < 50) f = 1 + Math.floor(r() * 2);
  else if (area < 160) f = 3 + Math.floor(r() * 2); // 透天厝
  else if (area < 700) f = 3 + Math.floor(r() * 3);
  else if (area < 2500) f = 2 + Math.floor(r() * 3);
  else f = 1 + Math.floor(r() * 2);
  if (area > 150 && area < 1500 && dCenter < 2200 && r() < 0.07) f = 7 + Math.floor(r() * 7);
  return f * 3.3 + 0.6;
}

export function findBuilding(lat, lon, maxD = 60) {
  const [x, z] = ll2xz(lat, lon);
  let best = -1, bd = maxD;
  for (let i = 0; i < bld.length; i++) {
    const f = bld[i][0];
    if (pointInPoly(x, z, f)) return i;
    const [cx, cz] = centroid(f), d = Math.hypot(cx - x, cz - z);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

export function buildBuildings(overrides) {
  const wp = [], wn = [], wc = [], wu = [];
  const rp = [], rn = [], rc = [];
  const lp = [];
  const tanks = [];
  const sheds = [];
  const SHED_COLS = ['#e07a5f', '#72b095', '#76a9d4', '#f2b866', '#c97867', '#89c4a7'].map(C);
  const info = [];
  const tex = windowTextures();
  const col = new THREE.Color(), rcol = new THREE.Color();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();

  for (let i = 0; i < bld.length; i++) {
    const flat = bld[i][0];
    const signed = polyArea(flat), area = Math.abs(signed);
    if (area < 8) { info.push(null); continue; }
    const [cx, cz] = centroid(flat);
    const ov = overrides.get(i) || {};
    const r = rng(i * 7919 + 13);
    const hgt = ov.h || levelsFor(bld[i], i, area, cx, cz);
    let ground = Infinity;
    for (let k = 0; k < flat.length; k += 2) ground = Math.min(ground, H(flat[k], flat[k + 1]));
    const base = ground - 4, top = ground + hgt;
    info.push({ ground, top, cx, cz, area });
    if (ov.skip) continue;
    col.set(ov.wall || WALLS[Math.floor(r() * WALLS.length)]);
    rcol.set(ov.roof || ROOFS[Math.floor(r() * ROOFS.length)]);
    const ccw = signed > 0;
    const m = flat.length / 2;

    let per = 0;
    for (let k = 0; k < m; k++) {
      const x1 = flat[k * 2], z1 = flat[k * 2 + 1];
      const x2 = flat[((k + 1) % m) * 2], z2 = flat[((k + 1) % m) * 2 + 1];
      const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
      if (len < 0.05) continue;
      n.set(ccw ? dz : -dz, 0, ccw ? -dx : dx).normalize();
      const u1 = per / 3.6, u2 = (per + len) / 3.6, vb = (base - ground) / 3.3, vt = hgt / 3.3;
      per += len;
      const quad = [[x1, base, z1, u1, vb], [x2, base, z2, u2, vb], [x2, top, z2, u2, vt], [x1, top, z1, u1, vt]];
      a.set(...quad[0].slice(0, 3)); b.set(...quad[1].slice(0, 3)); c.set(...quad[2].slice(0, 3));
      const fn = b.clone().sub(a).cross(c.clone().sub(a));
      const order = fn.dot(n) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const o of order) {
        const q = quad[o];
        wp.push(q[0], q[1], q[2]); wn.push(n.x, n.y, n.z); wc.push(col.r, col.g, col.b); wu.push(q[3], q[4]);
      }
      lp.push(x1, top + 0.05, z1, x2, top + 0.05, z2);
      // corner lines where the outline turns
      const x0 = flat[((k - 1 + m) % m) * 2], z0 = flat[((k - 1 + m) % m) * 2 + 1];
      const d0x = x1 - x0, d0z = z1 - z0;
      const cosA = (d0x * dx + d0z * dz) / ((Math.hypot(d0x, d0z) || 1) * len);
      if (cosA < 0.9) lp.push(x1, ground, z1, x1, top, z1);
    }

    // roof
    const contour = [];
    for (let k = 0; k < m; k++) contour.push(new THREE.Vector2(flat[k * 2], flat[k * 2 + 1]));
    const tris = THREE.ShapeUtils.triangulateShape(contour, []);
    for (const [ia, ib, ic] of tris) {
      const A = contour[ia], B = contour[ib], Cv = contour[ic];
      const cr = (B.x - A.x) * (Cv.y - A.y) - (B.y - A.y) * (Cv.x - A.x);
      const seq = cr < 0 ? [A, B, Cv] : [A, Cv, B];
      for (const v of seq) { rp.push(v.x, top, v.y); rn.push(0, 1, 0); rc.push(rcol.r, rcol.g, rcol.b); }
    }

    // stainless water tanks + diverse cute pitched roofs / Taiwanese rooftop sheds
    if (!ov.noTank && area > 40 && area < 900 && hgt < 30 && pointInPoly(cx, cz, flat)) {
      if (r() < 0.45) tanks.push([cx + (r() - 0.5) * 2, top, cz + (r() - 0.5) * 2, 0.8 + r() * 0.5]);
      if (area < 340 && r() < 0.34) {
        const sz = Math.min(11, Math.sqrt(area) * 0.62);
        const dx0 = flat[2] - flat[0], dz0 = flat[3] - flat[1];
        const ang = Math.atan2(dx0, dz0);
        sheds.push([cx, top, cz, sz, 2.2 + r() * 1.6, ang, Math.floor(r() * SHED_COLS.length)]);
      }
    }

    // occupancy (keep trees off roofs)
    let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
    for (let k = 0; k < flat.length; k += 2) {
      minx = Math.min(minx, flat[k]); maxx = Math.max(maxx, flat[k]);
      minz = Math.min(minz, flat[k + 1]); maxz = Math.max(maxz, flat[k + 1]);
    }
    for (let z = minz; z <= maxz + OCC_CELL; z += OCC_CELL)
      for (let x = minx; x <= maxx + OCC_CELL; x += OCC_CELL) occMark(x, z, 2);
  }

  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3));
  wg.setAttribute('normal', new THREE.Float32BufferAttribute(wn, 3));
  wg.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3));
  wg.setAttribute('uv', new THREE.Float32BufferAttribute(wu, 2));
  const wallMat = toon({ vertexColors: true, map: tex.day, emissiveMap: tex.night, emissive: 0xffffff, emissiveIntensity: 0 });
  const walls = new THREE.Mesh(wg, wallMat);
  walls.castShadow = walls.receiveShadow = true;

  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
  rg.setAttribute('normal', new THREE.Float32BufferAttribute(rn, 3));
  rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3));
  const roofs = new THREE.Mesh(rg, toon({ vertexColors: true }));
  roofs.castShadow = roofs.receiveShadow = true;

  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#6b5560', transparent: true, opacity: 0.45 }));

  const tg = new THREE.CylinderGeometry(1, 1, 1.6, 10);
  tg.translate(0, 0.8 + 0.3, 0);
  const tankMesh = new THREE.InstancedMesh(tg, toon({ color: '#dfe5ec' }), tanks.length);
  const mm = new THREE.Matrix4();
  tanks.forEach(([x, y, z, s], k) => { mm.makeScale(s, s, s).setPosition(x, y, z); tankMesh.setMatrixAt(k, mm); });
  tankMesh.castShadow = true;

  // Instanced cute pitched roofs / Taiwanese rooftop additions (鐵皮屋頂與日系斜瓦)
  const sg = new THREE.ConeGeometry(0.75, 1, 4);
  sg.rotateY(Math.PI / 4);
  sg.translate(0, 0.5, 0);
  const shedMesh = new THREE.InstancedMesh(sg, toon({}), sheds.length);
  const q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  sheds.forEach(([x, y, z, sz, h, ang, ci], k) => {
    mm.compose(p.set(x, y, z), q.setFromAxisAngle(up, ang), sc.set(sz, h, sz * 0.85));
    shedMesh.setMatrixAt(k, mm);
    shedMesh.setColorAt(k, SHED_COLS[ci]);
  });
  if (shedMesh.instanceColor) shedMesh.instanceColor.needsUpdate = true;

  return { walls, roofs, lines, tanks: tankMesh, sheds: shedMesh, wallMat, info };
}

// ---------------------------------------------------------------------------
// Trees (instanced, swaying in the real wind)
// ---------------------------------------------------------------------------
export function buildTrees(graph) {
  const r = rng(4242);
  const list = [];
  const MAX = 5000;
  const add = (x, z, s = 1, kind = 0) => {
    if (list.length >= MAX || occGet(x, z)) return;
    list.push([x, z, s, kind]);
    occMark(x, z, 0);
  };
  // OSM green areas
  const dens = { forest: 420, orchard: 360, park: 480, grass: 2200, pitch: 0, school: 1400, residential: 4000 };
  for (const [k, flat] of osm.land) {
    const d = dens[k]; if (!d) continue;
    const area = Math.abs(polyArea(flat)), cnt = Math.min(800, Math.floor(area / d));
    let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
    for (let i = 0; i < flat.length; i += 2) {
      minx = Math.min(minx, flat[i]); maxx = Math.max(maxx, flat[i]); minz = Math.min(minz, flat[i + 1]); maxz = Math.max(maxz, flat[i + 1]);
    }
    for (let t = 0, got = 0; t < cnt * 3 && got < cnt; t++) {
      const x = minx + r() * (maxx - minx), z = minz + r() * (maxz - minz);
      if (pointInPoly(x, z, flat)) { add(x, z, k === 'orchard' ? 1.0 : 1.25, k === 'orchard' ? 2 : 0); got++; }
    }
  }
  // Bagua hills: wooded slopes from the real DEM
  for (let z = Z0 + 12; z < Z1; z += 32) for (let x = X0 + 12; x < X1; x += 32) {
    const jx = x + (r() - 0.5) * 24, jz = z + (r() - 0.5) * 24, h = H(jx, jz);
    if (h > 55 && r() < 0.65) add(jx, jz, 1.35 + r() * 0.45, h > 200 && r() < 0.25 ? 1 : 0);
  }
  // street trees
  for (const e of graph.edges) {
    if (!(MAJOR.has(e.c) || MID.has(e.c)) || e.bridge) continue;
    const pts = resample(e.pts, 28);
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      let tx = bx - ax, tz = bz - az; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      for (const sd of [1, -1]) {
        const off = e.w / 2 + 3.2;
        const x = bx - tz * off * sd, z = bz + tx * off * sd;
        if (!occGet(x, z)) { list.length < MAX && list.push([x, z, 0.85, 3]); }
      }
    }
  }

  const n = list.length;
  const canopyG = new THREE.IcosahedronGeometry(1, 0);
  const coneG = new THREE.ConeGeometry(1, 2.4, 6); coneG.translate(0, 0.5, 0);
  const trunkG = new THREE.CylinderGeometry(0.16, 0.24, 1, 5); trunkG.translate(0, 0.5, 0);

  const canopyMat = toon({});
  canopyMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uniforms.uTime; sh.uniforms.uWind = uniforms.uWind;
    sh.vertexShader = 'uniform float uTime; uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
      vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      float ph = ip.x * 0.07 + ip.z * 0.05;
      float k = clamp(position.y * 0.5 + 0.5, 0.0, 1.5);
      transformed.x += sin(uTime * 1.7 + ph) * uWind * k * 0.35;
      transformed.z += cos(uTime * 1.3 + ph * 1.3) * uWind * k * 0.22;
      #endif`);
  };
  const greens = ['#6cc46a', '#7fd07a', '#5db86b', '#8fd36f', '#a4d86a', '#62b97c'].map(C);
  const blossom = [C('#f7b8cb'), C('#f9d36c')];

  const nRound = list.filter((t) => t[3] !== 1).length, nCone = n - nRound;
  const round = new THREE.InstancedMesh(canopyG, canopyMat, nRound);
  const cones = new THREE.InstancedMesh(coneG, canopyMat, nCone);
  const trunks = new THREE.InstancedMesh(trunkG, toon({ color: '#9b6b4b' }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  let ir = 0, ic = 0;
  list.forEach(([x, z, sc, kind], i) => {
    const y = H(x, z) + 0.3;
    const R = (2.4 + r() * 2.0) * sc;
    const th = 1.6 + r() * 1.4;
    m.compose(p.set(x, y - 0.3, z), q.identity(), s.set(R * 0.5, th + R * 0.3, R * 0.5));
    trunks.setMatrixAt(i, m);
    const cc = kind === 3 && r() < 0.14 ? blossom[Math.floor(r() * 2)] : greens[Math.floor(r() * greens.length)];
    if (kind === 1) {
      m.compose(p.set(x, y + th * 0.6, z), q.identity(), s.set(R * 0.75, R * 1.0, R * 0.75));
      cones.setMatrixAt(ic, m); cones.setColorAt(ic++, cc);
    } else {
      m.compose(p.set(x, y + th + R * 0.75, z), q.setFromAxisAngle(p.set(0, 1, 0), r() * 6), s.set(R, R * 0.9, R));
      round.setMatrixAt(ir, m); round.setColorAt(ir++, cc);
    }
  });
  for (const im of [round, cones, trunks]) { im.castShadow = false; im.receiveShadow = false; }
  const g = new THREE.Group(); g.add(round, cones, trunks);
  return g;
}

// ---------------------------------------------------------------------------
// Landmarks (real coordinates from OpenStreetMap / Wikipedia)
// ---------------------------------------------------------------------------
export const LANDMARKS = [
  { id: 'temple', name: '配天宮', emoji: '🏮', lat: 23.90653, lon: 120.68588, wall: '#e85b4a', roof: '#f4a23c', h: 10 },
  { id: 'academy', name: '藍田書院', emoji: '📜', lat: 23.90736, lon: 120.68450, wall: '#d8644e', roof: '#5f6577', h: 7 },
  { id: 'gov', name: '南投縣政府', emoji: '🏛️', lat: 23.90238, lon: 120.69012, wall: '#fbf7ef', roof: '#cfdbe6', h: 22 },
  { id: 'cityhall', name: '南投市公所', emoji: '🏢', lat: 23.91197, lon: 120.68395, wall: '#f4efe2', roof: '#bcd6c8', find: '南投市公所' },
  { id: 'stadium', name: '南投縣體育場', emoji: '🏟️', lat: 23.90523, lon: 120.68193 },
  { id: 'winery', name: '南投酒廠', emoji: '🍶', lat: 23.92269, lon: 120.70339 },
  { id: 'river', name: '貓羅溪', emoji: '🏞️' },
  { id: 'skybridge', name: '猴探井天空之橋', emoji: '🌉', lat: 23.90767, lon: 120.63197 },
];

function obb(flat) {
  const [cx, cz] = centroid(flat);
  let sxx = 0, szz = 0, sxz = 0;
  for (let i = 0; i < flat.length; i += 2) { const dx = flat[i] - cx, dz = flat[i + 1] - cz; sxx += dx * dx; szz += dz * dz; sxz += dx * dz; }
  const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz);
  const ux = Math.cos(ang), uz = Math.sin(ang);
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
  for (let i = 0; i < flat.length; i += 2) {
    const dx = flat[i] - cx, dz = flat[i + 1] - cz, pa = dx * ux + dz * uz, pb = -dx * uz + dz * ux;
    a0 = Math.min(a0, pa); a1 = Math.max(a1, pa); b0 = Math.min(b0, pb); b1 = Math.max(b1, pb);
  }
  const mx = cx + ux * (a0 + a1) / 2 - uz * (b0 + b1) / 2, mz = cz + uz * (a0 + a1) / 2 + ux * (b0 + b1) / 2;
  return { cx: mx, cz: mz, ang, hx: (a1 - a0) / 2, hz: (b1 - b0) / 2 };
}

function hipRoof(hx, hz, h, color) {
  // pyramid with 4 sides stretched to a rectangle, ridge along the long axis
  const g = new THREE.BufferGeometry();
  const r = Math.min(hx, hz) * 0.15, ridge = Math.max(0, Math.max(hx, hz) - Math.min(hx, hz));
  const lx = hx >= hz ? ridge / 2 : 0, lz = hz > hx ? ridge / 2 : 0;
  const v = [
    -hx, 0, -hz, hx, 0, -hz, hx, 0, hz, -hx, 0, hz, // eaves
    -lx - r * (hx >= hz ? 1 : 0), h, -lz - r * (hz > hx ? 1 : 0), lx + r * (hx >= hz ? 1 : 0), h, lz + r * (hz > hx ? 1 : 0),
  ];
  const idx = hx >= hz
    ? [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 3, 5, 4, 3, 4, 0]
    : [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 3, 5, 4, 3, 4, 0];
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  const ng = g.toNonIndexed(); ng.computeVertexNormals();
  const mesh = new THREE.Mesh(ng, toon({ color, side: THREE.DoubleSide }));
  mesh.castShadow = true;
  return mesh;
}

function templeRoof(hx, hz, main, trim) {
  const g = new THREE.Group();
  const r1 = hipRoof(hx * 1.12, hz * 1.12, Math.min(hx, hz) * 0.55, main);
  g.add(r1);
  const r2 = hipRoof(hx * 0.62, hz * 0.62, Math.min(hx, hz) * 0.45, main);
  r2.position.y = Math.min(hx, hz) * 0.55; g.add(r2);
  const L = Math.max(hx, hz) * 0.9;
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(hx >= hz ? L * 1.3 : 0.8, 0.8, hx >= hz ? 0.8 : L * 1.3), toon({ color: trim }));
  ridge.position.y = Math.min(hx, hz) * 1.0; g.add(ridge);
  // swallow-tail upturned ridge ends + pearl
  for (const sd of [1, -1]) {
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.6, 3.2, 6), toon({ color: trim }));
    tail.position.set(hx >= hz ? sd * L * 0.68 : 0, Math.min(hx, hz) * 1.0 + 1.2, hx >= hz ? 0 : sd * L * 0.68);
    tail.rotation[hx >= hz ? 'z' : 'x'] = -sd * 0.6 * (hx >= hz ? 1 : -1);
    g.add(tail);
  }
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 10), toon({ color: '#ffd84a', emissive: '#ffb300', emissiveIntensity: 0.4 }));
  pearl.position.y = Math.min(hx, hz) * 1.0 + 1.3; g.add(pearl);
  // upturned eave corners
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.6, 5), toon({ color: trim }));
    c.position.set(sx * hx * 1.12, 0.9, sz * hz * 1.12);
    c.rotation.set(sz * 0.7, 0, -sx * 0.7);
    g.add(c);
  }
  return g;
}

export function prepareLandmarks() {
  const overrides = new Map();
  for (const L of LANDMARKS) {
    if (L.lat === undefined || L.id === 'skybridge' || L.id === 'stadium') continue;
    if (L.id === 'winery') {
      const [x, z] = ll2xz(L.lat, L.lon);
      bld.forEach((b, i) => {
        const [cx, cz] = centroid(b[0]);
        if (Math.hypot(cx - x, cz - z) < 160) overrides.set(i, { wall: '#d07a55', roof: '#9a4f3c', noTank: true });
      });
      continue;
    }
    let idx = -1;
    if (L.find) idx = bld.findIndex((b) => b[3] === L.find);
    if (idx < 0) idx = findBuilding(L.lat, L.lon);
    if (idx >= 0) { L.bi = idx; overrides.set(idx, { wall: L.wall, roof: L.roof, h: L.h, noTank: true }); }
  }
  return overrides;
}

export function buildLandmarks(info) {
  const group = new THREE.Group();
  const anchors = [];
  const night = []; // emissive materials to light up at night
  for (const L of LANDMARKS) {
    if (L.id === 'river') {
      // label on the real Maoluo River polyline, nearest the city centre
      let best = null, bd = Infinity;
      const [gx, gz] = ll2xz(23.912, 120.697);
      for (const [, name, flat] of osm.rivers) {
        if (name !== '貓羅溪') continue;
        for (let i = 0; i < flat.length; i += 2) {
          const d = Math.hypot(flat[i] - gx, flat[i + 1] - gz);
          if (d < bd) { bd = d; best = [flat[i], flat[i + 1]]; }
        }
      }
      if (best) anchors.push({ L, pos: new THREE.Vector3(best[0], H(best[0], best[1]) + 12, best[1]), zoom: 2.2 });
      continue;
    }
    const [x, z] = ll2xz(L.lat, L.lon);
    if (L.id === 'skybridge') {
      const { obj, top, lamps } = skyBridge(x, z);
      group.add(obj); night.push(lamps);
      anchors.push({ L, pos: top, zoom: 3 });
      continue;
    }
    if (L.id === 'stadium') { anchors.push({ L, pos: new THREE.Vector3(x, H(x, z) + 12, z), zoom: 3 }); continue; }
    if (L.id === 'winery') {
      const y = H(x, z);
      const ch = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.6, 34, 14), toon({ color: '#b5583c' }));
      body.position.y = 17; ch.add(body);
      for (const hy of [26, 31]) {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.1, 0.9, 14), toon({ color: '#fbf3e6' }));
        band.position.y = hy; ch.add(band);
      }
      ch.position.set(x + 8, y, z + 6);
      ch.traverse((o) => { o.castShadow = true; });
      group.add(ch);
      // sake / whisky barrels
      const bg = new THREE.CylinderGeometry(0.9, 0.9, 1.6, 12);
      const bm = toon({ color: '#a8703f' });
      for (let k = 0; k < 9; k++) {
        const bb = new THREE.Mesh(bg, bm);
        bb.position.set(x - 6 + (k % 3) * 2.1, y + 0.8, z + 14 + Math.floor(k / 3) * 2.1);
        bb.castShadow = true; group.add(bb);
      }
      anchors.push({ L, pos: new THREE.Vector3(x + 8, y + 42, z + 6), zoom: 4 });
      continue;
    }
    const bi = L.bi, inf = bi !== undefined ? info[bi] : null;
    if (!inf) { anchors.push({ L, pos: new THREE.Vector3(x, H(x, z) + 20, z), zoom: 4 }); continue; }
    const ob = obb(bld[bi][0]);
    if (L.id === 'temple' || L.id === 'academy') {
      const roof = L.id === 'temple' ? templeRoof(ob.hx, ob.hz, '#f08a3c', '#2fae9a') : hipRoof(ob.hx * 1.1, ob.hz * 1.1, Math.min(ob.hx, ob.hz) * 0.6, '#5f6577');
      roof.position.set(ob.cx, inf.top, ob.cz);
      roof.rotation.y = -ob.ang;
      group.add(roof);
      if (L.id === 'temple') {
        // red lanterns
        const lm = toon({ color: '#ff4b3e', emissive: '#ff3b2e', emissiveIntensity: 0.2 });
        night.push(lm);
        for (let k = -2; k <= 2; k++) {
          const lan = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), lm);
          lan.scale.y = 1.25;
          const ux = Math.cos(ob.ang), uz = Math.sin(ob.ang);
          lan.position.set(ob.cx + ux * k * ob.hx * 0.35 - uz * (ob.hz + 1.2), inf.top - 2, ob.cz + uz * k * ob.hx * 0.35 + ux * (ob.hz + 1.2));
          group.add(lan);
        }
      }
    }
    if (L.id === 'gov') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 14, 6), toon({ color: '#ffffff' }));
      pole.position.set(ob.cx, inf.top + 7, ob.cz); group.add(pole);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(4, 2.6, 0.1), toon({ color: '#58b368' }));
      flag.position.set(ob.cx + 2.1, inf.top + 12.5, ob.cz); group.add(flag);
      L._flag = flag;
    }
    anchors.push({ L, pos: new THREE.Vector3(ob.cx, inf.top + (L.id === 'temple' ? 16 : 10), ob.cz), zoom: 5 });
  }
  return { group, anchors, night };
}

function skyBridge(cx, cz) {
  // orient the 204 m bridge across the deepest valley around the real location
  const L = 204;
  let best = { s: -Infinity, ang: 0, ox: 0, oz: 0 };
  for (let ox = -40; ox <= 40; ox += 20) for (let oz = -40; oz <= 40; oz += 20) for (let a = 0; a < Math.PI; a += Math.PI / 36) {
    const ux = Math.cos(a), uz = Math.sin(a), x = cx + ox, z = cz + oz;
    const ha = H(x - ux * L / 2, z - uz * L / 2), hb = H(x + ux * L / 2, z + uz * L / 2), hm = H(x, z);
    const s = Math.min(ha, hb) - hm - Math.abs(ha - hb) * 0.6 - Math.hypot(ox, oz) * 0.15;
    if (s > best.s) best = { s, ang: a, ox, oz };
  }
  const ux = Math.cos(best.ang), uz = Math.sin(best.ang), x = cx + best.ox, z = cz + best.oz;
  const A = new THREE.Vector3(x - ux * L / 2, 0, z - uz * L / 2), B = new THREE.Vector3(x + ux * L / 2, 0, z + uz * L / 2);
  A.y = H(A.x, A.z) + 1; B.y = H(B.x, B.z) + 1;
  const g = new THREE.Group();
  const white = toon({ color: '#ffffff' });
  const deckPts = [], cableL = [], cableR = [];
  const nx = -uz, nz = ux;
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, p = A.clone().lerp(B, t);
    p.y -= 14 * 4 * t * (1 - t); // the famous "smile"
    deckPts.push(p);
    const c = A.clone().lerp(B, t); c.y += 9 - 10 * 4 * t * (1 - t);
    cableL.push(c.clone().add(new THREE.Vector3(nx * 1.6, 0, nz * 1.6)));
    cableR.push(c.clone().add(new THREE.Vector3(-nx * 1.6, 0, -nz * 1.6)));
  }
  // deck ribbon
  const P = [], I = [];
  deckPts.forEach((p, i) => {
    P.push(p.x + nx * 1.4, p.y, p.z + nz * 1.4, p.x - nx * 1.4, p.y, p.z - nz * 1.4);
    if (i) { const o = (i - 1) * 2; I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  });
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); dg.setIndex(I); dg.computeVertexNormals();
  const deck = new THREE.Mesh(dg, toon({ color: '#f3d9a6', side: THREE.DoubleSide })); deck.castShadow = true; g.add(deck);
  const lamps = toon({ color: '#ffffff', emissive: '#ffd36b', emissiveIntensity: 0 });
  for (const cp of [cableL, cableR]) {
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cp), 60, 0.35, 6), lamps);
    tube.castShadow = true; g.add(tube);
    for (let i = 2; i < 40; i += 2) { // hangers
      const a = cp[i], d = deckPts[i];
      const hg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, a.y - d.y, 4), white);
      hg.position.set(a.x, (a.y + d.y) / 2, a.z); g.add(hg);
    }
  }
  for (const E of [A, B]) {
    for (const sd of [1, -1]) {
      const tw = new THREE.Mesh(new THREE.BoxGeometry(0.9, 11, 0.9), white);
      tw.position.set(E.x + nx * 1.6 * sd, E.y + 4.5, E.z + nz * 1.6 * sd); tw.castShadow = true; g.add(tw);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.8, 0.8), white);
    beam.position.set(E.x, E.y + 10, E.z); beam.rotation.y = -Math.atan2(nz, nx); g.add(beam);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(7, 8, 3, 16), toon({ color: '#e8dcc2' }));
    pad.position.set(E.x, E.y - 1.8, E.z); pad.receiveShadow = true; g.add(pad);
    occMark(E.x, E.z, 8);
  }
  return { obj: g, top: new THREE.Vector3(x, Math.max(A.y, B.y) + 18, z), lamps };
}

// ---------------------------------------------------------------------------
// Clouds
// ---------------------------------------------------------------------------
export function buildClouds() {
  const r = rng(99);
  const group = new THREE.Group();
  const mat = toon({ color: '#ffffff', transparent: true, opacity: 0.95 });
  const sg = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Group();
    const n = 4 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(sg, mat);
      const s = 40 + r() * 50;
      m.scale.set(s, s * 0.7, s);
      m.position.set((k - n / 2) * 45 + r() * 20, r() * 20, (r() - 0.5) * 50);
      c.add(m);
    }
    c.position.set(X0 + r() * WIDTH, 650 + r() * 250, Z0 + r() * DEPTH);
    c.userData.speed = 0.6 + r() * 0.6;
    group.add(c);
  }
  group.userData.mat = mat;
  return group;
}
