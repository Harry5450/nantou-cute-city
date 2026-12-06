// Curated Nantou guided tour routes with glowing 3D dashed trails over real terrain.
import * as THREE from 'three';
import { H } from './geo.js';

export const TOURS = [
  {
    id: 'food_heritage',
    nameZh: '🍜 市區老街美食＆夜市巡禮',
    nameEn: '🍜 Downtown Old Street & Night Market',
    color: '#ff7b54',
    stops: ['roundabout', 'noodle', 'temple', 'academy', 'tax', 'cityhall', 'bawan', 'sanhe_nm', 'gov', 'lumei_bridge'],
  },
  {
    id: 'zx_bagua',
    nameZh: '🌿 中興新村・大橋＆八卦山一日遊',
    nameEn: '🌿 Zhongxing, Bridges & Bagua Tour',
    color: '#38b6ff',
    stops: ['zx_gate', 'zx_prov', 'zx_hall', 'zx_walk', 'laohu', 'icebrick', 'zushi_bridge', 'winery', 'sunnyhills', 'cypress', 'skybridge'],
  },
];

export function buildTourVisuals(anchors) {
  const group = new THREE.Group();
  const byId = new Map(anchors.map((a) => [a.L.id, a]));
  const trails = new Map();

  for (const tour of TOURS) {
    const pts = [];
    const stopAnchors = [];
    for (const id of tour.stops) {
      const a = byId.get(id);
      if (!a) continue;
      stopAnchors.push(a);
    }
    // Interpolate smooth elevated curve following terrain height between stops
    for (let i = 0; i < stopAnchors.length - 1; i++) {
      const A = stopAnchors[i].pos, B = stopAnchors[i + 1].pos;
      const steps = 18;
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        const x = A.x + (B.x - A.x) * t;
        const z = A.z + (B.z - A.z) * t;
        const arc = Math.sin(t * Math.PI) * 18;
        pts.push(new THREE.Vector3(x, H(x, z) + 22 + arc, z));
      }
    }
    if (stopAnchors.length) {
      const last = stopAnchors[stopAnchors.length - 1].pos;
      pts.push(new THREE.Vector3(last.x, H(last.x, last.z) + 22, last.z));
    }

    const trailGroup = new THREE.Group();
    trailGroup.visible = false;

    if (pts.length >= 2) {
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, pts.length * 2, 2.2, 6, false),
        new THREE.MeshBasicMaterial({ color: tour.color, transparent: true, opacity: 0.88 })
      );
      trailGroup.add(tube);

      // Glowing floating waypoint beads moving along the route
      const beadCount = 24;
      const beadGeo = new THREE.SphereGeometry(4.2, 8, 6);
      const beadMat = new THREE.MeshBasicMaterial({ color: '#fff8d6' });
      const beads = new THREE.InstancedMesh(beadGeo, beadMat, beadCount);
      trailGroup.add(beads);
      trailGroup.userData = { curve, beads, beadCount };
    }

    group.add(trailGroup);
    trails.set(tour.id, { tour, stopAnchors, trailGroup });
  }

  const dummy = new THREE.Object3D();
  let activeId = null;

  return {
    group,
    setActive(tourId) {
      activeId = tourId;
      for (const [id, item] of trails) {
        item.trailGroup.visible = id === tourId;
      }
      return tourId ? trails.get(tourId) : null;
    },
    getTrail(tourId) { return trails.get(tourId); },
    update(t) {
      if (!activeId) return;
      const item = trails.get(activeId);
      if (!item || !item.trailGroup.userData.curve) return;
      const { curve, beads, beadCount } = item.trailGroup.userData;
      for (let i = 0; i < beadCount; i++) {
        const u = (i / beadCount + t * 0.04) % 1;
        const p = curve.getPointAt(u);
        dummy.position.copy(p);
        const s = 0.85 + Math.sin(t * 5 + i) * 0.25;
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        beads.setMatrixAt(i, dummy.matrix);
      }
      beads.instanceMatrix.needsUpdate = true;
    },
  };
}
