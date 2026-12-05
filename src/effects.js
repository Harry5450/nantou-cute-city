// Nantou Lantern Festival (南投燈會) 3D Fireworks, Sky Lanterns,
// Seasonal Weather Particles (Blossom Petals / Rain), and Walkable Chibi Avatar.
import * as THREE from 'three';
import { ll2xz, H } from './geo.js';
import { toon } from './build.js';

export function buildFestivalEffects() {
  const group = new THREE.Group();
  const [rx, rz] = ll2xz(23.9102, 120.6952);
  const ry = H(rx, rz);

  // Floating glowing Sky Lanterns (天燈) over Maoluo River
  const lanterns = [];
  const lGeo = new THREE.CylinderGeometry(1.6, 1.1, 2.8, 6);
  const lMat = toon({ color: '#ffcf6b', emissive: '#ff8a2b', emissiveIntensity: 1.4 });
  const lanternGroup = new THREE.Group();
  lanternGroup.visible = false;
  for (let i = 0; i < 28; i++) {
    const m = new THREE.Mesh(lGeo, lMat);
    const ox = (Math.random() - 0.5) * 320;
    const oz = (Math.random() - 0.5) * 360;
    const h0 = Math.random() * 140;
    m.position.set(rx + ox, ry + 15 + h0, rz + oz);
    m.userData = { ox, oz, h0, spd: 5 + Math.random() * 5, phase: Math.random() * 6.28 };
    lanternGroup.add(m);
    lanterns.push(m);
  }
  group.add(lanternGroup);

  // 3D Particle Fireworks (煙火)
  const bursts = [];
  const COLORS = ['#ff5978', '#ffd166', '#56cfe1', '#b8f280', '#ff9f1c', '#d88cff'];
  const pGeo = new THREE.SphereGeometry(1.4, 5, 4);

  function spawnFirework(cx = rx + (Math.random() - 0.5) * 240, cz = rz + (Math.random() - 0.5) * 240) {
    const cy = H(cx, cz) + 85 + Math.random() * 75;
    const col = COLORS[Math.floor(Math.random() * COLORS.length)];
    const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 1 });
    const count = 26;
    const mesh = new THREE.InstancedMesh(pGeo, mat, count);
    const dirs = [];
    for (let i = 0; i < count; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const spd = 28 + Math.random() * 24;
      dirs.push(new THREE.Vector3(Math.sin(ph) * Math.cos(th) * spd, Math.cos(ph) * spd, Math.sin(ph) * Math.sin(th) * spd));
    }
    group.add(mesh);
    bursts.push({ mesh, mat, origin: new THREE.Vector3(cx, cy, cz), dirs, age: 0, life: 1.6 });
  }

  // Seasonal Atmosphere Particles: 0 = clear, 1 = 🌸 petals, 2 = 🌧️ rain
  const PCOUNT = 220;
  const petalGeo = new THREE.PlaneGeometry(2.2, 1.4);
  const petalMat = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, PCOUNT);
  const petalCols = ['#ffb7d5', '#ffd166', '#ffe3ec', '#ff9ec4'].map((c) => new THREE.Color(c));
  for (let i = 0; i < PCOUNT; i++) petalMesh.setColorAt(i, petalCols[i % petalCols.length]);
  petalMesh.visible = false;
  group.add(petalMesh);

  const rainGeo = new THREE.CylinderGeometry(0.18, 0.18, 12, 4);
  const rainMat = new THREE.MeshBasicMaterial({ color: '#b8e3ff', transparent: true, opacity: 0.72 });
  const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, PCOUNT);
  rainMesh.visible = false;
  group.add(rainMesh);

  const pSeeds = Array.from({ length: PCOUNT }, () => ({
    ox: (Math.random() - 0.5) * 900,
    oz: (Math.random() - 0.5) * 900,
    y: Math.random() * 260,
    spd: 0.7 + Math.random() * 0.7,
    ph: Math.random() * 6.28,
  }));

  // Walkable Chibi Player Avatar (自由散步小人)
  const player = new THREE.Group();
  const pBody = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.45, 2.8, 10), toon({ color: '#ff6b6b' }));
  pBody.position.y = 1.6; player.add(pBody);
  const pHead = new THREE.Mesh(new THREE.SphereGeometry(1.35, 12, 10), toon({ color: '#ffe1c6' }));
  pHead.position.y = 3.9; player.add(pHead);
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.3, 12), toon({ color: '#f7d372' }));
  hatBrim.position.y = 4.9; player.add(hatBrim);
  const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 1.1, 12), toon({ color: '#f7d372' }));
  hatTop.position.y = 5.5; player.add(hatTop);
  const hatRibbon = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.3, 12), toon({ color: '#e64545' }));
  hatRibbon.position.y = 5.1; player.add(hatRibbon);
  const pRing = new THREE.Mesh(new THREE.RingGeometry(2.2, 3.0, 18), new THREE.MeshBasicMaterial({ color: '#ffe066', side: THREE.DoubleSide }));
  pRing.rotation.x = -Math.PI / 2; pRing.position.y = 0.25; player.add(pRing);
  player.visible = false;
  group.add(player);

  let festivalOn = false;
  let seasonMode = 0; // 0 clear, 1 blossom, 2 rain
  let timer = 0;
  const dummy = new THREE.Object3D();

  return {
    group,
    player,
    get active() { return festivalOn; },
    get season() { return seasonMode; },
    setFestival(on) {
      festivalOn = on;
      lanternGroup.visible = on;
      if (on) { spawnFirework(); spawnFirework(); }
    },
    setSeason(mode) {
      seasonMode = mode % 3;
      petalMesh.visible = seasonMode === 1;
      rainMesh.visible = seasonMode === 2;
    },
    triggerBurst(x, z) {
      spawnFirework(x, z);
    },
    update(dt, t, center) {
      if (festivalOn) {
        for (const m of lanterns) {
          const u = m.userData;
          m.position.y += u.spd * dt;
          m.position.x = rx + u.ox + Math.sin(t * 0.8 + u.phase) * 12;
          if (m.position.y > ry + 200) m.position.y = ry + 12;
        }
        timer += dt;
        if (timer > 1.35) { timer = 0; spawnFirework(); }
      }

      if (seasonMode === 1 && center) {
        for (let i = 0; i < PCOUNT; i++) {
          const p = pSeeds[i];
          p.y -= 26 * p.spd * dt;
          if (p.y < 0) p.y = 260;
          dummy.position.set(center.x + p.ox + Math.sin(t * 1.5 + p.ph) * 18, center.y + p.y, center.z + p.oz + Math.cos(t * 1.2 + p.ph) * 14);
          dummy.rotation.set(t * 1.5 + p.ph, t * 2 + p.ph, p.ph);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          petalMesh.setMatrixAt(i, dummy.matrix);
        }
        petalMesh.instanceMatrix.needsUpdate = true;
      } else if (seasonMode === 2 && center) {
        for (let i = 0; i < PCOUNT; i++) {
          const p = pSeeds[i];
          p.y -= 240 * p.spd * dt;
          if (p.y < 0) p.y = 260;
          dummy.position.set(center.x + p.ox, center.y + p.y, center.z + p.oz);
          dummy.rotation.set(0, 0, 0.14);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          rainMesh.setMatrixAt(i, dummy.matrix);
        }
        rainMesh.instanceMatrix.needsUpdate = true;
      }

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.age += dt;
        const k = b.age / b.life;
        if (k >= 1) {
          group.remove(b.mesh);
          b.mat.dispose();
          bursts.splice(i, 1);
          continue;
        }
        b.mat.opacity = Math.max(0, 1 - k * k);
        const s = 1.2 - k * 0.7;
        for (let j = 0; j < b.dirs.length; j++) {
          const d = b.dirs[j];
          dummy.position.set(
            b.origin.x + d.x * b.age * 0.9,
            b.origin.y + d.y * b.age * 0.9 - 14 * b.age * b.age,
            b.origin.z + d.z * b.age * 0.9
          );
          dummy.scale.set(s, s, s);
          dummy.updateMatrix();
          b.mesh.setMatrixAt(j, dummy.matrix);
        }
        b.mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
