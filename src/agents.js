// Cute animated agents moving along the real OSM road graph:
// cars, scooters, Nantou buses, pedestrians, Route 139 Bagua cyclists,
// Zhongxing New Village leisure bikes, and Nantou Stadium track runners.
import * as THREE from 'three';
import { rng, ll2xz, H } from './geo.js';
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

function bikeGeo() {
  const w1 = new THREE.CylinderGeometry(0.42, 0.42, 0.18, 8); w1.rotateZ(Math.PI / 2); w1.translate(0, 0.42, 0.75);
  const w2 = new THREE.CylinderGeometry(0.42, 0.42, 0.18, 8); w2.rotateZ(Math.PI / 2); w2.translate(0, 0.42, -0.75);
  const frame = new THREE.BoxGeometry(0.22, 0.5, 1.4); frame.translate(0, 0.85, 0);
  const torso = new THREE.CylinderGeometry(0.32, 0.36, 0.95, 7); torso.rotateX(0.35); torso.translate(0, 1.55, 0.1);
  const helmet = new THREE.SphereGeometry(0.4, 8, 8); helmet.translate(0, 2.2, 0.25);
  return mergeGeos([
    { geo: w1, color: '#2f3540' },
    { geo: w2, color: '#2f3540' },
    { geo: frame, color: '#f5f5f5' },
    { geo: torso, color: '#ffffff' },
    { geo: helmet, color: '#ffd447' },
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

  const cars = spawn(driveEdges, 140, [9, 17], 0.24);
  const scooters = spawn(driveEdges, 110, [7, 13], 0.36);
  const buses = spawn(majorEdges.length ? majorEdges : driveEdges, 20, [8, 12], 0.22);
  const peds = spawn(walkEdges.length ? walkEdges : driveEdges, 180, [1.4, 2.3], 0.52);
  const cyclists139 = spawn(route139Edges.length ? route139Edges : driveEdges, 18, [5.5, 8.5], 0.40);
  const zxBikes = spawn(zxEdges.length ? zxEdges : driveEdges, 16, [4.2, 6.2], 0.42);

  // Stadium joggers running laps on Nantou County Stadium red oval track
  const [stX, stZ] = ll2xz(23.90523, 120.68193);
  const stY = H(stX, stZ) + 0.9;
  const runners = Array.from({ length: 16 }, (_, i) => ({
    angle: (i / 16) * Math.PI * 2,
    laneR: 45 + (i % 4) * 3.2,
    speed: 0.08 + r() * 0.05,
    phase: r() * 6.28,
  }));

  const carColors = ['#ff8b94', '#ffd371', '#7fd1ae', '#8ec5fc', '#f7a8d0', '#ffffff', '#b8a9f5', '#ffa66b'].map((c) => new THREE.Color(c));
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

  const group = new THREE.Group();
  group.add(carMesh, scooterMesh, busMesh, pedMesh, cyclistMesh, zxBikeMesh, runnerMesh);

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
      const bob = bobAmp ? Math.abs(Math.sin(t * 7 + a.phase)) * bobAmp : 0;
      const px = st.x + rx * off, py = st.y + 0.6 + bob, pz = st.z + rz * off;
      a.pos.set(px, py, pz);
      a.yaw = Math.atan2(fx, fz);
      dummy.position.set(px, py, pz);
      dummy.rotation.set(0, a.yaw, 0);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  function stepRunners(dt, t) {
    for (let i = 0; i < runners.length; i++) {
      const rn = runners[i];
      rn.angle += rn.speed * dt;
      const rx = rn.laneR * 1.25, rz = rn.laneR * 0.78;
      const px = stX + Math.cos(rn.angle) * rx;
      const pz = stZ + Math.sin(rn.angle) * rz;
      const tx = -Math.sin(rn.angle) * rx, tz = Math.cos(rn.angle) * rz;
      const bob = Math.abs(Math.sin(t * 10 + rn.phase)) * 0.45;
      dummy.position.set(px, stY + bob, pz);
      dummy.rotation.set(0, Math.atan2(tx, tz), 0);
      dummy.scale.set(1.2, 1.2, 1.2);
      dummy.updateMatrix();
      runnerMesh.setMatrixAt(i, dummy.matrix);
    }
    runnerMesh.instanceMatrix.needsUpdate = true;
  }

  const pools = { bus: buses, cyclist139: cyclists139, zxbike: zxBikes, scooter: scooters, car: cars };

  return {
    group,
    clickable: [busMesh, cyclistMesh, zxBikeMesh, scooterMesh, carMesh],
    getAgent(type, index) {
      const list = pools[type];
      if (!list || !list.length) return null;
      return list[((index % list.length) + list.length) % list.length];
    },
    update(dt, t) {
      stepGroup(cars, carMesh, DRIVE, dt, t, 0);
      stepGroup(scooters, scooterMesh, DRIVE, dt, t, 0.08);
      stepGroup(buses, busMesh, DRIVE, dt, t, 0);
      stepGroup(peds, pedMesh, WALK, dt, t, 0.32);
      stepGroup(cyclists139, cyclistMesh, DRIVE, dt, t, 0.14, route139Filter, 1.35);
      stepGroup(zxBikes, zxBikeMesh, DRIVE, dt, t, 0.12, zxFilter, 1.3);
      stepRunners(dt, t);
    },
  };
}
