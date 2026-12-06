// Cute detailed miniature-diorama agents moving along the real OSM road graph:
// Q-version cars (with windshields, headlights, taillights), Taiwanese scooters
// (front shield, handlebars, helmeted rider), Nantou buses (roof AC, LED route sign),
// chibi pedestrians (hair, legs, arms, backpack), Route 139 cyclists & stadium joggers.
import * as THREE from 'three';
import { rng, ll2xz, H } from './geo.js';
import { toon, DRIVE, WALK, edgeY } from './build.js';
import {
  makeCarTexture, makeBusTexture, makeScooterTexture,
  makeCyclistTexture, makeChibiPersonTexture,
} from './sprites.js';

function sampleEdge(e, s) {
  const cum = e.cum, pts = e.pts;
  let lo = 0, hi = cum.length - 1;
  while (lo + 1 < hi) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
  const seg = Math.max(1e-4, cum[hi] - cum[lo]), f = (s - cum[lo]) / seg;
  const x = pts[lo][0] + (pts[hi][0] - pts[lo][0]) * f;
  const z = pts[lo][1] + (pts[hi][1] - pts[lo][1]) * f;
  const dx = pts[hi][0] - pts[lo][0], dz = pts[hi][1] - pts[lo][1];
  const l = Math.hypot(dx, dz) || 1;
  const y = edgeY(e, x, z, Math.min(1, Math.max(0, s / e.len)));
  return { x, y, z, tx: dx / l, tz: dz / l };
}

function nextEdge(graph, agent, allowSet, r, nameFilter = null) {
  const node = agent.dir > 0 ? agent.edge.b : agent.edge.a;
  let cands = (graph.adj.get(node) || []).filter((e) => {
    if (!allowSet.has(e.c) || e.len < 2) return false;
    if (e.oneway && e.a !== node) return false;
    return true;
  });
  if (nameFilter) {
    const named = cands.filter((e) => nameFilter(e));
    if (named.length) cands = named;
  }
  const noBack = cands.filter((e) => e.id !== agent.edge.id);
  const pool = noBack.length ? noBack : cands;
  if (!pool.length) { agent.dir *= -1; return; }
  const pick = pool[Math.floor(r() * pool.length)];
  agent.edge = pick;
  agent.dir = pick.a === node ? 1 : -1;
  agent.s = agent.dir > 0 ? 0 : pick.len;
}

function mergeGeos(parts) {
  const P = [], N = [], C = [], I = [];
  let off = 0;
  const col = new THREE.Color();
  for (const { geo, color } of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const pos = g.attributes.position, nor = g.attributes.normal;
    col.set(color);
    for (let i = 0; i < pos.count; i++) {
      P.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      N.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      C.push(col.r, col.g, col.b);
      I.push(off + i);
    }
    off += pos.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  out.setIndex(I);
  return out;
}

// Detailed cute Q-version Car (+Z is forward)
function carGeo() {
  const parts = [];
  const lower = new THREE.BoxGeometry(2.3, 0.95, 4.4); lower.translate(0, 0.9, 0);
  const cabin = new THREE.BoxGeometry(1.95, 0.95, 2.35); cabin.translate(0, 1.8, -0.2);
  const fGlass = new THREE.BoxGeometry(1.8, 0.72, 0.14); fGlass.translate(0, 1.82, 0.96);
  const rGlass = new THREE.BoxGeometry(1.8, 0.68, 0.14); rGlass.translate(0, 1.82, -1.36);
  const sGlass = new THREE.BoxGeometry(2.02, 0.65, 1.85); sGlass.translate(0, 1.82, -0.2);
  const bumperF = new THREE.BoxGeometry(2.36, 0.32, 0.35); bumperF.translate(0, 0.52, 2.15);
  const bumperR = new THREE.BoxGeometry(2.36, 0.32, 0.35); bumperR.translate(0, 0.52, -2.15);
  parts.push(
    { geo: lower, color: '#ffffff' },
    { geo: cabin, color: '#ffffff' },
    { geo: fGlass, color: '#7cc6eb' },
    { geo: rGlass, color: '#7cc6eb' },
    { geo: sGlass, color: '#8fd1f2' },
    { geo: bumperF, color: '#ece8e0' },
    { geo: bumperR, color: '#ece8e0' }
  );
  // Headlights (warm yellow) & Taillights (bright red)
  for (const sx of [-0.78, 0.78]) {
    const hl = new THREE.BoxGeometry(0.45, 0.32, 0.15); hl.translate(sx, 0.98, 2.22);
    const tl = new THREE.BoxGeometry(0.48, 0.28, 0.15); tl.translate(sx, 0.98, -2.22);
    parts.push({ geo: hl, color: '#fff2a6' }, { geo: tl, color: '#ff4d4d' });
  }
  // 4 Wheels with hubcaps
  for (const [x, z] of [[-1.12, -1.3], [1.12, -1.3], [-1.12, 1.3], [1.12, 1.3]]) {
    const w = new THREE.CylinderGeometry(0.48, 0.48, 0.36, 10);
    w.rotateZ(Math.PI / 2); w.translate(x, 0.48, z);
    const hub = new THREE.CylinderGeometry(0.24, 0.24, 0.4, 8);
    hub.rotateZ(Math.PI / 2); hub.translate(x, 0.48, z);
    parts.push({ geo: w, color: '#333842' }, { geo: hub, color: '#e6ecf2' });
  }
  return mergeGeos(parts);
}

// Detailed Nantou City Bus (+Z is forward)
function busGeo() {
  const parts = [];
  const body = new THREE.BoxGeometry(2.9, 2.8, 9.2); body.translate(0, 1.9, 0);
  const stripe = new THREE.BoxGeometry(2.96, 0.55, 9.24); stripe.translate(0, 1.25, 0);
  const sideWin = new THREE.BoxGeometry(2.96, 1.05, 7.6); sideWin.translate(0, 2.35, 0.1);
  const frontWin = new THREE.BoxGeometry(2.6, 1.3, 0.16); frontWin.translate(0, 2.25, 4.58);
  const ledSign = new THREE.BoxGeometry(1.9, 0.36, 0.18); ledSign.translate(0, 3.05, 4.6);
  const acUnit = new THREE.BoxGeometry(1.8, 0.45, 3.6); acUnit.translate(0, 3.5, -0.4);
  parts.push(
    { geo: body, color: '#fffaf0' },
    { geo: stripe, color: '#ff7b47' },
    { geo: sideWin, color: '#7cc6eb' },
    { geo: frontWin, color: '#7cc6eb' },
    { geo: ledSign, color: '#ffae34' },
    { geo: acUnit, color: '#dfe6ed' }
  );
  for (const sx of [-0.95, 0.95]) {
    const hl = new THREE.BoxGeometry(0.5, 0.32, 0.16); hl.translate(sx, 0.95, 4.62);
    const tl = new THREE.BoxGeometry(0.5, 0.35, 0.16); tl.translate(sx, 1.05, -4.62);
    parts.push({ geo: hl, color: '#fff3ad' }, { geo: tl, color: '#ff4242' });
  }
  for (const [x, z] of [[-1.4, -2.8], [1.4, -2.8], [-1.4, 2.8], [1.4, 2.8]]) {
    const w = new THREE.CylinderGeometry(0.58, 0.58, 0.4, 10);
    w.rotateZ(Math.PI / 2); w.translate(x, 0.58, z);
    parts.push({ geo: w, color: '#333842' });
  }
  return mergeGeos(parts);
}

// Detailed Taiwanese Scooter + Helmeted Rider (+Z is forward)
function scooterGeo() {
  const parts = [];
  const deck = new THREE.BoxGeometry(0.85, 0.35, 1.9); deck.translate(0, 0.55, 0);
  const shield = new THREE.BoxGeometry(0.85, 1.25, 0.42); shield.translate(0, 1.15, 0.82);
  const handle = new THREE.BoxGeometry(1.15, 0.18, 0.22); handle.translate(0, 1.72, 0.72);
  const headlight = new THREE.SphereGeometry(0.24, 8, 6); headlight.translate(0, 1.68, 0.98);
  const seat = new THREE.BoxGeometry(0.75, 0.38, 1.15); seat.translate(0, 0.98, -0.35);
  const tailBox = new THREE.BoxGeometry(0.68, 0.55, 0.62); tailBox.translate(0, 1.3, -1.05);
  const w1 = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 8); w1.rotateZ(Math.PI / 2); w1.translate(0, 0.38, 0.85);
  const w2 = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 8); w2.rotateZ(Math.PI / 2); w2.translate(0, 0.38, -0.85);
  // Cute seated rider with helmet + visor
  const torso = new THREE.BoxGeometry(0.72, 0.95, 0.5); torso.translate(0, 1.65, -0.2);
  const head = new THREE.SphereGeometry(0.46, 10, 8); head.translate(0, 2.45, -0.15);
  const visor = new THREE.BoxGeometry(0.62, 0.26, 0.25); visor.translate(0, 2.42, 0.22);
  parts.push(
    { geo: deck, color: '#ffffff' },
    { geo: shield, color: '#ffffff' },
    { geo: handle, color: '#474f5c' },
    { geo: headlight, color: '#fff3a6' },
    { geo: seat, color: '#4a3d35' },
    { geo: tailBox, color: '#d9d4cc' },
    { geo: w1, color: '#2f3540' },
    { geo: w2, color: '#2f3540' },
    { geo: torso, color: '#5c9cd4' },
    { geo: head, color: '#ffd966' },
    { geo: visor, color: '#3b4a59' }
  );
  return mergeGeos(parts);
}

// Detailed Road Cyclist / Leisure Bike (+Z is forward)
function bikeGeo() {
  const parts = [];
  const w1 = new THREE.CylinderGeometry(0.5, 0.5, 0.16, 10); w1.rotateZ(Math.PI / 2); w1.translate(0, 0.5, 0.9);
  const w2 = new THREE.CylinderGeometry(0.5, 0.5, 0.16, 10); w2.rotateZ(Math.PI / 2); w2.translate(0, 0.5, -0.9);
  const barTop = new THREE.BoxGeometry(0.16, 0.16, 1.55); barTop.translate(0, 1.15, 0);
  const barSeat = new THREE.BoxGeometry(0.16, 0.78, 0.16); barSeat.translate(0, 0.85, -0.35);
  const handle = new THREE.BoxGeometry(0.95, 0.16, 0.18); handle.translate(0, 1.38, 0.72);
  const torso = new THREE.BoxGeometry(0.65, 1.0, 0.45); torso.rotateX(0.45); torso.translate(0, 1.75, 0.05);
  const helmet = new THREE.SphereGeometry(0.44, 10, 8); helmet.scale(1, 0.9, 1.18); helmet.translate(0, 2.45, 0.35);
  parts.push(
    { geo: w1, color: '#2b303a' },
    { geo: w2, color: '#2b303a' },
    { geo: barTop, color: '#f5f5f5' },
    { geo: barSeat, color: '#f5f5f5' },
    { geo: handle, color: '#454c59' },
    { geo: torso, color: '#ffffff' },
    { geo: helmet, color: '#ff6b6b' }
  );
  return mergeGeos(parts);
}

// Detailed Chibi Anime Pedestrian (legs, torso, arms, backpack, face & hair cap!)
function pedGeo() {
  const parts = [];
  // Two legs (pants/shoes)
  for (const sx of [-0.24, 0.24]) {
    const leg = new THREE.BoxGeometry(0.28, 0.72, 0.3); leg.translate(sx, 0.36, 0);
    parts.push({ geo: leg, color: '#48586e' });
  }
  // Shirt torso & cute backpack
  const torso = new THREE.BoxGeometry(0.76, 0.88, 0.48); torso.translate(0, 1.12, 0);
  const pack = new THREE.BoxGeometry(0.56, 0.62, 0.28); pack.translate(0, 1.15, -0.32);
  // Two arms
  for (const sx of [-0.5, 0.5]) {
    const arm = new THREE.BoxGeometry(0.22, 0.68, 0.24); arm.translate(sx, 1.1, 0);
    parts.push({ geo: arm, color: '#ffe1c6' });
  }
  // Head + hair cap
  const head = new THREE.SphereGeometry(0.46, 10, 8); head.translate(0, 1.98, 0);
  const hair = new THREE.SphereGeometry(0.49, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58); hair.translate(0, 2.04, -0.04);
  parts.push(
    { geo: torso, color: '#ffffff' },
    { geo: pack, color: '#e6b85c' },
    { geo: head, color: '#ffe1c6' },
    { geo: hair, color: '#4a372d' }
  );
  return mergeGeos(parts);
}

export function buildAgents(graph) {
  const r = rng(2026);
  const driveEdges = graph.edges.filter((e) => DRIVE.has(e.c) && e.len > 6);
  const majorEdges = driveEdges.filter((e) => e.w >= 9);
  const walkEdges = graph.edges.filter((e) => WALK.has(e.c) && e.len > 4);
  const route139Filter = (e) => e.name.includes('八卦路') || e.name.includes('猴探井');
  const route139Edges = driveEdges.filter(route139Filter);
  const zxFilter = (e) => e.name.includes('省府路') || e.name.includes('光榮北路') || e.name.includes('中正路');
  const zxEdges = driveEdges.filter(zxFilter);

  const spawn = (pool, count, speedRange, laneScale) => {
    const list = [];
    if (!pool.length) return list;
    for (let i = 0; i < count; i++) {
      const edge = pool[Math.floor(r() * pool.length)];
      const dir = edge.oneway ? 1 : (r() < 0.5 ? 1 : -1);
      list.push({
        edge, dir, s: r() * edge.len,
        speed: speedRange[0] + r() * (speedRange[1] - speedRange[0]),
        lane: laneScale,
        phase: r() * 6.28,
        pos: new THREE.Vector3(),
        yaw: 0,
      });
    }
    return list;
  };

  const cars = spawn(driveEdges, 145, [9, 17], 0.24);
  const scooters = spawn(driveEdges, 115, [7, 13], 0.36);
  const buses = spawn(majorEdges.length ? majorEdges : driveEdges, 22, [8, 12], 0.22);
  const peds = spawn(walkEdges.length ? walkEdges : driveEdges, 180, [1.5, 2.5], 0.52);
  const cyclists139 = spawn(route139Edges.length ? route139Edges : driveEdges, 18, [5.5, 8.5], 0.40);
  const zxBikes = spawn(zxEdges.length ? zxEdges : driveEdges, 16, [4.2, 6.2], 0.42);

  // Stadium joggers running laps on Nantou County Stadium leveled true-oval red track
  const [stX, stZ] = ll2xz(23.90523, 120.68193);
  let stMaxH = H(stX, stZ);
  for (let dx = -58; dx <= 58; dx += 29) {
    for (let dz = -85; dz <= 85; dz += 28) stMaxH = Math.max(stMaxH, H(stX + dx, stZ + dz));
  }
  const stY = stMaxH + 1.65;
  const stRot = 0.275, stCos = Math.cos(stRot), stSin = Math.sin(stRot);
  const runners = Array.from({ length: 16 }, (_, i) => ({
    s: (i / 16), // normalized perimeter progress [0, 1)
    laneR: 35.5 + (i % 4) * 3.1,
    speed: 0.016 + r() * 0.008,
    phase: r() * 6.28,
  }));

  const carColors = ['#ff8b94', '#ffd371', '#7fd1ae', '#8ec5fc', '#f7a8d0', '#fffaf0', '#b8a9f5', '#ffa66b'].map((c) => new THREE.Color(c));
  const pedColors = ['#ff7b89', '#6ec6ff', '#ffd166', '#80d8a8', '#c39cf6', '#ff9f68', '#f5f0e6'].map((c) => new THREE.Color(c));
  const jerseyColors = ['#ff4d6d', '#3a86ff', '#ffbe0b', '#06d6a0', '#ff7b00', '#9b5de5'].map((c) => new THREE.Color(c));

  const mkMesh = (geo, count, colors, tag) => {
    const m = new THREE.InstancedMesh(geo, toon({ vertexColors: true }), count);
    m.castShadow = true;
    m.userData.agentType = tag;
    for (let i = 0; i < count; i++) m.setColorAt(i, colors ? colors[i % colors.length] : new THREE.Color('#ffffff'));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    return m;
  };

  const carMesh = mkMesh(carGeo(), cars.length, carColors, 'car');
  const scooterMesh = mkMesh(scooterGeo(), scooters.length, carColors, 'scooter');
  const busMesh = mkMesh(busGeo(), buses.length, null, 'bus');
  const pedMesh = mkMesh(pedGeo(), peds.length, pedColors, 'ped');
  const cyclistMesh = mkMesh(bikeGeo(), cyclists139.length, jerseyColors, 'cyclist139');
  const zxBikeMesh = mkMesh(bikeGeo(), zxBikes.length, pedColors, 'zxbike');
  const runnerMesh = mkMesh(pedGeo(), runners.length, jerseyColors, 'runner');

  const meshGroup = new THREE.Group();
  meshGroup.add(carMesh, scooterMesh, busMesh, pedMesh, cyclistMesh, zxBikeMesh, runnerMesh);

  // 2D Hand-Illustrated Japanese Anime Billboard Sprites (default ON!)
  const spriteGroup = new THREE.Group();
  const spriteClickables = [];
  const carTex = ['#ff8b94', '#ffd371', '#7fd1ae', '#8ec5fc', '#f7a8d0'].map(makeCarTexture);
  const busTex = makeBusTexture();
  const scootTex = ['#7fd1ae', '#ffd371', '#ff8b94', '#8ec5fc'].map(makeScooterTexture);
  const cycTex = ['#ff4d6d', '#3a86ff', '#ffbe0b', '#06d6a0'].map(makeCyclistTexture);
  const pedTex = [
    makeChibiPersonTexture('#ff7b89', '#4a352a'),
    makeChibiPersonTexture('#6ec6ff', '#3a2d28'),
    makeChibiPersonTexture('#ffd166', '#5c3c28'),
    makeChibiPersonTexture('#80d8a8', '#3e2d25'),
    makeChibiPersonTexture('#c39cf6', '#4a352a'),
  ];

  function attachSprites(list, textures, w, h, tag, clickable = true) {
    const mats = (Array.isArray(textures) ? textures : [textures]).map((map) => new THREE.SpriteMaterial({ map, transparent: true }));
    list.forEach((a, i) => {
      const sp = new THREE.Sprite(mats[i % mats.length]);
      sp.scale.set(w, h, 1);
      sp.center.set(0.5, 0.05);
      sp.userData = { agentType: tag, agentIndex: i };
      spriteGroup.add(sp);
      a._sp = sp;
      if (clickable) spriteClickables.push(sp);
    });
  }

  attachSprites(cars, carTex, 14, 10.5, 'car', true);
  attachSprites(scooters, scootTex, 10.5, 10.5, 'scooter', true);
  attachSprites(buses, busTex, 21, 13.5, 'bus', true);
  attachSprites(peds, pedTex, 8.2, 9.5, 'ped', false);
  attachSprites(cyclists139, cycTex, 11.5, 11.5, 'cyclist139', true);
  attachSprites(zxBikes, cycTex, 11, 11, 'zxbike', true);
  attachSprites(runners, pedTex, 8.5, 9.8, 'runner', false);

  let spriteMode = true;
  meshGroup.visible = false;
  spriteGroup.visible = true;

  const group = new THREE.Group();
  group.add(meshGroup, spriteGroup);

  const dummy = new THREE.Object3D();

  function stepGroup(list, mesh, allowSet, dt, t, bobAmp = 0, nameFilter = null, scale = 1) {
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      a.s += a.dir * a.speed * dt;
      if (a.s < 0 || a.s > a.edge.len) nextEdge(graph, a, allowSet, r, nameFilter);
      const st = sampleEdge(a.edge, Math.min(a.edge.len, Math.max(0, a.s)));
      const fx = st.tx * a.dir, fz = st.tz * a.dir;
      const rx = -fz, rz = fx;
      const off = a.edge.w * a.lane;
      const bob = bobAmp ? Math.abs(Math.sin(t * 8 + a.phase)) * bobAmp : 0;
      const px = st.x + rx * off, py = st.y + 0.6 + bob, pz = st.z + rz * off;
      a.pos.set(px, py, pz);
      a.yaw = Math.atan2(fx, fz);
      if (spriteMode) {
        if (a._sp) a._sp.position.set(px, py, pz);
      } else {
        dummy.position.set(px, py, pz);
        dummy.rotation.set(0, a.yaw, 0);
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
    }
    if (!spriteMode) mesh.instanceMatrix.needsUpdate = true;
  }

  function stepRunners(dt, t) {
    const hs = 36;
    for (let i = 0; i < runners.length; i++) {
      const rn = runners[i];
      const R = rn.laneR;
      const straight = hs * 2;
      const arc = Math.PI * R;
      const perim = 2 * straight + 2 * arc;
      rn.s = (rn.s + rn.speed * dt) % 1;
      let d = rn.s * perim;
      let lx, lz, ltx, ltz;
      if (d < straight) {
        lx = R; lz = -hs + d; ltx = 0; ltz = 1;
      } else if (d < straight + arc) {
        const a = ((d - straight) / arc) * Math.PI; // 0 -> PI
        lx = Math.cos(a) * R; lz = hs + Math.sin(a) * R;
        ltx = -Math.sin(a); ltz = Math.cos(a);
      } else if (d < 2 * straight + arc) {
        lx = -R; lz = hs - (d - straight - arc); ltx = 0; ltz = -1;
      } else {
        const a = Math.PI + ((d - 2 * straight - arc) / arc) * Math.PI;
        lx = Math.cos(a) * R; lz = -hs + Math.sin(a) * R;
        ltx = -Math.sin(a); ltz = Math.cos(a);
      }
      // Rotate by stRot around Y: x' = lx*cos + lz*sin, z' = -lx*sin + lz*cos
      const px = stX + lx * stCos + lz * stSin;
      const pz = stZ - lx * stSin + lz * stCos;
      const tx = ltx * stCos + ltz * stSin;
      const tz = -ltx * stSin + ltz * stCos;
      const bob = Math.abs(Math.sin(t * 10 + rn.phase)) * 0.65;
      if (spriteMode) {
        if (rn._sp) rn._sp.position.set(px, stY + bob, pz);
      } else {
        dummy.position.set(px, stY + bob, pz);
        dummy.rotation.set(0, Math.atan2(tx, tz), 0);
        dummy.scale.set(1.9, 1.9, 1.9);
        dummy.updateMatrix();
        runnerMesh.setMatrixAt(i, dummy.matrix);
      }
    }
    if (!spriteMode) runnerMesh.instanceMatrix.needsUpdate = true;
  }

  const pools = { bus: buses, cyclist139: cyclists139, zxbike: zxBikes, scooter: scooters, car: cars };

  return {
    group,
    get clickable() { return spriteMode ? spriteClickables : [busMesh, cyclistMesh, zxBikeMesh, scooterMesh, carMesh]; },
    get spriteMode() { return spriteMode; },
    setSpriteMode(on) {
      spriteMode = on;
      spriteGroup.visible = on;
      meshGroup.visible = !on;
    },
    getAgent(type, index) {
      const list = pools[type];
      if (!list || !list.length) return null;
      return list[((index % list.length) + list.length) % list.length];
    },
    update(dt, t) {
      stepGroup(cars, carMesh, DRIVE, dt, t, 0, null, 1.65);
      stepGroup(scooters, scooterMesh, DRIVE, dt, t, 0.14, null, 1.85);
      stepGroup(buses, busMesh, DRIVE, dt, t, 0, null, 1.4);
      stepGroup(peds, pedMesh, WALK, dt, t, 0.55, null, 2.0);
      stepGroup(cyclists139, cyclistMesh, DRIVE, dt, t, 0.18, route139Filter, 2.0);
      stepGroup(zxBikes, zxBikeMesh, DRIVE, dt, t, 0.16, zxFilter, 1.95);
      stepRunners(dt, t);
    },
  };
}
