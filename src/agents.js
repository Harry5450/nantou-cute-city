// Cute animated agents moving along the real OSM road graph:
// cars, scooters, Nantou buses, and pedestrians.
import * as THREE from 'three';
import { rng } from './geo.js';
import { toon, DRIVE, WALK, edgeY } from './build.js';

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

function nextEdge(graph, agent, allowSet, r) {
  const node = agent.dir > 0 ? agent.edge.b : agent.edge.a;
  const cands = (graph.adj.get(node) || []).filter((e) => {
    if (!allowSet.has(e.c) || e.len < 2) return false;
    if (e.oneway && e.a !== node) return false;
    return true;
  });
  const noBack = cands.filter((e) => e.id !== agent.edge.id);
  const pool = noBack.length ? noBack : cands;
  if (!pool.length) { agent.dir *= -1; return; }
  const pick = pool[Math.floor(r() * pool.length)];
  agent.edge = pick;
  agent.dir = pick.a === node ? 1 : -1;
  agent.s = agent.dir > 0 ? 0 : pick.len;
}

function mergeGeos(parts) {
  // parts: [{ geo, color }]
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

function carGeo() {
  const body = new THREE.BoxGeometry(2.1, 1.0, 3.8); body.translate(0, 0.85, 0);
  const cab = new THREE.BoxGeometry(1.75, 0.85, 2.0); cab.translate(0, 1.65, -0.15);
  const parts = [{ geo: body, color: '#ffffff' }, { geo: cab, color: '#d4f0ff' }];
  for (const [x, z] of [[-1.0, -1.1], [1.0, -1.1], [-1.0, 1.1], [1.0, 1.1]]) {
    const w = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 8);
    w.rotateZ(Math.PI / 2); w.translate(x, 0.42, z);
    parts.push({ geo: w, color: '#3b3f4a' });
  }
  return mergeGeos(parts);
}

function busGeo() {
  const body = new THREE.BoxGeometry(2.6, 2.5, 8.2); body.translate(0, 1.75, 0);
  const win = new THREE.BoxGeometry(2.68, 0.9, 6.8); win.translate(0, 2.2, 0.2);
  const stripe = new THREE.BoxGeometry(2.66, 0.45, 8.25); stripe.translate(0, 1.25, 0);
  const parts = [
    { geo: body, color: '#fff8ec' },
    { geo: win, color: '#8fd1f2' },
    { geo: stripe, color: '#ff8a5b' },
  ];
  for (const [x, z] of [[-1.25, -2.5], [1.25, -2.5], [-1.25, 2.5], [1.25, 2.5]]) {
    const w = new THREE.CylinderGeometry(0.52, 0.52, 0.35, 8);
    w.rotateZ(Math.PI / 2); w.translate(x, 0.52, z);
    parts.push({ geo: w, color: '#3b3f4a' });
  }
  return mergeGeos(parts);
}

function scooterGeo() {
  const body = new THREE.BoxGeometry(0.75, 0.85, 1.8); body.translate(0, 0.65, 0);
  const rider = new THREE.CylinderGeometry(0.32, 0.38, 0.95, 8); rider.translate(0, 1.45, -0.1);
  const head = new THREE.SphereGeometry(0.38, 10, 8); head.translate(0, 2.15, -0.1);
  return mergeGeos([
    { geo: body, color: '#ffffff' },
    { geo: rider, color: '#6ba8e5' },
    { geo: head, color: '#ffd966' },
  ]);
}

function pedGeo() {
  const body = new THREE.CylinderGeometry(0.32, 0.42, 1.0, 8); body.translate(0, 0.65, 0);
  const head = new THREE.SphereGeometry(0.4, 10, 8); head.translate(0, 1.45, 0);
  return mergeGeos([
    { geo: body, color: '#ffffff' },
    { geo: head, color: '#ffe1c6' },
  ]);
}

export function buildAgents(graph) {
  const r = rng(2026);
  const driveEdges = graph.edges.filter((e) => DRIVE.has(e.c) && e.len > 6);
  const majorEdges = driveEdges.filter((e) => e.w >= 9);
  const walkEdges = graph.edges.filter((e) => WALK.has(e.c) && e.len > 4);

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
      });
    }
    return list;
  };

  const cars = spawn(driveEdges, 140, [9, 17], 0.24);
  const scooters = spawn(driveEdges, 110, [7, 13], 0.36);
  const buses = spawn(majorEdges.length ? majorEdges : driveEdges, 18, [8, 12], 0.22);
  const peds = spawn(walkEdges.length ? walkEdges : driveEdges, 180, [1.4, 2.3], 0.52);

  const carColors = ['#ff8b94', '#ffd371', '#7fd1ae', '#8ec5fc', '#f7a8d0', '#ffffff', '#b8a9f5', '#ffa66b'].map((c) => new THREE.Color(c));
  const pedColors = ['#ff7b89', '#6ec6ff', '#ffd166', '#80d8a8', '#c39cf6', '#ff9f68', '#f5f0e6'].map((c) => new THREE.Color(c));

  const mkMesh = (geo, count, colors) => {
    const m = new THREE.InstancedMesh(geo, toon({ vertexColors: true }), count);
    m.castShadow = true;
    for (let i = 0; i < count; i++) m.setColorAt(i, colors ? colors[i % colors.length] : new THREE.Color('#ffffff'));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    return m;
  };

  const carMesh = mkMesh(carGeo(), cars.length, carColors);
  const scooterMesh = mkMesh(scooterGeo(), scooters.length, carColors);
  const busMesh = mkMesh(busGeo(), buses.length, null);
  const pedMesh = mkMesh(pedGeo(), peds.length, pedColors);

  const group = new THREE.Group();
  group.add(carMesh, scooterMesh, busMesh, pedMesh);

  const dummy = new THREE.Object3D();

  function stepGroup(list, mesh, allowSet, dt, t, bobAmp = 0) {
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      a.s += a.dir * a.speed * dt;
      if (a.s < 0 || a.s > a.edge.len) nextEdge(graph, a, allowSet, r);
      const st = sampleEdge(a.edge, Math.min(a.edge.len, Math.max(0, a.s)));
      const fx = st.tx * a.dir, fz = st.tz * a.dir;
      // Taiwan drives on the right: right normal of (fx, fz) is (-fz, fx)
      const rx = -fz, rz = fx;
      const off = a.edge.w * a.lane;
      const bob = bobAmp ? Math.abs(Math.sin(t * 7 + a.phase)) * bobAmp : 0;
      dummy.position.set(st.x + rx * off, st.y + 0.6 + bob, st.z + rz * off);
      dummy.rotation.set(0, Math.atan2(fx, fz), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  return {
    group,
    update(dt, t) {
      stepGroup(cars, carMesh, DRIVE, dt, t, 0);
      stepGroup(scooters, scooterMesh, DRIVE, dt, t, 0.08);
      stepGroup(buses, busMesh, DRIVE, dt, t, 0);
      stepGroup(peds, pedMesh, WALK, dt, t, 0.32);
    },
  };
}
