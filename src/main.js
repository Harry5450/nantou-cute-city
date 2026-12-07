import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { osm, X0, X1, Z0, Z1, H, ll2xz, xz2ll } from './geo.js';
import {
  uniforms, buildTerrain, buildGraph, buildRoads,
  buildBuildings, buildTrees, buildClouds,
} from './build.js';
import { LANDMARKS, prepareLandmarks, buildLandmarks } from './landmarks.js';
import { buildAgents } from './agents.js';
import { buildFestivalEffects } from './effects.js';
import { TOURS, buildTourVisuals } from './tour.js';
import { buildStreetLife } from './streetlife.js';
import {
  playStamp, playFortune, playFirework, playAnimal,
  setRainAudio, setSoundEnabled, isSoundEnabled,
  setBgmEnabled, isBgmEnabled, setBgmPeriod, periodFromHour,
} from './audio.js';

// ---------------------------------------------------------------------------
// Renderer, Scene, Orthographic Isometric Camera
// ---------------------------------------------------------------------------
const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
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
// Build World
// ---------------------------------------------------------------------------
const { mesh: terrain, skirt } = buildTerrain();
scene.add(terrain, skirt);

const graph = buildGraph();
const { mesh: roadMesh, rails: bridgeRails } = buildRoads(graph);
scene.add(roadMesh, bridgeRails);

const overrides = prepareLandmarks();
const buildings = buildBuildings(overrides);
scene.add(buildings.walls, buildings.roofs, buildings.lines, buildings.tanks, buildings.sheds);

const trees = buildTrees(graph);
scene.add(trees);

const landmarks = buildLandmarks(buildings.info);
scene.add(landmarks.group);

const streetLife = buildStreetLife(graph);
scene.add(streetLife.group);

const clouds = buildClouds();
scene.add(clouds);

const agents = buildAgents(graph);
scene.add(agents.group);

const festival = buildFestivalEffects();
scene.add(festival.group);

const tourVisuals = buildTourVisuals(landmarks.anchors);
scene.add(tourVisuals.group);

// ---------------------------------------------------------------------------
// Bilingual (ZH / EN) State & Stamp Collection (localStorage)
// ---------------------------------------------------------------------------
let lang = 'zh';
const STAMP_KEY = 'nantou_3d_stamps_v1';
const EGG_KEY = 'nantou_3d_eggs_v1';
const stamps = new Set(JSON.parse(localStorage.getItem(STAMP_KEY) || '[]'));
const foundEggs = new Set(JSON.parse(localStorage.getItem(EGG_KEY) || '[]'));

const I18N = {
  zh: {
    title: '🏡 南投市區＆中興新村 3D 可愛地圖',
    sub: '37 座真實地標｜5 大跨溪橋・夜市老街・139單車・燈會煙火・自動導覽',
    time: '🕒 時間',
    hint: '左鍵旋轉 · 右鍵平移 · 滾輪縮放 · 點車可跟隨 · 找 3 隻隱藏動物',
    overview: '🗺️ 南投＋中興全景',
    all: '全部 (37)', city: '🏛️ 南投市區', zx: '⛩️ 中興新村', scenic: '🌉 大橋與景觀', food: '🏮 夜市與美食',
    labelsOn: '🏷️ 地標：開', labelsOff: '🏷️ 地標：關',
    festivalOn: '🎆 燈會：開', festivalOff: '🎆 南投燈會',
    ride: '🚌 搭車逛南投', walkOn: '🚶 散步中', walkOff: '🚶 自由散步',
    tourOn: '🎬 導覽中', tourOff: '🎬 自動導覽',
    shareBtn: '🔗 分享視角',
    shareCopied: '🔗 已複製目前視角網址！貼給朋友就會直接飛到這裡',
    tourSwitch: '切換路線', tourNext: '下一站', tourStop: '停止導覽',
    seasons: ['☀️ 晴朗', '🌸 飄花', '🌧️ 陣雨'],
    postcard: '📸 明信片',
    gmaps: '📍 Google 地圖導航',
    fortuneBtn: '🏮 求一支今日南投運勢籤',
    fwBtn: '🎆 在貓羅溪放煙火！',
    stampText: (n, tot) => n >= tot ? `🏆 已集滿 ${tot} 枚南投印章！` : `🎴 集章：${n}/${tot}`,
    eggText: (n) => n >= 3 ? '🥚 彩蛋：3/3 全找到！' : `🥚 隱藏動物：${n}/3`,
    eggFound: (name, n) => `🎉 找到隱藏彩蛋：${name}！（${n}/3）`,
    followNames: { bus: '🚌 南投公車', cyclist139: '🚴 139 縣道公路車', zxbike: '🚲 中興新村單車', scooter: '🛵 南投市區機車', car: '🚗 市區小客車' },
    following: (who) => `正在跟隨 ${who} 逛南投…`,
    nextVeh: '換一台', stopFollow: '結束跟隨',
  },
  en: {
    title: '🏡 Nantou & Zhongxing 3D Cute Map',
    sub: '37 Landmarks · 5 Bridges · Night Markets · Cyclists · Guided Tours',
    time: '🕒 Time',
    hint: 'Drag rotate · Right-drag pan · Scroll zoom · Click vehicles or hidden animals',
    overview: '🗺️ Full Overview',
    all: 'All (37)', city: '🏛️ Downtown', zx: '⛩️ Zhongxing', scenic: '🌉 Bridges & Scenic', food: '🏮 Markets & Food',
    labelsOn: '🏷️ Pins: ON', labelsOff: '🏷️ Pins: OFF',
    festivalOn: '🎆 Festival: ON', festivalOff: '🎆 Lantern Fest',
    ride: '🚌 Ride & Follow', walkOn: '🚶 Walking', walkOff: '🚶 Free Walk',
    tourOn: '🎬 Touring', tourOff: '🎬 Guided Tour',
    shareBtn: '🔗 Share View',
    shareCopied: '🔗 View link copied! Send it to jump straight here',
    tourSwitch: 'Switch Route', tourNext: 'Next Stop', tourStop: 'Stop Tour',
    seasons: ['☀️ Clear', '🌸 Petals', '🌧️ Rain'],
    postcard: '📸 Postcard',
    gmaps: '📍 Open in Google Maps',
    fortuneBtn: '🏮 Draw a Nantou Fortune Slip',
    fwBtn: '🎆 Launch Fireworks!',
    stampText: (n, tot) => n >= tot ? `🏆 All ${tot} Stamps!` : `🎴 Stamps: ${n}/${tot}`,
    eggText: (n) => n >= 3 ? '🥚 Eggs: 3/3 Found!' : `🥚 Hidden Pets: ${n}/3`,
    eggFound: (name, n) => `🎉 Found Hidden Pet: ${name}! (${n}/3)`,
    followNames: { bus: '🚌 Nantou Bus', cyclist139: '🚴 Route 139 Cyclist', zxbike: '🚲 Zhongxing Bike', scooter: '🛵 City Scooter', car: '🚗 City Car' },
    following: (who) => `Following ${who} around Nantou…`,
    nextVeh: 'Next', stopFollow: 'Exit Follow',
  },
};

const FORTUNES = [
  { zh: '✨【大吉】今天超適合去南投市場吃碗友德意麵，再去中興新村荷花池散步吃冰磚！', en: '✨ [Great Luck] Perfect day for Youde Nantou Noodles and a Zhongxing lotus-pond stroll!' },
  { zh: '🌸【上吉】八卦山微風徐徐，去微熱山丘喝杯熱茶配土鳳梨酥，好事自然來！', en: '🌸 [Good Luck] Enjoy warm tea & SunnyHills pineapple cake on Bagua Ridge!' },
  { zh: '🥟【中吉】先來一份橋頭邊肉圓加辣，再逛逛藍田書院，思緒清晰靈感滿滿！', en: '🥟 [Lucky] Grab a Qiaotoubian Ba-Wan and visit Lantian Academy for fresh inspiration!' },
  { zh: '🌉【吉】傍晚去猴探井天空之橋看夕陽，所有煩惱都會隨風散去！', en: '🌉 [Blessing] Catch the sunset at Houtanjing Sky Bridge — worries melt away!' },
  { zh: '🍶【大吉】去南投酒廠聞聞酒香、再到稅務出張所找大白貓打卡，貴人運超旺！', en: '🍶 [Great Luck] Visit Nantou Winery & say hi to the giant white cat at the Tax Office!' },
];

const stampEl = document.getElementById('stamp-badge');
const eggEl = document.getElementById('egg-badge');
const toastEl = document.getElementById('toast');
let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.style.display = 'none'; }, 3800);
}
function updateStampUI() {
  stampEl.textContent = I18N[lang].stampText(stamps.size, LANDMARKS.length);
  eggEl.textContent = I18N[lang].eggText(foundEggs.size);
}
function collectStamp(id) {
  if (!stamps.has(id)) {
    stamps.add(id);
    localStorage.setItem(STAMP_KEY, JSON.stringify([...stamps]));
    updateStampUI();
    playStamp();
  }
}
function collectEgg(egg, worldPos) {
  foundEggs.add(egg.id);
  localStorage.setItem(EGG_KEY, JSON.stringify([...foundEggs]));
  updateStampUI();
  festival.triggerBurst(worldPos.x, worldPos.z);
  playAnimal(egg.id);
  showToast(I18N[lang].eggFound(lang === 'zh' ? egg.nameZh : egg.nameEn, foundEggs.size));
}

// ---------------------------------------------------------------------------
// Landmark Badges, Category Tabs & Interactive Story Card
// ---------------------------------------------------------------------------
const labelsEl = document.getElementById('labels');
const chipsEl = document.getElementById('landmark-chips');
const cardEl = document.getElementById('info-card');
const cardTitle = document.getElementById('card-title');
const cardDesc = document.getElementById('card-desc');
const cardActions = document.getElementById('card-actions');
const fortuneBox = document.getElementById('fortune-box');
document.getElementById('card-close').addEventListener('click', () => { cardEl.style.display = 'none'; });

let showLabels = true;
let activeCat = 'all';
let selectedAnchor = null;

function renderCard(anchor) {
  selectedAnchor = anchor;
  const L = anchor.L;
  const t = I18N[lang];
  cardTitle.textContent = `${L.emoji} ${lang === 'zh' ? L.name : L.en}`;
  cardDesc.textContent = lang === 'zh' ? L.desc : L.descEn;
  fortuneBox.style.display = 'none';
  cardActions.innerHTML = '';

  // Special Easter-egg buttons per landmark
  if (L.id === 'temple') {
    const fb = document.createElement('button');
    fb.className = 'card-btn card-btn-accent';
    fb.textContent = t.fortuneBtn;
    fb.addEventListener('click', () => {
      const f = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
      fortuneBox.textContent = lang === 'zh' ? f.zh : f.en;
      fortuneBox.style.display = 'block';
      playFortune();
    });
    cardActions.appendChild(fb);
  }
  if (L.id === 'river') {
    const fw = document.createElement('button');
    fw.className = 'card-btn card-btn-accent';
    fw.textContent = t.fwBtn;
    fw.addEventListener('click', () => {
      if (hour < 18.5 && hour > 6) applyTime(20.5);
      festival.triggerBurst(anchor.pos.x, anchor.pos.z);
      playFirework();
      setTimeout(() => { festival.triggerBurst(anchor.pos.x + 60, anchor.pos.z - 50); playFirework(); }, 350);
    });
    cardActions.appendChild(fw);
  }

  // Google Maps Navigation link
  if (L.lat && L.lon) {
    const a = document.createElement('a');
    a.className = 'card-btn';
    a.href = `https://www.google.com/maps/search/?api=1&query=${L.lat},${L.lon}`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = t.gmaps;
    cardActions.appendChild(a);
  }
  cardEl.style.display = 'block';
}

function selectLandmark(anchor) {
  stopFollow();
  collectStamp(anchor.L.id);
  flyTo(anchor.pos, anchor.zoom || 5);
  renderCard(anchor);
  // mark collected chip
  const item = chipItems.find((c) => c.id === anchor.L.id);
  if (item) item.chip.classList.add('stamped');
}

const badgeMap = new Map();
const chipItems = [];

for (const a of landmarks.anchors) {
  const el = document.createElement('button');
  el.className = `pin pin-${a.L.cat || 'city'}`;
  el.addEventListener('click', () => selectLandmark(a));
  labelsEl.appendChild(el);
  badgeMap.set(a.L.id, { el, anchor: a });

  const chip = document.createElement('button');
  chip.className = `chip chip-${a.L.cat || 'city'}` + (stamps.has(a.L.id) ? ' stamped' : '');
  chip.addEventListener('click', () => selectLandmark(a));
  chipsEl.appendChild(chip);
  chipItems.push({ id: a.L.id, chip, cat: a.L.cat || 'city', L: a.L });
}

const overviewChip = document.createElement('button');
overviewChip.className = 'chip chip-overview';
overviewChip.addEventListener('click', () => {
  stopFollow();
  cardEl.style.display = 'none';
  const center = new THREE.Vector3((X0 + X1) / 2, H((X0 + X1) / 2, (Z0 + Z1) / 2), (Z0 + Z1) / 2);
  flyTo(center, 0.44);
});
chipsEl.prepend(overviewChip);

const searchBox = document.getElementById('search-box');
let searchQuery = '';

function filterChips() {
  const q = searchQuery.trim().toLowerCase();
  for (const item of chipItems) {
    const matchCat = q ? true : (activeCat === 'all' || item.cat === activeCat);
    const hay = `${item.L.name} ${item.L.en || ''} ${item.L.desc || ''} ${item.L.descEn || ''}`.toLowerCase();
    const matchQ = !q || hay.includes(q);
    item.chip.style.display = (matchCat && matchQ) ? '' : 'none';
  }
}

searchBox.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  filterChips();
});
searchBox.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const first = chipItems.find((item) => item.chip.style.display !== 'none');
    if (first) {
      const a = landmarks.anchors.find((x) => x.L.id === first.id);
      if (a) selectLandmark(a);
    }
  }
});

document.querySelectorAll('[data-cat]').forEach((tab) => {
  tab.addEventListener('click', () => {
    activeCat = tab.dataset.cat;
    searchQuery = '';
    searchBox.value = '';
    document.querySelectorAll('[data-cat]').forEach((t) => t.classList.toggle('active', t === tab));
    filterChips();
    if (activeCat === 'zx') {
      stopFollow();
      const [x, z] = ll2xz(23.952, 120.688);
      flyTo(new THREE.Vector3(x, H(x, z), z), 1.6);
    } else if (activeCat === 'city') {
      stopFollow();
      const [x, z] = ll2xz(23.908, 120.686);
      flyTo(new THREE.Vector3(x, H(x, z), z), 1.8);
    }
  });
});

// ---------------------------------------------------------------------------
// Follow Vehicle / Bus / 139 Cyclist Mode + Click-to-Follow Raycaster
// ---------------------------------------------------------------------------
const followBar = document.getElementById('follow-bar');
const followText = document.getElementById('follow-text');
const FOLLOW_ORDER = ['bus', 'cyclist139', 'zxbike', 'scooter'];
let followState = null; // { type, index }
let rideCycle = 0;

function startFollow(type, index = 0) {
  const a = agents.getAgent(type, index);
  if (!a) return;
  fly = null;
  cardEl.style.display = 'none';
  followState = { type, index };
  const t = I18N[lang];
  followText.textContent = t.following(t.followNames[type] || type);
  followBar.style.display = 'flex';
  camera.zoom = Math.max(camera.zoom, 6.2);
  camera.updateProjectionMatrix();
}
function stopFollow() {
  followState = null;
  followBar.style.display = 'none';
}

document.getElementById('btn-ride').addEventListener('click', () => {
  const type = FOLLOW_ORDER[rideCycle % FOLLOW_ORDER.length];
  rideCycle++;
  startFollow(type, Math.floor(Math.random() * 10));
});
document.getElementById('btn-follow-next').addEventListener('click', () => {
  const type = FOLLOW_ORDER[rideCycle % FOLLOW_ORDER.length];
  rideCycle++;
  startFollow(type, Math.floor(Math.random() * 10));
});
document.getElementById('btn-follow-exit').addEventListener('click', stopFollow);

// Click on hidden animals (Easter eggs) OR moving vehicles!
const raycaster = new THREE.Raycaster();
const ptrDown = { x: 0, y: 0 };
renderer.domElement.addEventListener('pointerdown', (e) => { ptrDown.x = e.clientX; ptrDown.y = e.clientY; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - ptrDown.x, e.clientY - ptrDown.y) > 6) return;
  const ndc = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const eggHits = raycaster.intersectObjects(landmarks.eggs, false);
  if (eggHits.length && eggHits[0].object.userData.egg) {
    collectEgg(eggHits[0].object.userData.egg, eggHits[0].point);
    return;
  }
  const hits = raycaster.intersectObjects(agents.clickable, false);
  if (hits.length) {
    const obj = hits[0].object;
    const idx = hits[0].instanceId !== undefined ? hits[0].instanceId : obj.userData.agentIndex;
    if (idx !== undefined && obj.userData.agentType) {
      startFollow(obj.userData.agentType, idx);
    }
  }
});

// ---------------------------------------------------------------------------
// Walkable Chibi Avatar (自由散步模式: WASD / Arrow Keys / Mobile D-Pad)
// ---------------------------------------------------------------------------
let walkMode = false;
const walkPos = new THREE.Vector3(cx0, H(cx0, cz0), cz0);
const keys = { up: false, down: false, left: false, right: false };
const dpadEl = document.getElementById('dpad');
const walkBtn = document.getElementById('btn-walk');

function setWalkMode(on) {
  walkMode = on;
  festival.player.visible = on;
  dpadEl.style.display = on ? 'grid' : 'none';
  walkBtn.classList.toggle('btn-active', on);
  walkBtn.textContent = on ? I18N[lang].walkOn : I18N[lang].walkOff;
  if (on) {
    stopFollow();
    fly = null;
    walkPos.set(controls.target.x, H(controls.target.x, controls.target.z), controls.target.z);
    festival.player.position.copy(walkPos);
    camera.zoom = Math.max(camera.zoom, 6.5);
    camera.updateProjectionMatrix();
  }
}
walkBtn.addEventListener('click', () => setWalkMode(!walkMode));

const keyMap = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
window.addEventListener('keydown', (e) => { if (keyMap[e.code]) keys[keyMap[e.code]] = true; });
window.addEventListener('keyup', (e) => { if (keyMap[e.code]) keys[keyMap[e.code]] = false; });
document.querySelectorAll('[data-dir]').forEach((b) => {
  const d = b.dataset.dir;
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); keys[d] = true; });
  b.addEventListener('pointerup', () => { keys[d] = false; });
  b.addEventListener('pointerleave', () => { keys[d] = false; });
});

// ---------------------------------------------------------------------------
// Camera Fly-to
// ---------------------------------------------------------------------------
let fly = null;
function flyTo(targetPos, zoom = 4) {
  const offset = camera.position.clone().sub(controls.target);
  fly = {
    t: 0, dur: 0.9,
    fromT: controls.target.clone(), toT: targetPos.clone(),
    fromP: camera.position.clone(), toP: targetPos.clone().add(offset),
    fromZ: camera.zoom, toZ: zoom,
  };
}

// ---------------------------------------------------------------------------
// Time-of-day, Lantern Festival, Season Atmosphere & Postcard Export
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
  setBgmPeriod(hour);
  updateBgmBtnLabel();
  uniforms.uNight.value = night;
  buildings.wallMat.emissiveIntensity = night * 0.95;
  for (const m of landmarks.night) m.emissiveIntensity = 0.15 + night * 1.3;
  for (const m of streetLife.night) m.emissiveIntensity = 0.12 + night * 0.9;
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

// Collapsible right-side controls panel (auto-collapsed on narrow screens or embed/iframe mode)
const isEmbed = new URLSearchParams(location.search).get('embed') === '1' || window.self !== window.top;
const hudControls = document.getElementById('hud-controls');
const toggleHudBtn = document.getElementById('btn-toggle-hud');
const openFullBtn = document.getElementById('btn-open-full');
function setHudCollapsed(col) {
  hudControls.classList.toggle('collapsed', col);
  toggleHudBtn.textContent = col ? '⚙️ 工具列' : '⚙️ 收合';
}
toggleHudBtn.addEventListener('click', () => setHudCollapsed(!hudControls.classList.contains('collapsed')));
if (isEmbed) {
  document.body.classList.add('embed-mode');
  if (openFullBtn) openFullBtn.href = location.origin + location.pathname + location.hash;
  setHudCollapsed(true);
} else if (window.innerWidth <= 640) {
  setHudCollapsed(true);
}

const speedBtn = document.getElementById('btn-speed');
const SPEEDS = [1, 3, 0];
let spIdx = 0;
speedBtn.addEventListener('click', () => {
  spIdx = (spIdx + 1) % SPEEDS.length;
  simSpeed = SPEEDS[spIdx];
  speedBtn.textContent = simSpeed === 0 ? '⏸' : `⏩ ${simSpeed}x`;
});

const labelBtn = document.getElementById('btn-labels');
labelBtn.addEventListener('click', () => {
  showLabels = !showLabels;
  labelsEl.style.display = showLabels ? 'block' : 'none';
  labelBtn.textContent = showLabels ? I18N[lang].labelsOn : I18N[lang].labelsOff;
});

const seasonBtn = document.getElementById('btn-season');
seasonBtn.addEventListener('click', () => {
  festival.setSeason(festival.season + 1);
  seasonBtn.classList.toggle('btn-active', festival.season > 0);
  seasonBtn.textContent = I18N[lang].seasons[festival.season];
  setRainAudio(festival.season === 2);
});

const spriteBtn = document.getElementById('btn-sprite');
spriteBtn.addEventListener('click', () => {
  const next = !agents.spriteMode;
  agents.setSpriteMode(next);
  spriteBtn.textContent = next ? '🎨 2D插畫' : '🧊 3D模型';
});

const BGM_PERIOD_LABELS = { morning: '🎵 晨曲', day: '🎵 午曲', sunset: '🎵 夕曲', night: '🎵 夜曲' };
const bgmBtn = document.getElementById('btn-bgm');
function updateBgmBtnLabel() {
  if (!bgmBtn) return;
  bgmBtn.textContent = isBgmEnabled() ? (BGM_PERIOD_LABELS[periodFromHour(hour)] || '🎵 音樂：開') : '🎵 音樂：關';
}

const soundBtn = document.getElementById('btn-sound');
soundBtn.addEventListener('click', () => {
  const next = !isSoundEnabled();
  setSoundEnabled(next);
  soundBtn.textContent = next ? '🔊 音效' : '🔇 靜音';
  if (!next && isBgmEnabled()) {
    setBgmEnabled(false);
    bgmBtn.classList.remove('btn-active');
    updateBgmBtnLabel();
  }
  if (next) playStamp();
});

bgmBtn.addEventListener('click', () => {
  if (!isSoundEnabled()) {
    setSoundEnabled(true);
    soundBtn.textContent = '🔊 音效';
  }
  const next = !isBgmEnabled();
  setBgmPeriod(hour);
  setBgmEnabled(next);
  bgmBtn.classList.toggle('btn-active', next);
  updateBgmBtnLabel();
});

// ---------------------------------------------------------------------------
// Cute Interactive Radar Minimap (click anywhere to fly camera!)
// ---------------------------------------------------------------------------
const miniWrap = document.getElementById('minimap-wrap');
const miniBtn = document.getElementById('btn-minimap');
const miniCanvas = document.getElementById('minimap');
const miniCtx = miniCanvas.getContext('2d');
miniBtn.addEventListener('click', () => {
  const closed = miniWrap.classList.toggle('mini-closed');
  miniBtn.textContent = closed ? '▴' : '▾';
});
if (window.innerWidth <= 640 || isEmbed) { miniWrap.classList.add('mini-closed'); miniBtn.textContent = '▴'; }

const miniBg = document.createElement('canvas');
miniBg.width = 160; miniBg.height = 160;
const mb = miniBg.getContext('2d');
const wx2m = (x) => ((x - X0) / (X1 - X0)) * 160;
const wz2m = (z) => ((z - Z0) / (Z1 - Z0)) * 160;

// Pre-render cute pastel radar base (hills, Maoluo River, major roads, 37 landmark dots)
mb.fillStyle = '#d8efc4';
mb.fillRect(0, 0, 160, 160);
// Bagua hills shading on west
const hillGrad = mb.createLinearGradient(0, 0, 62, 0);
hillGrad.addColorStop(0, '#9bd088');
hillGrad.addColorStop(1, 'rgba(155, 208, 136, 0)');
mb.fillStyle = hillGrad;
mb.fillRect(0, 0, 62, 160);

// Rivers (Maoluo River in bright sky blue)
mb.strokeStyle = '#6ec8f0';
mb.lineCap = 'round';
mb.lineJoin = 'round';
for (const [w, , flat] of osm.rivers) {
  mb.lineWidth = w > 18 ? 4.2 : 1.6;
  mb.beginPath();
  for (let i = 0; i < flat.length; i += 2) {
    const mx = wx2m(flat[i]), mz = wz2m(flat[i + 1]);
    if (i === 0) mb.moveTo(mx, mz); else mb.lineTo(mx, mz);
  }
  mb.stroke();
}

// Major roads
mb.strokeStyle = 'rgba(255, 250, 240, 0.85)';
mb.lineWidth = 1.1;
for (const e of osm.edges) {
  const t = e[2];
  if (t !== 'primary' && t !== 'secondary' && t !== 'trunk' && t !== 'motorway') continue;
  const na = osm.nodes[e[0]], nb = osm.nodes[e[1]];
  if (!na || !nb) continue;
  mb.beginPath();
  mb.moveTo(wx2m(na[0]), wz2m(na[1]));
  mb.lineTo(wx2m(nb[0]), wz2m(nb[1]));
  mb.stroke();
}

// 37 Landmark dots
for (const a of landmarks.anchors) {
  const mx = wx2m(a.pos.x), mz = wz2m(a.pos.z);
  mb.fillStyle = a.L.cat === 'zx' ? '#4a90d9' : a.L.cat === 'food' ? '#e86f4c' : a.L.cat === 'scenic' ? '#48a868' : '#e05353';
  mb.beginPath(); mb.arc(mx, mz, 2.3, 0, Math.PI * 2); mb.fill();
  mb.strokeStyle = '#fff'; mb.lineWidth = 0.7; mb.stroke();
}

function drawMinimap(t) {
  if (miniWrap.classList.contains('mini-closed')) return;
  miniCtx.drawImage(miniBg, 0, 0);
  const mx = Math.max(4, Math.min(156, wx2m(controls.target.x)));
  const mz = Math.max(4, Math.min(156, wz2m(controls.target.z)));
  // Camera direction cone
  const dx = controls.target.x - camera.position.x;
  const dz = controls.target.z - camera.position.z;
  const ang = Math.atan2(dz, dx);
  miniCtx.fillStyle = 'rgba(255, 165, 50, 0.34)';
  miniCtx.beginPath();
  miniCtx.moveTo(mx, mz);
  miniCtx.arc(mx, mz, 16, ang - 0.45, ang + 0.45);
  miniCtx.closePath();
  miniCtx.fill();
  // Pulsing target reticle
  const pulse = 5 + Math.sin(t * 5) * 1.6;
  miniCtx.strokeStyle = '#ff4b3e';
  miniCtx.lineWidth = 1.6;
  miniCtx.beginPath(); miniCtx.arc(mx, mz, pulse, 0, Math.PI * 2); miniCtx.stroke();
  miniCtx.fillStyle = '#ff4b3e';
  miniCtx.beginPath(); miniCtx.arc(mx, mz, 3.0, 0, Math.PI * 2); miniCtx.fill();
}

function teleportFromMinimap(e) {
  const rect = miniCanvas.getBoundingClientRect();
  const u = (e.clientX - rect.left) / rect.width;
  const v = (e.clientY - rect.top) / rect.height;
  const wx = X0 + Math.max(0.02, Math.min(0.98, u)) * (X1 - X0);
  const wz = Z0 + Math.max(0.02, Math.min(0.98, v)) * (Z1 - Z0);
  stopFollow();
  flyTo(new THREE.Vector3(wx, H(wx, wz), wz), Math.max(camera.zoom, 1.8));
}
miniCanvas.addEventListener('click', teleportFromMinimap);

const festBtn = document.getElementById('btn-festival');
festBtn.addEventListener('click', () => {
  const next = !festival.active;
  festival.setFestival(next);
  festBtn.classList.toggle('btn-active', next);
  festBtn.textContent = next ? I18N[lang].festivalOn : I18N[lang].festivalOff;
  if (next) {
    stopFollow();
    setWalkMode(false);
    applyTime(20.5);
    playFirework();
    const [rx, rz] = ll2xz(23.9102, 120.6952);
    flyTo(new THREE.Vector3(rx, H(rx, rz) + 40, rz), 2.4);
  }
});

// ---------------------------------------------------------------------------
// Guided Tour (一鍵自動導覽巡禮 + 發光 3D 散步路線)
// ---------------------------------------------------------------------------
const tourBtn = document.getElementById('btn-tour');
const tourBar = document.getElementById('tour-bar');
const tourText = document.getElementById('tour-text');
let tourIdx = 0;
let tourActive = false;
let tourStopIdx = 0;
let tourTimer = null;

function goTourStop(idx) {
  const tr = tourVisuals.getTrail(TOURS[tourIdx].id);
  if (!tr || !tr.stopAnchors.length) return;
  tourStopIdx = idx % tr.stopAnchors.length;
  const anchor = tr.stopAnchors[tourStopIdx];
  collectStamp(anchor.L.id);
  const item = chipItems.find((c) => c.id === anchor.L.id);
  if (item) item.chip.classList.add('stamped');
  flyTo(anchor.pos, Math.min(anchor.zoom || 4.8, 5.2));
  renderCard(anchor);
  const routeName = lang === 'zh' ? tr.tour.nameZh : tr.tour.nameEn;
  const stopName = lang === 'zh' ? anchor.L.name : anchor.L.en;
  tourText.textContent = `${routeName} (${tourStopIdx + 1}/${tr.stopAnchors.length}) · ${stopName}`;
}

function startTour(routeIndex = tourIdx) {
  stopFollow();
  setWalkMode(false);
  tourIdx = routeIndex % TOURS.length;
  tourActive = true;
  tourVisuals.setActive(TOURS[tourIdx].id);
  tourBtn.classList.add('btn-active');
  tourBtn.textContent = I18N[lang].tourOn;
  tourBar.style.display = 'flex';
  goTourStop(0);
  clearInterval(tourTimer);
  tourTimer = setInterval(() => { if (tourActive) goTourStop(tourStopIdx + 1); }, 4500);
}

function stopTour() {
  tourActive = false;
  clearInterval(tourTimer);
  tourVisuals.setActive(null);
  tourBtn.classList.remove('btn-active');
  tourBtn.textContent = I18N[lang].tourOff;
  tourBar.style.display = 'none';
}

tourBtn.addEventListener('click', () => (tourActive ? stopTour() : startTour(tourIdx)));
document.getElementById('btn-tour-switch').addEventListener('click', () => startTour((tourIdx + 1) % TOURS.length));
document.getElementById('btn-tour-next').addEventListener('click', () => {
  if (!tourActive) return;
  goTourStop(tourStopIdx + 1);
  clearInterval(tourTimer);
  tourTimer = setInterval(() => { if (tourActive) goTourStop(tourStopIdx + 1); }, 4500);
});
document.getElementById('btn-tour-stop').addEventListener('click', stopTour);

// ---------------------------------------------------------------------------
// Share Current View URL (#lat=...&lon=...&z=...&t=...&id=...)
// ---------------------------------------------------------------------------
function buildShareHash() {
  const [lat, lon] = xz2ll(controls.target.x, controls.target.z);
  const params = new URLSearchParams();
  params.set('lat', lat.toFixed(5));
  params.set('lon', lon.toFixed(5));
  params.set('z', camera.zoom.toFixed(2));
  params.set('t', hour.toFixed(1));
  if (selectedAnchor && cardEl.style.display === 'block') params.set('id', selectedAnchor.L.id);
  return '#' + params.toString();
}

document.getElementById('btn-share').addEventListener('click', () => {
  const h = buildShareHash();
  history.replaceState(null, '', h);
  const url = window.location.href;
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(url).catch(() => {});
  }
  showToast(I18N[lang].shareCopied);
});

function restoreFromHash() {
  if (!window.location.hash || window.location.hash.length < 2) return;
  const p = new URLSearchParams(window.location.hash.slice(1));
  const t = parseFloat(p.get('t'));
  if (!Number.isNaN(t)) applyTime(t);
  const id = p.get('id');
  if (id && badgeMap.has(id)) {
    const a = badgeMap.get(id).anchor;
    selectLandmark(a);
    return;
  }
  const lat = parseFloat(p.get('lat')), lon = parseFloat(p.get('lon')), z = parseFloat(p.get('z'));
  if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
    const [x, zpos] = ll2xz(lat, lon);
    const tgt = new THREE.Vector3(x, H(x, zpos), zpos);
    const offset = camera.position.clone().sub(controls.target);
    controls.target.copy(tgt);
    camera.position.copy(tgt).add(offset);
    if (!Number.isNaN(z)) {
      camera.zoom = Math.min(14, Math.max(0.3, z));
      camera.updateProjectionMatrix();
    }
    controls.update();
  }
}

// Postcard snapshot export
document.getElementById('btn-postcard').addEventListener('click', () => {
  renderer.render(scene, camera);
  const src = renderer.domElement;
  const pad = 28, bot = 66;
  const cv = document.createElement('canvas');
  cv.width = src.width + pad * 2;
  cv.height = src.height + pad + bot;
  const g = cv.getContext('2d');
  g.fillStyle = '#fff9ee';
  g.fillRect(0, 0, cv.width, cv.height);
  g.strokeStyle = '#6b5548';
  g.lineWidth = 6;
  g.strokeRect(10, 10, cv.width - 20, cv.height - 20);
  g.drawImage(src, pad, pad);
  g.fillStyle = '#4b382d';
  g.font = 'bold 26px "Noto Sans TC", sans-serif';
  g.fillText('🏡 南投散步中 · Nantou 3D Cute City', pad + 6, cv.height - 24);
  g.font = 'bold 18px "Noto Sans TC", sans-serif';
  g.fillStyle = '#c45d3c';
  const stampStr = `🎴 ${stamps.size}/${LANDMARKS.length}  🥚 ${foundEggs.size}/3`;
  g.fillText(stampStr, cv.width - pad - g.measureText(stampStr).width - 6, cv.height - 26);
  const link = document.createElement('a');
  link.download = 'nantou-3d-postcard.png';
  link.href = cv.toDataURL('image/png');
  link.click();
});

// Bilingual toggle
function applyLang() {
  const t = I18N[lang];
  document.getElementById('hud-title').textContent = t.title;
  document.getElementById('hud-sub').textContent = t.sub;
  document.getElementById('time-label').textContent = t.time;
  document.getElementById('hud-hint').textContent = t.hint;
  overviewChip.textContent = t.overview;
  document.querySelector('[data-cat="all"]').textContent = t.all;
  document.querySelector('[data-cat="city"]').textContent = t.city;
  document.querySelector('[data-cat="zx"]').textContent = t.zx;
  document.querySelector('[data-cat="scenic"]').textContent = t.scenic;
  document.querySelector('[data-cat="food"]').textContent = t.food;
  labelBtn.textContent = showLabels ? t.labelsOn : t.labelsOff;
  festBtn.textContent = festival.active ? t.festivalOn : t.festivalOff;
  seasonBtn.textContent = t.seasons[festival.season];
  walkBtn.textContent = walkMode ? t.walkOn : t.walkOff;
  tourBtn.textContent = tourActive ? t.tourOn : t.tourOff;
  document.getElementById('btn-share').textContent = t.shareBtn;
  document.getElementById('btn-tour-switch').textContent = t.tourSwitch;
  document.getElementById('btn-tour-next').textContent = t.tourNext;
  document.getElementById('btn-tour-stop').textContent = t.tourStop;
  document.getElementById('btn-ride').textContent = t.ride;
  document.getElementById('btn-postcard').textContent = t.postcard;
  document.getElementById('btn-follow-next').textContent = t.nextVeh;
  document.getElementById('btn-follow-exit').textContent = t.stopFollow;
  document.getElementById('btn-lang').textContent = lang === 'zh' ? '🌐 EN' : '🌐 中文';
  updateStampUI();
  for (const item of chipItems) {
    item.chip.textContent = `${item.L.emoji} ${lang === 'zh' ? item.L.name : item.L.en}`;
  }
  for (const { el, anchor } of badgeMap.values()) {
    el.innerHTML = `<span>${anchor.L.emoji}</span><span>${lang === 'zh' ? anchor.L.name : anchor.L.en}</span>`;
  }
  if (followState) followText.textContent = t.following(t.followNames[followState.type] || followState.type);
  if (selectedAnchor && cardEl.style.display === 'block') renderCard(selectedAnchor);
}

document.getElementById('btn-lang').addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  applyLang();
});
applyLang();

// Live weather
const weatherEl = document.getElementById('weather-badge');
fetch('https://api.open-meteo.com/v1/forecast?latitude=23.907&longitude=120.685&current=temperature_2m,wind_speed_10m,weather_code&timezone=Asia%2FTaipei')
  .then((r) => r.json())
  .then((d) => {
    const cur = d.current;
    if (!cur) return;
    const w = cur.wind_speed_10m ?? 6;
    uniforms.uWind.value = Math.min(1.4, Math.max(0.2, w / 16));
    const icon = cur.weather_code >= 51 ? '🌧️' : cur.weather_code >= 2 ? '⛅' : '☀️';
    weatherEl.textContent = `${icon} ${Math.round(cur.temperature_2m)}°C · ${Math.round(w)} km/h`;
  })
  .catch(() => { weatherEl.textContent = '☀️ 22°C · 微風'; });

applyTime(10.5);
restoreFromHash();

// ---------------------------------------------------------------------------
// Animation Loop
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();
const projV = new THREE.Vector3();
const lastShadowTarget = controls.target.clone();
const camFwd = new THREE.Vector3();
const camRight = new THREE.Vector3();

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

  if (simSpeed > 0) {
    for (const fn of landmarks.animated) fn(uniforms.uTime.value);
    agents.update(dt, uniforms.uTime.value);
    festival.update(rawDt, uniforms.uTime.value, controls.target);
    tourVisuals.update(uniforms.uTime.value);
    streetLife.update(uniforms.uTime.value);
  }

  // Walkable chibi avatar movement (relative to current camera orientation)
  if (walkMode) {
    const mx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const mz = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
    if (mx || mz) {
      camera.getWorldDirection(camFwd);
      camFwd.y = 0; camFwd.normalize();
      camRight.crossVectors(camFwd, new THREE.Vector3(0, 1, 0)).normalize();
      const move = new THREE.Vector3().addScaledVector(camFwd, mz).addScaledVector(camRight, mx).normalize();
      const spd = 45 * rawDt;
      walkPos.x = Math.min(X1 - 20, Math.max(X0 + 20, walkPos.x + move.x * spd));
      walkPos.z = Math.min(Z1 - 20, Math.max(Z0 + 20, walkPos.z + move.z * spd));
      walkPos.y = H(walkPos.x, walkPos.z) + 0.6;
      festival.player.position.set(walkPos.x, walkPos.y + Math.abs(Math.sin(uniforms.uTime.value * 12)) * 1.1, walkPos.z);
      festival.player.rotation.y = Math.atan2(move.x, move.z);
      const delta = walkPos.clone().sub(controls.target).multiplyScalar(0.18);
      controls.target.add(delta);
      camera.position.add(delta);
    }
  }

  // Smooth chase follow-cam
  if (followState) {
    const ag = agents.getAgent(followState.type, followState.index);
    if (ag) {
      const delta = ag.pos.clone().sub(controls.target).multiplyScalar(0.12);
      controls.target.add(delta);
      camera.position.add(delta);
    }
  }

  controls.update();
  drawMinimap(uniforms.uTime.value);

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
