// Nantou Lantern Festival (南投燈會) 3D Fireworks & Floating Sky Lanterns over Maoluo River.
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

  let festivalOn = false;
  let timer = 0;
  const dummy = new THREE.Object3D();

  return {
    group,
    get active() { return festivalOn; },
    setFestival(on) {
      festivalOn = on;
      lanternGroup.visible = on;
      if (on) { spawnFirework(); spawnFirework(); }
    },
    triggerBurst(x, z) {
      spawnFirework(x, z);
    },
    update(dt, t) {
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
