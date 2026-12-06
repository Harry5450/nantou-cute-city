// Real-intersection animated Traffic Lights (紅綠燈) and Taiwanese colorful
// vertical street signs (7-11 / FamilyMart / Tea / Snack shop style) along downtown roads.
import * as THREE from 'three';
import { H, rng } from './geo.js';
import { toon } from './build.js';

function makeSignTexture(bg, stripe1, stripe2, label) {
  const cv = document.createElement('canvas');
  cv.width = 64; cv.height = 160;
  const g = cv.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 64, 160);
  if (stripe1) { g.fillStyle = stripe1; g.fillRect(0, 12, 64, 16); }
  if (stripe2) { g.fillStyle = stripe2; g.fillRect(0, 132, 64, 16); }
  g.strokeStyle = '#4a372d'; g.lineWidth = 4; g.strokeRect(2, 2, 60, 156);
  g.fillStyle = '#3b2b23';
  g.font = 'bold 24px "Noto Sans TC", sans-serif';
  g.textAlign = 'center';
  const chars = [...label];
  chars.forEach((ch, i) => g.fillText(ch, 32, 56 + i * 28));
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildStreetLife(graph) {
  const group = new THREE.Group();
  const night = [];
  const r = rng(8888);

  // -------------------------------------------------------------------------
  // 1. Animated Traffic Lights at real major intersections
  // -------------------------------------------------------------------------
  const MAJOR_SET = new Set(['primary', 'secondary', 'tertiary']);
  const placed = [];
  const redLights = [], yellowLights = [], greenLights = [];
  const poleMat = toon({ color: '#4f5866' });
  const boxMat = toon({ color: '#383f4a' });

  // Two shared phase groups (phase A vs phase B) for cheap uniform updates
  const phases = [0, 1].map(() => ({
    r: new THREE.MeshBasicMaterial({ color: '#ff4242' }),
    y: new THREE.MeshBasicMaterial({ color: '#443820' }),
    g: new THREE.MeshBasicMaterial({ color: '#244a32' }),
  }));

  const poleGeo = new THREE.CylinderGeometry(0.28, 0.35, 9.5, 6);
  const armGeo = new THREE.BoxGeometry(5.5, 0.35, 0.35);
  const headGeo = new THREE.BoxGeometry(3.2, 1.3, 0.8);
  const lensGeo = new THREE.SphereGeometry(0.38, 6, 6);

  for (const [nodeId, list] of graph.adj) {
    if (placed.length >= 26) break;
    const majorCnt = list.filter((e) => MAJOR_SET.has(e.c)).length;
    if (majorCnt < 3) continue;
    const [x, z] = graph.nodes[nodeId];
    if (placed.some(([px, pz]) => Math.hypot(px - x, pz - z) < 150)) continue;
    placed.push([x, z]);

    const y = H(x, z);
    const ph = phases[placed.length % 2];
    const tl = new THREE.Group();
    const pole = new THREE.Mesh(poleGeo, poleMat); pole.position.set(6, 4.75, 6); tl.add(pole);
    const arm = new THREE.Mesh(armGeo, poleMat); arm.position.set(3.5, 9.2, 6); tl.add(arm);
    const head = new THREE.Mesh(headGeo, boxMat); head.position.set(2.2, 9.2, 6); tl.add(head);
    const lr = new THREE.Mesh(lensGeo, ph.r); lr.position.set(1.2, 9.2, 6.45); tl.add(lr);
    const ly = new THREE.Mesh(lensGeo, ph.y); ly.position.set(2.2, 9.2, 6.45); tl.add(ly);
    const lg = new THREE.Mesh(lensGeo, ph.g); lg.position.set(3.2, 9.2, 6.45); tl.add(lg);
    tl.position.set(x, y, z);
    group.add(tl);
    redLights.push(lr); yellowLights.push(ly); greenLights.push(lg);
  }

  // -------------------------------------------------------------------------
  // 2. Taiwanese Colorful Vertical Street Signs (超商 / 手搖飲 / 意麵 / 烘焙)
  // -------------------------------------------------------------------------
  const SIGN_STYLES = [
    makeSignTexture('#ffffff', '#ff7b29', '#2e9e5b', '超商'), // 7-11 vibe
    makeSignTexture('#ffffff', '#39a0ed', '#3cb371', '全家'), // FamilyMart vibe
    makeSignTexture('#ffe97f', '#5c9cd4', '#5c9cd4', '茶飲'), // Bubble tea
    makeSignTexture('#ffe5d9', '#e65545', '#e65545', '意麵'), // Noodle shop
    makeSignTexture('#ffe8f2', '#ff85b3', '#ff85b3', '烘焙'), // Bakery
  ];
  const signMats = SIGN_STYLES.map((map) => {
    const m = toon({ map, emissive: '#fff4d6', emissiveIntensity: 0.12 });
    night.push(m);
    return m;
  });

  const SHOP_STREETS = ['彰南路', '中山街', '民族路', '復興路', '三和一路', '光華路', '中興路'];
  const signGeo = new THREE.BoxGeometry(1.6, 4.4, 0.35);
  const signPlaced = [];

  for (const e of graph.edges) {
    if (signPlaced.length >= 65) break;
    if (!SHOP_STREETS.some((s) => e.name.includes(s))) continue;
    const mid = e.pts[Math.floor(e.pts.length / 2)];
    if (!mid) continue;
    const [x, z] = mid;
    if (signPlaced.some(([px, pz]) => Math.hypot(px - x, pz - z) < 42)) continue;
    signPlaced.push([x, z]);

    const p0 = e.pts[0], p1 = e.pts[e.pts.length - 1];
    const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
    const l = Math.hypot(dx, dz) || 1;
    const side = r() < 0.5 ? 1 : -1;
    const off = e.w / 2 + 4.5;
    const sx = x - (dz / l) * off * side;
    const sz = z + (dx / l) * off * side;
    const sy = H(sx, sz) + 7.5 + r() * 4;
    const mesh = new THREE.Mesh(signGeo, signMats[Math.floor(r() * signMats.length)]);
    mesh.position.set(sx, sy, sz);
    mesh.rotation.y = Math.atan2(dx, dz) + Math.PI / 2;
    group.add(mesh);
  }

  return {
    group,
    night,
    update(t) {
      // 9-second realistic traffic light cycle: 4s green, 1s yellow, 4s red
      phases.forEach((ph, idx) => {
        const cyc = (t + idx * 4.5) % 9;
        const isG = cyc < 4;
        const isY = cyc >= 4 && cyc < 5;
        const isR = cyc >= 5;
        ph.g.color.set(isG ? '#3dff7e' : '#1f3b28');
        ph.y.color.set(isY ? '#ffd633' : '#3d331b');
        ph.r.color.set(isR ? '#ff4242' : '#401f1f');
      });
    },
  };
}
