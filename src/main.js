import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { X0, X1, Z0, Z1, H, ll2xz } from './geo.js';
import {
  uniforms, buildTerrain, buildGraph, buildRoads,
  buildBuildings, buildTrees, buildClouds,
} from './build.js';
import { LANDMARKS, prepareLandmarks, buildLandmarks } from './landmarks.js';
import { buildAgents } from './agents.js';

// ---------------------------------------------------------------------------
// Renderer, Scene, Orthographic Isometric Camera
// ---------------------------------------------------------------------------
const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#a7dcfa');
scene.fog = new THREE.Fog('#c8ebff', 5000, 16000);

const frustum = 2800;
function makeCamera() {
  const aspect = window.innerWidth / window.innerHeight;
  return new THREE.OrthographicCamera(
    (-frustum * aspect) / 2, (frustum * aspect) / 2,
    frustum / 2, -frustum / 2,
    -6000, 22000
  );
}
const camera = makeCamera();

// Start centered on Nantou City core (配天宮 / 藍田書院 / 南投市公所 / 縣政府)
const [cx0, cz0] = ll2xz(23.908, 120.687);
const startTarget = new THREE.Vector3(cx0, H(cx0, cz0), cz0);
camera.position.set(cx0 + 1800, startTarget.y + 1850, cz0 + 1800);
camera.zoom = 1.45;
camera.updateProjectionMatrix();

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(startTarget);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minZoom = 0.3;
controls.maxZoom = 14;
controls.maxPolarAngle = Math.PI * 0.44;
controls.minPolarAngle = Math.PI * 0.14;
controls.screenSpacePanning = false;
controls.update();

// ---------------------------------------------------------------------------
// Lighting
// ---------------------------------------------------------------------------
const hemi = new THREE.HemisphereLight('#d6f2ff', '#9fc98b', 0.85);
scene.add(hemi);

const sun = new THREE.DirectionalLight('#fff6df', 1.45);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 2.0;
const sd = 2600;
sun.shadow.camera.left = -sd; sun.shadow.camera.right = sd;
sun.shadow.camera.top = sd; sun.shadow.camera.bottom = -sd;
sun.shadow.camera.near = 100; sun.shadow.camera.far = 9500;
scene.add(sun);
scene.add(sun.target);

// ---------------------------------------------------------------------------
// Build World from Real OSM + Overture + DEM Data
// ---------------------------------------------------------------------------
const { mesh: terrain, skirt } = buildTerrain();
scene.add(terrain, skirt);

const graph = buildGraph();
const { mesh: roadMesh, rails: bridgeRails } = buildRoads(graph);
scene.add(roadMesh, bridgeRails);

const overrides = prepareLandmarks();
const buildings = buildBuildings(overrides);
scene.add(buildings.walls, buildings.roofs, buildings.lines, buildings.tanks);

const trees = buildTrees(graph);
scene.add(trees);

const landmarks = buildLandmarks(buildings.info);
scene.add(landmarks.group);

const clouds = buildClouds();
scene.add(clouds);

const agents = buildAgents(graph);
scene.add(agents.group);

// ---------------------------------------------------------------------------
// Landmark Badges, Category Filter Tabs & Story Card
// ---------------------------------------------------------------------------
const labelsEl = document.getElementById('labels');
const chipsEl = document.getElementById('landmark-chips');
const cardEl = document.getElementById('info-card');
const cardTitle = document.getElementById('card-title');
const cardDesc = document.getElementById('card-desc');
document.getElementById('card-close').addEventListener('click', () => { cardEl.style.display = 'none'; });

let showLabels = true;
let activeCat = 'all';

function selectLandmark(anchor) {
  flyTo(anchor.pos, anchor.zoom || 5);
  cardTitle.textContent = `${anchor.L.emoji} ${anchor.L.name}`;
  cardDesc.textContent = anchor.L.desc || '';
  cardEl.style.display = 'block';
}

const badgeMap = new Map();
const chipItems = [];

for (const a of landmarks.anchors) {
  const el = document.createElement('button');
  el.className = `pin pin-${a.L.cat || 'city'}`;
  el.innerHTML = `<span>${a.L.emoji}</span><span>${a.L.name}</span>`;
  el.addEventListener('click', () => selectLandmark(a));
  labelsEl.appendChild(el);
  badgeMap.set(a.L.id, { el, anchor: a });

  const chip = document.createElement('button');
  chip.className = `chip chip-${a.L.cat || 'city'}`;
  chip.textContent = `${a.L.emoji} ${a.L.name}`;
  chip.addEventListener('click', () => selectLandmark(a));
  chipsEl.appendChild(chip);
  chipItems.push({ chip, cat: a.L.cat || 'city' });
}

// Overview chip
const overviewChip = document.createElement('button');
overviewChip.className = 'chip chip-overview';
overviewChip.textContent = '🗺️ 南投＋中興全景';
overviewChip.addEventListener('click', () => {
  cardEl.style.display = 'none';
  const center = new THREE.Vector3((X0 + X1) / 2, H((X0 + X1) / 2, (Z0 + Z1) / 2), (Z0 + Z1) / 2);
  flyTo(center, 0.44);
});
chipsEl.prepend(overviewChip);

// Category tabs
document.querySelectorAll('[data-cat]').forEach((tab) => {
  tab.addEventListener('click', () => {
    activeCat = tab.dataset.cat;
    document.querySelectorAll('[data-cat]').forEach((t) => t.classList.toggle('active', t === tab));
    for (const item of chipItems) {
      item.chip.style.display = (activeCat === 'all' || item.cat === activeCat) ? '' : 'none';
    }
    if (activeCat === 'zx') {
      const [x, z] = ll2xz(23.952, 120.688);
      flyTo(new THREE.Vector3(x, H(x, z), z), 1.6);
    } else if (activeCat === 'city') {
      const [x, z] = ll2xz(23.908, 120.686);
      flyTo(new THREE.Vector3(x, H(x, z), z), 1.8);
    }
  });
});

// Smooth camera fly-to
let fly = null;
function flyTo(targetPos, zoom = 4) {
  const offset = camera.position.clone().sub(controls.target);
  fly = {
    t: 0,
    dur: 0.9,
    fromT: controls.target.clone(),
    toT: targetPos.clone(),
    fromP: camera.position.clone(),
    toP: targetPos.clone().add(offset),
    fromZ: camera.zoom,
    toZ: zoom,
  };
}

// ---------------------------------------------------------------------------
// Time-of-day & Weather
// ---------------------------------------------------------------------------
let hour = 10.5;
let simSpeed = 1;
const timeSlider = document.getElementById('time-slider');
const timeText = document.getElementById('time-text');

const SKY_STOPS = [
  { h: 0,  bg: '#1c2541', fog: '#243154', sun: '#7aa2f7', sunI: 0.35, hemiS: '#3b4f7a', hemiG: '#1f2b3a', hemiI: 0.55, night: 1 },
  { h: 5.5,bg: '#4b5582', fog: '#7c769d', sun: '#ffa07a', sunI: 0.65, hemiS: '#8f88b8', hemiG: '#5c5b6e', hemiI: 0.65, night: 0.55 },
  { h: 7.5,bg: '#9cd8fa', fog: '#cbeafe', sun: '#ffe8b8', sunI: 1.35, hemiS: '#d6f1ff', hemiG: '#9cc98c', hemiI: 0.85, night: 0 },
  { h: 12, bg: '#8ed2fa', fog: '#c6ebff', sun: '#fff8e6', sunI: 1.5,  hemiS: '#e0f5ff', hemiG: '#a2cf8d', hemiI: 0.9,  night: 0 },
  { h: 16.5,bg:'#a2d5f7', fog: '#dceeff', sun: '#ffdfb0', sunI: 1.35, hemiS: '#d9eeff', hemiG: '#a0c286', hemiI: 0.85, night: 0 },
  { h: 18, bg: '#f49d86', fog: '#fbc4a6', sun: '#ff965a', sunI: 1.15, hemiS: '#ffc39e', hemiG: '#8f7d76', hemiI: 0.72, night: 0.35 },
  { h: 19.5,bg:'#38436e', fog: '#48507a', sun: '#8ea8e6', sunI: 0.45, hemiS: '#536291', hemiG: '#2f374d', hemiI: 0.58, night: 0.9 },
  { h: 24, bg: '#1c2541', fog: '#243154', sun: '#7aa2f7', sunI: 0.35, hemiS: '#3b4f7a', hemiG: '#1f2b3a', hemiI: 0.55, night: 1 },
];

const cA = new THREE.Color(), cB = new THREE.Color();
function applyTime(h) {
  hour = ((h % 24) + 24) % 24;
  let i = 0;
  while (i < SKY_STOPS.length - 2 && SKY_STOPS[i + 1].h < hour) i++;
  const a = SKY_STOPS[i], b = SKY_STOPS[i + 1];
  const f = (hour - a.h) / Math.max(0.001, b.h - a.h);

  scene.background.copy(cA.set(a.bg)).lerp(cB.set(b.bg), f);
  scene.fog.color.copy(cA.set(a.fog)).lerp(cB.set(b.fog), f);
  sun.color.copy(cA.set(a.sun)).lerp(cB.set(b.sun), f);
  sun.intensity = THREE.MathUtils.lerp(a.sunI, b.sunI, f);
  hemi.color.copy(cA.set(a.hemiS)).lerp(cB.set(b.hemiS), f);
  hemi.groundColor.copy(cA.set(a.hemiG)).lerp(cB.set(b.hemiG), f);
  hemi.intensity = THREE.MathUtils.lerp(a.hemiI, b.hemiI, f);

  const night = THREE.MathUtils.lerp(a.night, b.night, f);
  uniforms.uNight.value = night;
  buildings.wallMat.emissiveIntensity = night * 0.95;
  for (const m of landmarks.night) m.emissiveIntensity = 0.15 + night * 1.3;
  clouds.userData.mat.color.copy(cA.set('#ffffff')).lerp(cB.set('#6b7ca8'), night * 0.7);

  const az = ((hour - 6) / 12) * Math.PI;
  const elevAng = Math.max(0.28, Math.sin(Math.max(0.15, Math.min(Math.PI - 0.15, az))) * 1.1);
  const R = 3800;
  sun.position.set(
    controls.target.x + Math.cos(az) * Math.cos(elevAng) * R,
    Math.sin(elevAng) * R,
    controls.target.z + 900 + Math.sin(az) * 400
  );
  sun.target.position.copy(controls.target);
  renderer.shadowMap.needsUpdate = true;

  const hh = Math.floor(hour).toString().padStart(2, '0');
  const mm = Math.floor((hour % 1) * 60).toString().padStart(2, '0');
  timeText.textContent = `${hh}:${mm}`;
  timeSlider.value = hour.toFixed(1);
}

timeSlider.addEventListener('input', (e) => applyTime(parseFloat(e.target.value)));
document.querySelectorAll('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => applyTime(parseFloat(btn.dataset.preset)));
});

const speedBtn = document.getElementById('btn-speed');
const SPEEDS = [1, 3, 0];
let spIdx = 0;
speedBtn.addEventListener('click', () => {
  spIdx = (spIdx + 1) % SPEEDS.length;
  simSpeed = SPEEDS[spIdx];
  speedBtn.textContent = simSpeed === 0 ? '⏸ 暫停' : `⏩ ${simSpeed}x`;
});

const labelBtn = document.getElementById('btn-labels');
labelBtn.addEventListener('click', () => {
  showLabels = !showLabels;
  labelsEl.style.display = showLabels ? 'block' : 'none';
  labelBtn.textContent = showLabels ? '🏷️ 地標：開' : '🏷️ 地標：關';
});

const weatherEl = document.getElementById('weather-badge');
fetch('https://api.open-meteo.com/v1/forecast?latitude=23.907&longitude=120.685&current=temperature_2m,wind_speed_10m,weather_code&timezone=Asia%2FTaipei')
  .then((r) => r.json())
  .then((d) => {
    const cur = d.current;
    if (!cur) return;
    const w = cur.wind_speed_10m ?? 6;
    uniforms.uWind.value = Math.min(1.4, Math.max(0.2, w / 16));
    const icon = cur.weather_code >= 51 ? '🌧️' : cur.weather_code >= 2 ? '⛅' : '☀️';
    weatherEl.textContent = `${icon} 南投即時 ${Math.round(cur.temperature_2m)}°C · 風速 ${Math.round(w)} km/h`;
  })
  .catch(() => {
    weatherEl.textContent = '☀️ 南投市區 · 微風';
  });

applyTime(10.5);

// ---------------------------------------------------------------------------
// Animation Loop
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();
const projV = new THREE.Vector3();
const lastShadowTarget = controls.target.clone();

function animate() {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, clock.getDelta());
  const dt = rawDt * simSpeed;
  uniforms.uTime.value += dt;

  if (fly) {
    fly.t += rawDt / fly.dur;
    const k = Math.min(1, fly.t);
    const e = 1 - Math.pow(1 - k, 3);
    controls.target.lerpVectors(fly.fromT, fly.toT, e);
    camera.position.lerpVectors(fly.fromP, fly.toP, e);
    camera.zoom = THREE.MathUtils.lerp(fly.fromZ, fly.toZ, e);
    camera.updateProjectionMatrix();
    if (k >= 1) fly = null;
  }

  controls.update();

  if (controls.target.distanceToSquared(lastShadowTarget) > 250 * 250) {
    lastShadowTarget.copy(controls.target);
    sun.target.position.copy(controls.target);
    renderer.shadowMap.needsUpdate = true;
  }

  const windSpeed = uniforms.uWind.value * 14;
  for (const c of clouds.children) {
    c.position.x += dt * windSpeed * c.userData.speed;
    if (c.position.x > X1 + 600) c.position.x = X0 - 600;
  }

  // Animated landmark details (fountains, flags, steam, chimney smoke, mochi)
  if (simSpeed > 0) {
    for (const fn of landmarks.animated) fn(uniforms.uTime.value);
    agents.update(dt, uniforms.uTime.value);
  }

  renderer.render(scene, camera);

  if (showLabels) {
    const w = window.innerWidth, h = window.innerHeight;
    for (const { el, anchor } of badgeMap.values()) {
      const catOk = activeCat === 'all' || (anchor.L.cat || 'city') === activeCat;
      if (!catOk) { el.style.display = 'none'; continue; }
      projV.copy(anchor.pos).project(camera);
      const vis = projV.z < 1 && projV.x >= -1.08 && projV.x <= 1.08 && projV.y >= -1.08 && projV.y <= 1.08;
      el.style.display = vis ? 'flex' : 'none';
      if (vis) {
        const sx = (projV.x * 0.5 + 0.5) * w;
        const sy = (-projV.y * 0.5 + 0.5) * h;
        el.style.transform = `translate(-50%, -100%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
      }
    }
  }
}

window.addEventListener('resize', () => {
  const aspect = window.innerWidth / window.innerHeight;
  camera.left = (-frustum * aspect) / 2;
  camera.right = (frustum * aspect) / 2;
  camera.top = frustum / 2;
  camera.bottom = -frustum / 2;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const loader = document.getElementById('loading');
if (loader) loader.remove();

animate();
