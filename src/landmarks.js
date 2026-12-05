// Detailed Japanese-cute 3D landmarks, civic entrances, Zhongxing New Village,
// and Nantou local food/specialty miniatures placed at real OSM/Google coordinates.
import * as THREE from 'three';
import { osm, bld, H, ll2xz, pointInPoly, centroid, occMark } from './geo.js';
import { toon } from './build.js';

export const LANDMARKS = [
  // --- 行政與市區核心 ---
  { id: 'gov', cat: 'city', name: '南投縣政府', en: 'Nantou County Gov', emoji: '🏛️', lat: 23.90246, lon: 120.69006,
    wall: '#fbf6ec', roof: '#c9d7e3', h: 20, zoom: 5.5,
    desc: '中興路660號｜寬闊前廣場、噴水池、對稱門廳與三面旗桿，是南投縣行政核心。',
    descEn: 'No. 660 Zhongxing Rd | Ceremonial front plaza, circular fountain, portico & three flagpoles.' },
  { id: 'cityhall', cat: 'city', name: '南投市公所', en: 'Nantou City Hall', emoji: '🏢', lat: 23.91153, lon: 120.68729,
    wall: '#f5f0e6', roof: '#8cb8ad', h: 15, find: '南投市公所', zoom: 5.8,
    desc: '玉井街5號｜挑高入口雨遮大門、立柱與階梯前廣場，緊鄰市區生活圈。',
    descEn: 'No. 5 Yujing St | Recognizable teal entrance canopy, columns & civic steps.' },
  { id: 'tax', cat: 'city', name: '南投稅務出張所', en: 'Tax Office (White House)', emoji: '🏰', lat: 23.91084, lon: 120.68447,
    wall: '#ffffff', roof: '#8ea7bf', h: 9, find: '南投稅務出張所', zoom: 6,
    desc: '中山街260號｜日治時期白色洋風歷史建築，素有「南投小白宮」之稱，門口躲著超萌大白貓（點牠試試看）！',
    descEn: 'No. 260 Zhongshan St | Japanese-era white Western heritage hall — click the white cat mascot!' },
  { id: 'temple', cat: 'city', name: '配天宮', en: 'Peitian Temple', emoji: '🏮', lat: 23.90649, lon: 120.68590,
    wall: '#e85b4a', roof: '#f4a23c', h: 10, zoom: 6,
    desc: '中山街61號｜建於清嘉慶年間的南投城隍廟，重簷飛簷、牌樓與紅燈籠超有年味。',
    descEn: 'No. 61 Zhongshan St | Historic Qing-dynasty City God temple with swallowtail roofs & red lanterns.' },
  { id: 'academy', cat: 'city', name: '藍田書院', en: 'Lantian Academy', emoji: '📜', lat: 23.90744, lon: 120.68443,
    wall: '#f5d0b5', roof: '#c46b52', h: 7, zoom: 6,
    desc: '文昌街140號｜清道光年縣定古蹟，紅瓦紅磚三合院與院內「敬聖亭」惜字亭。',
    descEn: 'No. 140 Wenchang St | 1831 heritage Confucian academy with terracotta roof & Jingsheng Pavilion.' },
  { id: 'wudede', cat: 'city', name: '南投武德殿', en: 'Nantou Wudede', emoji: '⛩️', lat: 23.90942, lon: 120.68401,
    wall: '#f7ecd8', roof: '#889bb0', h: 9, find: '南投縣史館主題展示館', zoom: 6,
    desc: '彰南路二段65號｜日治時期傳統武道場古蹟，日式歇山屋頂與木造軒廊，現為南投縣文化園區。',
    descEn: 'No. 65 Zhangnan Rd Sec. 2 | 1937 Japanese martial arts hall heritage site & cultural park.' },
  { id: 'theater', cat: 'city', name: '南投大戲院', en: 'Nantou Century Theater', emoji: '🎬', lat: 23.90802, lon: 120.68783,
    wall: '#fbe4c4', roof: '#e66c5c', h: 11, zoom: 6.5,
    desc: '大同街87號｜傳承百年的南投老戲院！復古霓虹看板＋超萌巨型爆米花桶，承載在地人看電影回憶。',
    descEn: 'No. 87 Datong St | Century-old local cinema with retro marquee & giant popcorn bucket!' },
  { id: 'stadium', cat: 'city', name: '南投縣體育場', en: 'Nantou Stadium', emoji: '🏟️', lat: 23.90523, lon: 120.68193, zoom: 4.2,
    desc: '南崗一路｜標準紅土田徑跑道（有小人在慢跑！）、中央草皮、看台雨棚與四座夜間照明燈塔。',
    descEn: 'Nangang 1st Rd | Red running track with live joggers, soccer pitch, grandstand & floodlights.' },
  { id: 'river', cat: 'city', name: '貓羅溪', en: 'Maoluo River', emoji: '🏞️', lat: 23.9102, lon: 120.6952, zoom: 2.5,
    desc: '貫穿南投市的母親河，沿岸卵石沙洲、綠美橋與白鷺鷥，也是每年南投燈會煙火主場！',
    descEn: 'Nantou City’s mother river with red arch footbridge, egrets & annual Lantern Festival fireworks!' },

  // --- 中興新村 ---
  { id: 'zx_gate', cat: 'zx', name: '中興新村牌樓', en: 'Zhongxing Arch & Lotus', emoji: '⛩️', lat: 23.95528, lon: 120.68150, zoom: 5,
    desc: '省府路入口｜經典雙十造型歡迎門、大王椰子大道、盛開粉紅荷花池、親子單車與圓環鐘。',
    descEn: 'Shengfu Rd | Iconic Double-Ten gate, royal palms, blooming pink lotus ponds & 921 clock roundabout.' },
  { id: 'zx_prov', cat: 'zx', name: '臺灣省政府大樓', en: 'Taiwan Provincial Gov', emoji: '🏛️', lat: 23.95845, lon: 120.68737,
    wall: '#f7f3e8', roof: '#cfd8dc', h: 14, find: '中興新村活化專案辦公室', zoom: 5,
    desc: '省府路1號｜縣定古蹟「雄鷹展翅」山字型現代主義建築，見證省府黃金年代。',
    descEn: 'No. 1 Shengfu Rd | 1957 modernist heritage palace at the heart of Zhongxing New Village.' },
  { id: 'zx_hall', cat: 'zx', name: '中興會堂', en: 'Zhongxing Hall', emoji: '🏛️', lat: 23.94928, lon: 120.69634,
    wall: '#ffffff', roof: '#d7dee6', h: 13, find: '中興會堂', zoom: 5.5,
    desc: '光榮北路｜中興新村代表性白色古典「小白宮」，橢圓門廊與馬薩屋頂，夜晚點燈超夢幻。',
    descEn: 'Guangrong N. Rd | Neoclassical "Little White House" auditorium with oval portico & night lighting.' },
  { id: 'zx_museum', cat: 'zx', name: '臺灣省政資料館', en: 'Provincial Archives', emoji: '📚', lat: 23.95563, lon: 120.68583,
    wall: '#f4f0e4', roof: '#8aa8b8', h: 12, find: '臺灣省政資料館', zoom: 5.5,
    desc: '中正路2號｜展示臺灣省政歷史與中興新村花園城市規劃的經典建築。',
    descEn: 'No. 2 Zhongzheng Rd | Exhibition hall preserving Taiwan’s garden-city history.' },
  { id: 'historica', cat: 'zx', name: '國史館臺灣文獻館', en: 'Taiwan Historica', emoji: '🏯', lat: 23.93700, lon: 120.70078,
    wall: '#fbf2e0', roof: '#f0b84a', h: 16, find: '文獻大樓', zoom: 4.8,
    desc: '光明一路254號｜氣派的傳統宮殿式金黃屋頂建築群，典藏珍貴臺灣歷史文獻。',
    descEn: 'No. 254 Guangming 1st Rd | Grand golden palace-roofed archive museum of Taiwanese history.' },

  // --- 景觀與觀光工廠 ---
  { id: 'expo', cat: 'scenic', name: '南投燈會主場・會展中心', en: 'Nantou Expo & Lantern Hub', emoji: '🏮', lat: 23.92554, lon: 120.68750,
    wall: '#eef5fc', roof: '#7eb2db', h: 14, find: '南投縣農工商會展中心', zoom: 4.6,
    desc: '祖祠東路26號｜每年新春「南投燈會」與世界茶業博覽會主場地，門口有發光燈會大拱門！',
    descEn: 'No. 26 Zuci E. Rd | Main venue for the Nantou Lantern Festival & World Tea Expo.' },
  { id: 'winery', cat: 'scenic', name: '南投酒廠', en: 'Nantou Winery (OMAR)', emoji: '🍶', lat: 23.92269, lon: 120.70339, zoom: 4.5,
    desc: '東山路82號｜紅磚酒廠、高聳煙囪、巨型紹興酒甕地標與世界聞名的 OMAR 威士忌橡木桶。',
    descEn: 'No. 82 Dongshan Rd | Red-brick distillery, smoking chimney, giant wine jar & OMAR whisky barrels.' },
  { id: 'dreamfactory', cat: 'scenic', name: '樹德半山夢工廠', en: 'Babbuza Dreamfactory', emoji: '🌳', lat: 23.91729, lon: 120.65703,
    wall: '#d8eef8', roof: '#85b3c9', h: 24, find: '樹德半山夢工廠', zoom: 4.8,
    desc: '工業南六路6號｜超吸睛玻璃帷幕建築內矗立 30 公尺木構「生命樹」，南投人氣新地標！',
    descEn: 'No. 6 Gongye S. 6th Rd | Glass cultural hub housing a 30m wooden Tree of Life.' },
  { id: 'skybridge', cat: 'scenic', name: '猴探井天空之橋', en: 'Houtanjing Sky Bridge', emoji: '🌉', lat: 23.90767, lon: 120.63197, zoom: 3.8,
    desc: '猴探井街300號｜全長 204 公尺「微笑天梯」白色吊橋與觀景尖塔，旁邊還藏著八卦山小猴子喔！',
    descEn: 'No. 300 Houtanjing St | 204m smiling suspension bridge — spot the hidden Bagua monkey nearby!' },
  { id: 'cypress', cat: 'scenic', name: '139縣道・落羽松森林', en: 'Bagua Bald Cypress Forest', emoji: '🌲', lat: 23.91950, lon: 120.63880, zoom: 4.8,
    desc: '八卦路710號｜139 縣道最夢幻的秋冬秘境！整片金黃橘紅落羽松林，單車族必停拍照點。',
    descEn: 'No. 710 Bagua Rd | Dreamy autumn orange-and-gold bald cypress grove along Route 139.' },

  // --- 美食與在地特產 ---
  { id: 'noodle', cat: 'food', name: '南投市場・友德意麵', en: 'Youde Nantou Noodles', emoji: '🍜', lat: 23.90615, lon: 120.68695, zoom: 6.8,
    desc: '中山街179號｜飄香超過一甲子的南投意麵！Q 彈細麵淋上古早味瘦肉燥，是在地人必吃早餐與午餐。',
    descEn: 'No. 179 Zhongshan St | 60-year-old market legend serving springy Nantou noodles with braised pork.' },
  { id: 'bawan', cat: 'food', name: '橋頭邊肉圓', en: 'Qiaotoubian Ba-Wan', emoji: '🥟', lat: 23.90490, lon: 120.68636, zoom: 6.8,
    desc: '三和三路2號｜台灣百大名店！低溫油泡的晶瑩 Q 彈外皮包著筍丁肉餡，淋上特調白醬與辣椒超讚。',
    descEn: 'No. 2 Sanhe 3rd Rd | Famous Taiwanese chewy meatball filled with bamboo shoots & pork.' },
  { id: 'icebrick', cat: 'food', name: '正典牛乳大王・第三市場', en: 'Zhengdian Ice Brick', emoji: '🍧', lat: 23.94484, lon: 120.69696,
    wall: '#fff4e0', roof: '#f29f74', h: 8, find: '第三市場', zoom: 6.2,
    desc: '中興新村第三市場｜來中興新村必排隊的「餅乾三明治冰磚」與桂花酸梅湯！',
    descEn: '3rd Market, Zhongxing | Iconic crispy soda-cracker ice-cream sandwich brick & plum juice.' },
  { id: 'laohu', cat: 'food', name: '中興新村・老胡麵館', en: 'Laohu Beef Noodles', emoji: '🍲', lat: 23.95021, lon: 120.69314, zoom: 6.5,
    desc: '光華路98號｜中興新村超人氣眷村老麵館！招牌紅燒牛肉麵與滿滿滷味小菜飄香數十年。',
    descEn: 'No. 98 Guanghua Rd | Beloved vintage village noodle shop famous for braised beef noodles.' },
  { id: 'sunnyhills', cat: 'food', name: '微熱山丘・土鳳梨酥', en: 'SunnyHills Pineapple', emoji: '🍍', lat: 23.93364, lon: 120.63819, zoom: 5.5,
    desc: '八卦路1100巷2號｜八卦山 139 縣道旁的紅磚三合院，四周滿是土鳳梨田，奉茶配土鳳梨酥超療癒。',
    descEn: 'Ln. 1100, Bagua Rd | Traditional courtyard surrounded by Bagua pineapple fields, famous for pineapple cakes.' },
  { id: 'mochi', cat: 'food', name: '台灣麻糬主題館', en: 'Taiwan Mochi Museum', emoji: '🍡', lat: 23.92157, lon: 120.66892, zoom: 5.8,
    desc: '自強三路3號｜南崗工業區超人氣觀光工廠，滿屋 Q 軟麻糬伴手禮與可愛麻糬公仔！',
    descEn: 'No. 3 Ziqiang 3rd Rd | Cheerful mochi theme museum & souvenir factory.' },
];

export function findBuilding(lat, lon, maxD = 65) {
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
  const g = new THREE.BufferGeometry();
  const r = Math.min(hx, hz) * 0.15, ridge = Math.max(0, Math.max(hx, hz) - Math.min(hx, hz));
  const lx = hx >= hz ? ridge / 2 : 0, lz = hz > hx ? ridge / 2 : 0;
  const v = [
    -hx, 0, -hz, hx, 0, -hz, hx, 0, hz, -hx, 0, hz,
    -lx - r * (hx >= hz ? 1 : 0), h, -lz - r * (hz > hx ? 1 : 0),
    lx + r * (hx >= hz ? 1 : 0), h, lz + r * (hz > hx ? 1 : 0),
  ];
  const idx = [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 3, 5, 4, 3, 4, 0];
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  const ng = g.toNonIndexed(); ng.computeVertexNormals();
  const mesh = new THREE.Mesh(ng, toon({ color, side: THREE.FrontSide }));
  return mesh;
}

function templeRoof(hx, hz, main, trim) {
  const g = new THREE.Group();
  g.add(hipRoof(hx * 1.14, hz * 1.14, Math.min(hx, hz) * 0.55, main));
  const r2 = hipRoof(hx * 0.64, hz * 0.64, Math.min(hx, hz) * 0.45, main);
  r2.position.y = Math.min(hx, hz) * 0.55; g.add(r2);
  const L = Math.max(hx, hz) * 0.9;
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(hx >= hz ? L * 1.3 : 0.85, 0.85, hx >= hz ? 0.85 : L * 1.3), toon({ color: trim }));
  ridge.position.y = Math.min(hx, hz) * 1.0; g.add(ridge);
  for (const sd of [1, -1]) {
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.4, 6), toon({ color: trim }));
    tail.position.set(hx >= hz ? sd * L * 0.68 : 0, Math.min(hx, hz) * 1.0 + 1.2, hx >= hz ? 0 : sd * L * 0.68);
    tail.rotation[hx >= hz ? 'z' : 'x'] = -sd * 0.6 * (hx >= hz ? 1 : -1);
    g.add(tail);
  }
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), toon({ color: '#ffd84a', emissive: '#ffb300', emissiveIntensity: 0.4 }));
  pearl.position.y = Math.min(hx, hz) * 1.0 + 1.35; g.add(pearl);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.8, 5), toon({ color: trim }));
    c.position.set(sx * hx * 1.14, 0.9, sz * hz * 1.14);
    c.rotation.set(sz * 0.7, 0, -sx * 0.7);
    g.add(c);
  }
  return g;
}

function makeFlag(x, y, z, color, height = 14) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, height, 6), toon({ color: '#f5f5f5' }));
  pole.position.y = height / 2; g.add(pole);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), toon({ color: '#ffd35c' }));
  knob.position.y = height + 0.2; g.add(knob);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.4, 0.12), toon({ color }));
  flag.position.set(2.0, height - 1.5, 0); g.add(flag);
  g.position.set(x, y, z);
  return { group: g, flag };
}

function makePalmTree(x, y, z, h = 14) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.65, h, 7), toon({ color: '#c4b199' }));
  trunk.position.y = h / 2; trunk.castShadow = true; g.add(trunk);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 2.2, 7), toon({ color: '#6cb85b' }));
  crown.position.y = h + 0.6; g.add(crown);
  const frondMat = toon({ color: '#58b35a', side: THREE.DoubleSide });
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    const f = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.8, 4), frondMat);
    f.scale.set(0.5, 1, 1);
    f.position.set(Math.cos(a) * 2.1, h + 1.5, Math.sin(a) * 2.1);
    f.rotation.set(0, -a, -1.15);
    g.add(f);
  }
  g.position.set(x, y, z);
  return g;
}

export function prepareLandmarks() {
  const overrides = new Map();
  for (const L of LANDMARKS) {
    if (L.lat === undefined || !L.wall) {
      if (L.id === 'winery') {
        const [x, z] = ll2xz(L.lat, L.lon);
        bld.forEach((b, i) => {
          const [cx, cz] = centroid(b[0]);
          if (Math.hypot(cx - x, cz - z) < 160) overrides.set(i, { wall: '#d07a55', roof: '#9a4f3c', noTank: true });
        });
      }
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
  const night = [];
  const animated = []; // { fn(t) }
  const eggs = []; // clickable hidden animal meshes

  function tagEgg(obj, id, nameZh, nameEn) {
    obj.traverse((c) => {
      if (c.isMesh) {
        c.userData.egg = { id, nameZh, nameEn };
        eggs.push(c);
      }
    });
  }

  // Helper: find nearest road point to orient building entrances toward the actual street
  function faceStreetAngle(cx, cz) {
    let best = null, bd = Infinity;
    for (const [x, z] of osm.nodes) {
      const d = Math.hypot(x - cx, z - cz);
      if (d > 10 && d < bd) { bd = d; best = [x, z]; }
    }
    return best ? Math.atan2(best[0] - cx, best[1] - cz) : 0;
  }

  for (const L of LANDMARKS) {
    if (L.id === 'river') {
      let best = null, bd = Infinity;
      const [gx, gz] = ll2xz(23.9102, 120.6952);
      for (const [, name, flat] of osm.rivers) {
        if (name !== '貓羅溪') continue;
        for (let i = 0; i < flat.length; i += 2) {
          const d = Math.hypot(flat[i] - gx, flat[i + 1] - gz);
          if (d < bd) { bd = d; best = [flat[i], flat[i + 1]]; }
        }
      }
      if (best) {
        const [bx, bz] = best, by = H(bx, bz);
        const br = new THREE.Group();
        const arch = new THREE.Mesh(new THREE.TorusGeometry(24, 1.3, 8, 24, Math.PI), toon({ color: '#e65545' }));
        arch.position.y = 1.5; br.add(arch);
        const deck = new THREE.Mesh(new THREE.BoxGeometry(52, 1.4, 5.5), toon({ color: '#fbf5e6' }));
        deck.position.y = 2.0; br.add(deck);
        br.position.set(bx, by, bz); br.rotation.y = 0.55;
        group.add(br);
        // Hidden Easter egg #3: Cute White Egret (貓羅溪白鷺鷥)
        const egret = new THREE.Group();
        const ew = toon({ color: '#ffffff' }), beakM = toon({ color: '#ffb830' });
        const eb = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 8), ew);
        eb.scale.set(0.85, 0.75, 1.3); eb.position.y = 4.2; egret.add(eb);
        const en = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 3.2, 6), ew);
        en.position.set(0, 6.2, 1.4); egret.add(en);
        const eh = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 8), ew);
        eh.position.set(0, 7.8, 1.7); egret.add(eh);
        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 6), beakM);
        beak.rotation.x = Math.PI / 2; beak.position.set(0, 7.8, 3.2); egret.add(beak);
        for (const sx of [-0.6, 0.6]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.6, 5), beakM);
          leg.position.set(sx, 1.8, 0); egret.add(leg);
        }
        egret.position.set(bx + 26, H(bx + 26, bz + 18), bz + 18);
        animated.push((t) => { egret.position.y = H(bx + 26, bz + 18) + Math.abs(Math.sin(t * 2.4)) * 1.4; });
        tagEgg(egret, 'egret', '🦢 貓羅溪白鷺鷥', '🦢 Maoluo River White Egret');
        group.add(egret);
        anchors.push({ L, pos: new THREE.Vector3(bx, by + 26, bz), zoom: L.zoom });
      }
      continue;
    }

    const [x, z] = ll2xz(L.lat, L.lon);
    const y = H(x, z);
    const bi = L.bi, inf = bi !== undefined ? info[bi] : null;
    const ob = bi !== undefined && bld[bi] ? obb(bld[bi][0]) : null;

    // 1. 南投縣政府: front plaza + circular fountain + grand portico + 3 flagpoles + pediment
    if (L.id === 'gov') {
      const cx = ob ? ob.cx : x, cz = ob ? ob.cz : z;
      const gy = inf ? inf.ground : y, top = inf ? inf.top : y + 20;
      const g = new THREE.Group();
      const ang = faceStreetAngle(cx, cz);
      // Ceremonial plaza & fountain in front toward 中興路
      const fx = Math.sin(ang), fz = Math.cos(ang);
      const plaza = new THREE.Mesh(new THREE.BoxGeometry(46, 0.8, 34), toon({ color: '#efe4cc' }));
      plaza.position.set(cx + fx * 30, gy + 0.4, cz + fz * 30);
      plaza.rotation.y = ang; plaza.receiveShadow = true; g.add(plaza);
      // Fountain
      const fBase = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.6, 1.4, 18), toon({ color: '#faf4e8' }));
      fBase.position.set(cx + fx * 32, gy + 1.1, cz + fz * 32); g.add(fBase);
      const fWater = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.1, 1.5, 18), toon({ color: '#78ccf2' }));
      fWater.position.set(cx + fx * 32, gy + 1.15, cz + fz * 32); g.add(fWater);
      const spout = new THREE.Mesh(new THREE.ConeGeometry(1.8, 5.5, 10), toon({ color: '#dff6ff', transparent: true, opacity: 0.85 }));
      spout.position.set(cx + fx * 32, gy + 4.2, cz + fz * 32); g.add(spout);
      animated.push((t) => { spout.scale.y = 0.85 + Math.sin(t * 5) * 0.2; });
      // Grand portico canopy & columns at entrance
      const port = new THREE.Group();
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(22, 1.8, 10), toon({ color: '#e8dcc4' }));
      canopy.position.set(0, 7.5, 0); port.add(canopy);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(16, 2.2, 0.8), toon({ color: '#2b6a4f' }));
      sign.position.set(0, 9.6, 4.8); port.add(sign);
      for (const sx of [-9, -3, 3, 9]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 7.5, 8), toon({ color: '#ffffff' }));
        col.position.set(sx, 3.75, 3.8); port.add(col);
      }
      port.position.set(cx + fx * 15, gy, cz + fz * 15);
      port.rotation.y = ang; g.add(port);
      // Roof crown pavilion
      const crown = new THREE.Mesh(new THREE.BoxGeometry(20, 4.5, 14), toon({ color: '#f5efe2' }));
      crown.position.set(cx, top + 2.25, cz); crown.rotation.y = ang; g.add(crown);
      // 3 Flagpoles on plaza
      const flagColors = ['#e64545', '#3d9956', '#3c7dd9'];
      flagColors.forEach((fc, k) => {
        const off = (k - 1) * 5.5;
        const f = makeFlag(cx + fx * 42 + fz * off, gy + 0.5, cz + fz * 42 - fx * off, fc, 14 + (k === 1 ? 2 : 0));
        g.add(f.group);
        animated.push((t) => { f.flag.rotation.y = Math.sin(t * 4 + k) * 0.28; });
      });
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(cx, top + 16, cz), zoom: L.zoom });
      continue;
    }

    // 2. 南投市公所: iconic entrance canopy portico, columns, steps plaza, teal trim & flagpole
    if (L.id === 'cityhall') {
      const cx = ob ? ob.cx : x, cz = ob ? ob.cz : z;
      const gy = inf ? inf.ground : y, top = inf ? inf.top : y + 15;
      const ang = faceStreetAngle(cx, cz);
      const fx = Math.sin(ang), fz = Math.cos(ang);
      const g = new THREE.Group();
      // Civic plaza & steps
      const plaza = new THREE.Mesh(new THREE.BoxGeometry(30, 0.8, 18), toon({ color: '#f0e6d2' }));
      plaza.position.set(cx + fx * 16, gy + 0.4, cz + fz * 16);
      plaza.rotation.y = ang; g.add(plaza);
      // Iconic stepped entrance portico with teal/green civic accent & gold signboard
      const port = new THREE.Group();
      const steps = new THREE.Mesh(new THREE.BoxGeometry(16, 1.2, 6), toon({ color: '#e5dac4' }));
      steps.position.set(0, 0.6, 2); port.add(steps);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(18, 1.5, 9), toon({ color: '#589c8a' }));
      roof.position.set(0, 6.8, 0); port.add(roof);
      const arch = new THREE.Mesh(new THREE.BoxGeometry(12, 2.2, 1.0), toon({ color: '#fbf5e6' }));
      arch.position.set(0, 8.6, 4.2); port.add(arch);
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(9, 1.1, 0.4), toon({ color: '#d99b38' }));
      plaque.position.set(0, 8.6, 4.8); port.add(plaque);
      for (const sx of [-7, -2.8, 2.8, 7]) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 6.4, 8), toon({ color: '#ffffff' }));
        c.position.set(sx, 3.2, 3.2); port.add(c);
      }
      port.position.set(cx + fx * 11, gy, cz + fz * 11);
      port.rotation.y = ang; g.add(port);
      // Roof pediment + flagpole
      const topCap = new THREE.Mesh(new THREE.BoxGeometry(14, 3, 8), toon({ color: '#589c8a' }));
      topCap.position.set(cx, top + 1.5, cz); topCap.rotation.y = ang; g.add(topCap);
      const fl = makeFlag(cx + fx * 22 + fz * 9, gy + 0.5, cz + fz * 22 - fx * 9, '#e64545', 13);
      g.add(fl.group);
      animated.push((t) => { fl.flag.rotation.y = Math.sin(t * 4.2) * 0.25; });
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(cx, top + 14, cz), zoom: L.zoom });
      continue;
    }

    // 3. 南投稅務出張所（小白宮＋可愛大白貓彩蛋）
    if (L.id === 'tax') {
      const cx = ob ? ob.cx : x, cz = ob ? ob.cz : z;
      const gy = inf ? inf.ground : y, top = inf ? inf.top : y + 9;
      const g = new THREE.Group();
      if (ob) {
        const rf = hipRoof(ob.hx * 1.06, ob.hz * 1.06, 4.0, '#8ea7bf');
        rf.position.set(cx, top, cz); rf.rotation.y = -ob.ang; g.add(rf);
      }
      // Hidden Easter egg #1: Cute giant white cat mascot (蘿西大白貓)
      const cat = new THREE.Group();
      const white = toon({ color: '#ffffff' }), pink = toon({ color: '#ffb5c5' }), dark = toon({ color: '#3b3536' });
      const body = new THREE.Mesh(new THREE.SphereGeometry(2.8, 12, 10), white);
      body.scale.set(1, 1.15, 0.95); body.position.y = 2.8; cat.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(2.3, 12, 10), white);
      head.position.y = 6.0; cat.add(head);
      for (const sd of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.6, 4), white);
        ear.position.set(sd * 1.3, 8.0, 0); ear.rotation.z = -sd * 0.2; cat.add(ear);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), dark);
        eye.position.set(sd * 0.75, 6.2, 2.05); cat.add(eye);
      }
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), pink);
      nose.position.set(0, 5.7, 2.2); cat.add(nose);
      cat.position.set(cx + 10, gy, cz + 10);
      animated.push((t) => { cat.rotation.y = Math.sin(t * 2.2) * 0.25; });
      tagEgg(cat, 'cat', '🐱 稅務出張所・大白貓蘿西', '🐱 Tax Office Giant White Cat');
      g.add(cat);
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(cx, top + 12, cz), zoom: L.zoom });
      continue;
    }

    // 4. 配天宮: double-tier temple roof + front archway (牌樓) + incense burner + glowing lanterns
    if (L.id === 'temple') {
      const cx = ob ? ob.cx : x, cz = ob ? ob.cz : z;
      const gy = inf ? inf.ground : y, top = inf ? inf.top : y + 10;
      const g = new THREE.Group();
      const ang = ob ? -ob.ang : 0;
      if (ob) {
        const roof = templeRoof(ob.hx, ob.hz, '#f08a3c', '#2fae9a');
        roof.position.set(cx, top, cz); roof.rotation.y = ang; g.add(roof);
        const lm = toon({ color: '#ff4b3e', emissive: '#ff3b2e', emissiveIntensity: 0.25 });
        night.push(lm);
        const ux = Math.cos(ob.ang), uz = Math.sin(ob.ang);
        for (let k = -2; k <= 2; k++) {
          const lan = new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 8), lm);
          lan.scale.y = 1.25;
          lan.position.set(cx + ux * k * ob.hx * 0.35 - uz * (ob.hz + 1.5), top - 1.8, cz + uz * k * ob.hx * 0.35 + ux * (ob.hz + 1.5));
          g.add(lan);
        }
        const fx = -uz, fz = ux;
        const gate = new THREE.Group();
        for (const sx of [-5, 5]) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 7.5, 8), toon({ color: '#d94538' }));
          p.position.set(sx, 3.75, 0); gate.add(p);
        }
        const beam = new THREE.Mesh(new THREE.BoxGeometry(12.5, 1.4, 1.6), toon({ color: '#f4a23c' }));
        beam.position.y = 7.4; gate.add(beam);
        const gr = hipRoof(7.2, 1.6, 2.2, '#e85b4a');
        gr.position.y = 8.1; gate.add(gr);
        gate.position.set(cx + fx * (ob.hz + 8), gy, cz + fz * (ob.hz + 8));
        gate.rotation.y = ang; g.add(gate);
        const burner = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.2, 2.2, 10), toon({ color: '#e6b84c' }));
        burner.position.set(cx + fx * (ob.hz + 4), gy + 1.1, cz + fz * (ob.hz + 4)); g.add(burner);
      }
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(cx, top + 18, cz), zoom: L.zoom });
      continue;
    }

    // 5. 藍田書院: bright warm terracotta traditional roof + hexagonal 敬聖亭 (惜字亭)
    if (L.id === 'academy') {
      const cx = ob ? ob.cx : x, cz = ob ? ob.cz : z;
      const gy = inf ? inf.ground : y, top = inf ? inf.top : y + 7;
      const g = new THREE.Group();
      if (ob) {
        const rf = hipRoof(ob.hx * 1.1, ob.hz * 1.1, Math.min(ob.hx, ob.hz) * 0.52, '#d46d52');
        rf.position.set(cx, top, cz); rf.rotation.y = -ob.ang; g.add(rf);
      }
      const pag = new THREE.Group();
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 3.2, 6), toon({ color: '#e07a5f' }));
      b1.position.y = 1.6; pag.add(b1);
      const r1 = new THREE.Mesh(new THREE.ConeGeometry(2.5, 1.8, 6), toon({ color: '#8ea4ba' }));
      r1.position.y = 3.9; pag.add(r1);
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, 2.0, 6), toon({ color: '#fff3de' }));
      b2.position.y = 5.2; pag.add(b2);
      const r2 = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.6, 6), toon({ color: '#8ea4ba' }));
      r2.position.y = 6.9; pag.add(r2);
      pag.position.set(cx + 12, gy, cz + 10);
      g.add(pag);
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(cx, top + 12, cz), zoom: L.zoom });
      continue;
    }

    // 5b. 南投武德殿（文化園區：日式歇山屋頂）
    if (L.id === 'wudede') {
      const cx = ob ? ob.cx : x, cz = ob ? ob.cz : z;
      const top = inf ? inf.top : y + 9;
      if (ob) {
        const rf = hipRoof(ob.hx * 1.12, ob.hz * 1.12, Math.min(ob.hx, ob.hz) * 0.55, '#889bb0');
        rf.position.set(cx, top, cz); rf.rotation.y = -ob.ang; group.add(rf);
      }
      anchors.push({ L, pos: new THREE.Vector3(cx, top + 12, cz), zoom: L.zoom });
      continue;
    }

    // 5c. 南投大戲院（復古霓虹看板＋巨型爆米花桶！）
    if (L.id === 'theater') {
      const cx = ob ? ob.cx : x, cz = ob ? ob.cz : z;
      const top = inf ? inf.top : y + 11;
      const g = new THREE.Group();
      const neon = toon({ color: '#ff6b6b', emissive: '#ff4d4d', emissiveIntensity: 0.4 });
      night.push(neon);
      const marq = new THREE.Mesh(new THREE.BoxGeometry(14, 3.2, 2.5), neon);
      marq.position.set(0, 1.8, 0); g.add(marq);
      // Giant striped popcorn bucket!
      const buck = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.2, 6.2, 10), toon({ color: '#ff595e' }));
      buck.position.set(0, 6.2, 0); g.add(buck);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.5, 2.2, 10), toon({ color: '#ffffff' }));
      band.position.set(0, 6.2, 0); g.add(band);
      for (const [px, py, pz] of [[0, 10.2, 0], [-1.8, 9.8, 1.2], [1.8, 9.7, -1.0], [1.2, 9.9, 1.6], [-1.5, 9.6, -1.4]]) {
        const pop = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 6), toon({ color: '#fff2b2' }));
        pop.position.set(px, py, pz); g.add(pop);
      }
      g.position.set(cx, top, cz);
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(cx, top + 15, cz), zoom: L.zoom });
      continue;
    }

    // 6. 南投縣體育場: red running track + green field + grandstand canopy + 4 floodlight towers
    if (L.id === 'stadium') {
      const g = new THREE.Group();
      // Oval red track & green pitch
      const track = new THREE.Mesh(new THREE.CylinderGeometry(58, 58, 0.7, 32), toon({ color: '#df6f53' }));
      track.scale.set(1.25, 1, 0.78); track.position.y = 0.45; g.add(track);
      const lane = new THREE.Mesh(new THREE.RingGeometry(43, 55, 32), toon({ color: '#fff3e0', side: THREE.DoubleSide }));
      lane.rotation.x = -Math.PI / 2; lane.scale.set(1.25, 0.78, 1); lane.position.y = 0.85;
      const pitch = new THREE.Mesh(new THREE.CylinderGeometry(42, 42, 0.8, 28), toon({ color: '#6ec468' }));
      pitch.scale.set(1.25, 1, 0.78); pitch.position.y = 0.5; g.add(pitch);
      // Curved grandstand roof on west side
      const stand = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 74), toon({ color: '#f2ece0' }));
      stand.position.set(-72, 6, 0); g.add(stand);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(22, 1.6, 78), toon({ color: '#5c9cd4' }));
      canopy.position.set(-68, 13.5, 0); canopy.rotation.z = -0.15; g.add(canopy);
      // 4 tall floodlight towers
      const lampMat = toon({ color: '#fffbe6', emissive: '#fff1a8', emissiveIntensity: 0.2 });
      night.push(lampMat);
      for (const [tx, tz] of [[-55, -42], [-55, 42], [55, -42], [55, 42]]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.0, 26, 6), toon({ color: '#cfd6de' }));
        pole.position.set(tx, 13, tz); g.add(pole);
        const head = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 2), lampMat);
        head.position.set(tx, 26.5, tz); head.lookAt(0, 0, 0); g.add(head);
      }
      g.position.set(x, y, z);
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(x, y + 32, z), zoom: L.zoom });
      continue;
    }

    // 7. 中興新村牌樓 + 椰林大道 + 粉紅荷花池 + 圓環鐘
    if (L.id === 'zx_gate') {
      const g = new THREE.Group();
      // Double-ten (雙十) ceremonial archway straddling 省府路
      const gate = new THREE.Group();
      const gray = toon({ color: '#d8dce0' }), accent = toon({ color: '#b0b8c0' });
      for (const sx of [-12, -5.5, 5.5, 12]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(1.5, 12, 1.8), gray);
        p.position.set(sx, 6, 0); p.castShadow = true; gate.add(p);
      }
      const top1 = new THREE.Mesh(new THREE.BoxGeometry(28, 2.2, 2.4), gray);
      top1.position.y = 11.8; gate.add(top1);
      const top2 = new THREE.Mesh(new THREE.BoxGeometry(15, 2.4, 2.6), accent);
      top2.position.y = 14.2; gate.add(top2);
      const fl = makeFlag(0, 15.2, 0, '#e64545', 8);
      gate.add(fl.group);
      animated.push((t) => { fl.flag.rotation.y = Math.sin(t * 4) * 0.3; });
      gate.position.set(x, y, z);
      gate.rotation.y = Math.PI / 2; // straddles E-W 省府路
      g.add(gate);

      // Royal palm boulevard (大王椰子大道) + Pink Lotus Ponds (荷花池) leading east to roundabout
      const lotusMat = toon({ color: '#ff8db8' }), padMat = toon({ color: '#5db362' });
      const pondMat = toon({ color: '#70c4eb' });
      for (const sd of [-1, 1]) {
        const pond = new THREE.Mesh(new THREE.BoxGeometry(160, 0.5, 16), pondMat);
        pond.position.set(x + 95, H(x + 95, z + sd * 20) + 0.35, z + sd * 20);
        g.add(pond);
        for (let k = 0; k < 11; k++) {
          const px = x + 20 + k * 15;
          const pz = z + sd * 11;
          g.add(makePalmTree(px, H(px, pz), pz, 13 + (k % 3)));
          // Lily pads & pink lotus blossoms
          const lpx = x + 25 + k * 14, lpz = z + sd * (18 + (k % 2) * 5);
          const lpy = H(lpx, lpz) + 0.7;
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.25, 10), padMat);
          pad.position.set(lpx, lpy, lpz); g.add(pad);
          const flower = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.5, 6), lotusMat);
          flower.position.set(lpx, lpy + 0.9, lpz); flower.rotation.x = Math.PI; g.add(flower);
        }
      }

      // 中興新村圓環鐘 (at real roundabout 23.95544, 120.68391)
      const [rx, rz] = ll2xz(23.95544, 120.68391), ry = H(rx, rz);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(14, 15, 0.9, 24), toon({ color: '#7fc974' }));
      ring.position.set(rx, ry + 0.45, rz); g.add(ring);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(4.2, 11, 4.2), toon({ color: '#ffffff' }));
      tower.position.set(rx, ry + 6, rz); tower.castShadow = true; g.add(tower);
      const clockFace = toon({ color: '#fff7d6', emissive: '#ffdf85', emissiveIntensity: 0.2 });
      night.push(clockFace);
      for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const cf = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.3, 14), clockFace);
        cf.rotation.x = Math.PI / 2;
        cf.position.set(rx + Math.sin(a) * 2.15, ry + 9, rz + Math.cos(a) * 2.15);
        cf.rotation.z = a; g.add(cf);
      }
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(x + 40, y + 26, z), zoom: L.zoom });
      continue;
    }

    // 8. 臺灣省政府大樓 (山字型雄鷹展翅 + 前方椰林旗桿)
    if (L.id === 'zx_prov') {
      const cx = ob ? ob.cx : x, cz = ob ? ob.cz : z;
      const gy = inf ? inf.ground : y, top = inf ? inf.top : y + 14;
      const g = new THREE.Group();
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(24, 1.4, 10), toon({ color: '#f0e7d4' }));
      canopy.position.set(cx - 12, gy + 5.5, cz + 12); canopy.rotation.y = -0.6; g.add(canopy);
      const fl = makeFlag(cx - 20, gy, cz + 20, '#e64545', 16);
      g.add(fl.group);
      animated.push((t) => { fl.flag.rotation.y = Math.sin(t * 3.8) * 0.28; });
      for (const [ox, oz] of [[-26, 12], [-14, 26], [-32, 22], [-22, 32]]) {
        g.add(makePalmTree(cx + ox, H(cx + ox, cz + oz), cz + oz, 14));
      }
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(cx, top + 14, cz), zoom: L.zoom });
      continue;
    }

    // 9. 中興會堂（小白宮：白色古典山牆＋橢圓門廊＋夜間暖燈）
    if (L.id === 'zx_hall') {
      const cx = ob ? ob.cx : x, cz = ob ? ob.cz : z;
      const gy = inf ? inf.ground : y, top = inf ? inf.top : y + 13;
      const ang = ob ? -ob.ang : 0;
      const g = new THREE.Group();
      const glowWhite = toon({ color: '#ffffff', emissive: '#ffdfa8', emissiveIntensity: 0.08 });
      night.push(glowWhite);
      // Mansard roof + classical pediment
      if (ob) {
        const mansard = hipRoof(ob.hx * 1.04, ob.hz * 1.04, 4.5, '#cbd5e0');
        mansard.position.set(cx, top, cz); mansard.rotation.y = ang; g.add(mansard);
      }
      // Oval white portico colonnade
      const port = new THREE.Group();
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(8, 8.5, 2.2, 16), glowWhite);
      dome.position.y = 7.5; port.add(dome);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 7, 8), glowWhite);
        col.position.set(Math.cos(a) * 6.8, 3.5, Math.sin(a) * 6.8); port.add(col);
      }
      port.position.set(cx - 12, gy, cz); g.add(port);
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(cx, top + 14, cz), zoom: L.zoom });
      continue;
    }

    // 10. 臺灣省政資料館
    if (L.id === 'zx_museum') {
      const cx = ob ? ob.cx : x, cz = ob ? ob.cz : z;
      const top = inf ? inf.top : y + 12;
      const eave = new THREE.Mesh(new THREE.BoxGeometry(36, 1.4, 24), toon({ color: '#ffffff' }));
      eave.position.set(cx, top + 0.7, cz); group.add(eave);
      anchors.push({ L, pos: new THREE.Vector3(cx, top + 12, cz), zoom: L.zoom });
      continue;
    }

    // 11. 南投酒廠: red-white chimney + smoke puffs + GIANT Shaoxing wine jar + whisky barrels
    if (L.id === 'winery') {
      const g = new THREE.Group();
      // Tall brick chimney
      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.8, 36, 12), toon({ color: '#b5583c' }));
      body.position.set(x + 8, y + 18, z + 6); body.castShadow = true; g.add(body);
      for (const hy of [27, 32]) {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.2, 1.0, 12), toon({ color: '#fbf3e6' }));
        band.position.set(x + 8, y + hy, z + 6); g.add(band);
      }
      // Animated steam puffs
      const puffs = [];
      for (let k = 0; k < 3; k++) {
        const pf = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 8), toon({ color: '#ffffff', transparent: true, opacity: 0.75 }));
        g.add(pf); puffs.push(pf);
      }
      animated.push((t) => {
        puffs.forEach((pf, k) => {
          const p = (t * 0.4 + k / 3) % 1;
          pf.position.set(x + 8 + p * 8, y + 37 + p * 16, z + 6 + Math.sin(t + k) * 2);
          const s = 0.6 + p * 1.6; pf.scale.set(s, s, s);
        });
      });
      // GIANT iconic Shaoxing wine jar (巨型紹興酒甕)
      const jar = new THREE.Group();
      const jBody = new THREE.Mesh(new THREE.SphereGeometry(6.5, 14, 12), toon({ color: '#8f4c2f' }));
      jBody.scale.set(1, 1.25, 1); jBody.position.y = 7.2; jar.add(jBody);
      const jNeck = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 3, 12), toon({ color: '#7a3e25' }));
      jNeck.position.y = 14.5; jar.add(jNeck);
      const jCloth = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 4.4, 2.6, 12), toon({ color: '#e64538' }));
      jCloth.position.y = 15.8; jar.add(jCloth);
      const jLabel = new THREE.Mesh(new THREE.BoxGeometry(5.5, 5.5, 0.6), toon({ color: '#f7d972' }));
      jLabel.position.set(0, 7.5, 6.2); jLabel.rotation.z = Math.PI / 4; jar.add(jLabel);
      jar.position.set(x - 12, y, z + 18);
      jar.traverse((o) => { o.castShadow = true; });
      g.add(jar);
      // Oak whisky barrels
      const bg = new THREE.CylinderGeometry(1.1, 1.1, 2.0, 10), bm = toon({ color: '#a8703f' });
      for (let k = 0; k < 6; k++) {
        const bb = new THREE.Mesh(bg, bm);
        bb.position.set(x - 2 + (k % 3) * 2.5, y + 1.0, z + 20 + Math.floor(k / 3) * 2.5);
        g.add(bb);
      }
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(x, y + 42, z + 6), zoom: L.zoom });
      continue;
    }

    // 12. 樹德半山夢工廠: glass cube + giant wooden spiraling "Tree of Life" (生命樹)
    if (L.id === 'dreamfactory') {
      const cx = ob ? ob.cx : x, cz = ob ? ob.cz : z;
      const gy = inf ? inf.ground : y, top = inf ? inf.top : y + 24;
      const g = new THREE.Group();
      const wood = toon({ color: '#d49a5c', emissive: '#ffbe6b', emissiveIntensity: 0.15 });
      night.push(wood);
      // Giant spiraling wooden Tree of Life rising above the glass hall
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 7.5, 34, 10), wood);
      trunk.position.set(cx, gy + 17, cz); g.add(trunk);
      const canopy = new THREE.Mesh(new THREE.TorusGeometry(13, 3.8, 8, 16), wood);
      canopy.rotation.x = Math.PI / 2; canopy.position.set(cx, top + 6, cz); g.add(canopy);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(18, 9, 7, 12), toon({ color: '#6cc46a' }));
      crown.position.set(cx, top + 11, cz); g.add(crown);
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(cx, top + 20, cz), zoom: L.zoom });
      continue;
    }

    // 13. 猴探井天空之橋 + 觀景尖塔 + 八卦山小猴子彩蛋
    if (L.id === 'skybridge') {
      const { obj, top, lamps } = skyBridge(x, z);
      group.add(obj); night.push(lamps);
      const spire = new THREE.Group();
      const sb = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.2, 14, 8), toon({ color: '#f5efe2' }));
      sb.position.y = 7; spire.add(sb);
      const sr = new THREE.Mesh(new THREE.ConeGeometry(4.4, 8, 8), toon({ color: '#d9644a' }));
      sr.position.y = 18; spire.add(sr);
      spire.position.set(x + 35, H(x + 35, z - 25), z - 25);
      group.add(spire);
      // Hidden Easter egg #2: Cute Bagua Mountain Monkey (八卦山小猴子)
      const mky = new THREE.Group();
      const brown = toon({ color: '#a8693c' }), face = toon({ color: '#f7d5b0' });
      const mb = new THREE.Mesh(new THREE.SphereGeometry(2.5, 10, 8), brown);
      mb.scale.set(1, 1.15, 0.9); mb.position.y = 2.6; mky.add(mb);
      const mh = new THREE.Mesh(new THREE.SphereGeometry(2.1, 10, 8), brown);
      mh.position.y = 5.6; mky.add(mh);
      const mf = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 8), face);
      mf.position.set(0, 5.4, 1.1); mky.add(mf);
      for (const sd of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), brown);
        ear.position.set(sd * 2.1, 5.8, 0); mky.add(ear);
      }
      const mx = x + 46, mz = z - 18, my = H(mx, mz);
      mky.position.set(mx, my, mz);
      animated.push((t) => { mky.position.y = my + Math.abs(Math.sin(t * 4.2)) * 2.2; });
      tagEgg(mky, 'monkey', '🐒 猴探井・八卦山小猴子', '🐒 Houtanjing Bagua Monkey');
      group.add(mky);
      anchors.push({ L, pos: top, zoom: L.zoom });
      continue;
    }

    // 13b. 國史館臺灣文獻館 (金黃宮殿式屋頂)
    if (L.id === 'historica') {
      const cx = ob ? ob.cx : x, cz = ob ? ob.cz : z;
      const top = inf ? inf.top : y + 16;
      if (ob) {
        const rf = templeRoof(ob.hx * 0.95, ob.hz * 0.95, '#f0b84a', '#d9534f');
        rf.position.set(cx, top, cz); rf.rotation.y = -ob.ang; group.add(rf);
      }
      anchors.push({ L, pos: new THREE.Vector3(cx, top + 20, cz), zoom: L.zoom });
      continue;
    }

    // 13c. 南投燈會主場・會展中心 (發光燈會彩虹拱門！)
    if (L.id === 'expo') {
      const cx = ob ? ob.cx : x, cz = ob ? ob.cz : z;
      const gy = inf ? inf.ground : y, top = inf ? inf.top : y + 14;
      const g = new THREE.Group();
      const glow = toon({ color: '#ff8a5b', emissive: '#ff6b35', emissiveIntensity: 0.45 });
      night.push(glow);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(16, 1.8, 8, 20, Math.PI), glow);
      arch.position.set(cx, gy + 1.5, cz + 26); g.add(arch);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 8), toon({ color: '#ffe066', emissive: '#ffcc00', emissiveIntensity: 0.6 }));
      orb.position.set(cx, gy + 20, cz + 26); g.add(orb);
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(cx, top + 16, cz), zoom: L.zoom });
      continue;
    }

    // 13d. 139縣道・落羽松森林 (整片金黃橘紅落羽松林！)
    if (L.id === 'cypress') {
      const g = new THREE.Group();
      const cols = ['#e67e22', '#d35400', '#f39c12', '#c0392b', '#e59866'];
      const trunkM = toon({ color: '#7a5238' });
      for (let r = -3; r <= 3; r++) for (let c = -3; c <= 3; c++) {
        const tx = c * 9 + ((r * 7) % 5), tz = r * 9 + ((c * 5) % 4);
        const h = 11 + ((Math.abs(r * 3 + c * 5)) % 6);
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 4, 5), trunkM);
        tr.position.set(tx, 2, tz); g.add(tr);
        const cn = new THREE.Mesh(new THREE.ConeGeometry(3.2, h, 7), toon({ color: cols[Math.abs(r + c) % cols.length] }));
        cn.position.set(tx, 3.5 + h / 2, tz); g.add(cn);
      }
      g.position.set(x, y, z);
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(x, y + 22, z), zoom: L.zoom });
      continue;
    }

    // 13e. 中興新村・老胡麵館 (超可愛大碗紅燒牛肉麵！)
    if (L.id === 'laohu') {
      const g = new THREE.Group();
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(5.0, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), toon({ color: '#5c8ab5', side: THREE.DoubleSide }));
      bowl.position.y = 12; g.add(bowl);
      const soup = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.6, 14), toon({ color: '#8f4726' }));
      soup.position.y = 12.1; g.add(soup);
      for (const [bx, bz] of [[-1.5, 0.8], [1.4, -0.9], [0.2, 1.5], [-0.5, -1.6]]) {
        const beef = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.0, 1.3), toon({ color: '#5e2c14' }));
        beef.position.set(bx, 12.8, bz); g.add(beef);
      }
      const bok = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 6), toon({ color: '#58b85c' }));
      bok.scale.set(1.2, 0.5, 1); bok.position.set(1.8, 12.9, 1.2); g.add(bok);
      g.position.set(x, y + 6, z);
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(x, y + 25, z), zoom: L.zoom });
      continue;
    }

    // 14. 南投市場・友德意麵: cute giant steaming bowl of Nantou Yi-Mian!
    if (L.id === 'noodle') {
      const g = new THREE.Group();
      const awning = new THREE.Mesh(new THREE.BoxGeometry(14, 1.2, 10), toon({ color: '#ff6b57' }));
      awning.position.set(0, 6.5, 0); g.add(awning);
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(5.2, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), toon({ color: '#fff8ec', side: THREE.DoubleSide }));
      bowl.position.y = 13.2; g.add(bowl);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.45, 8, 18), toon({ color: '#e65545' }));
      rim.rotation.x = Math.PI / 2; rim.position.y = 13.4; g.add(rim);
      const noodles = new THREE.Mesh(new THREE.SphereGeometry(4.6, 12, 8), toon({ color: '#ffe184' }));
      noodles.scale.set(1, 0.42, 1); noodles.position.y = 13.4; g.add(noodles);
      const meat = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 8), toon({ color: '#9c5633' }));
      meat.scale.set(1, 0.45, 1); meat.position.set(0, 14.9, 0); g.add(meat);
      for (const [gx, gz] of [[-1.6, 1.4], [1.8, -1.2], [0.5, 2.0]]) {
        const sc = new THREE.Mesh(new THREE.SphereGeometry(0.7, 6, 6), toon({ color: '#58b85c' }));
        sc.position.set(gx, 15.1, gz); g.add(sc);
      }
      for (const sd of [-0.4, 0.4]) {
        const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 10, 6), toon({ color: '#d99a5b' }));
        ch.position.set(2.5, 16.5, sd); ch.rotation.z = -0.55; g.add(ch);
      }
      const st = [];
      for (let k = 0; k < 3; k++) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), toon({ color: '#ffffff', transparent: true, opacity: 0.75 }));
        g.add(p); st.push(p);
      }
      animated.push((t) => {
        st.forEach((p, k) => {
          const u = (t * 0.7 + k / 3) % 1;
          p.position.set(Math.sin(t * 2 + k * 2) * 1.2, 15.8 + u * 7, Math.cos(t * 2 + k) * 1.0);
          const s = 0.6 + u * 0.9; p.scale.set(s, s, s);
        });
      });
      g.position.set(x, y + 6, z);
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(x, y + 28, z), zoom: L.zoom });
      continue;
    }

    // 15. 橋頭邊肉圓: cute giant bamboo steamer & glossy translucent Ba-Wan!
    if (L.id === 'bawan') {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.2, 3.2, 14), toon({ color: '#dfb172' }));
      base.position.y = 11.5; g.add(base);
      const bawan = new THREE.Mesh(new THREE.SphereGeometry(4.0, 12, 10), toon({ color: '#fff4dc' }));
      bawan.scale.set(1, 0.55, 1); bawan.position.y = 14.0; g.add(bawan);
      const sauce = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), toon({ color: '#f2785c' }));
      sauce.scale.set(1, 0.35, 1); sauce.position.y = 15.6; g.add(sauce);
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 6), toon({ color: '#58b85c' }));
      leaf.position.set(0.4, 16.4, 0.3); g.add(leaf);
      g.position.set(x, y + 4, z);
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(x, y + 25, z), zoom: L.zoom });
      continue;
    }

    // 16. 正典牛乳大王・第三市場: giant crispy cracker ice-cream sandwich brick!
    if (L.id === 'icebrick') {
      const cx = ob ? ob.cx : x, cz = ob ? ob.cz : z;
      const top = inf ? inf.top : y + 8;
      const g = new THREE.Group();
      const biscuit1 = new THREE.Mesh(new THREE.BoxGeometry(8, 1.2, 8), toon({ color: '#e8b86b' }));
      biscuit1.position.y = 2.0; g.add(biscuit1);
      const cream = new THREE.Mesh(new THREE.BoxGeometry(7.6, 3.6, 7.6), toon({ color: '#fff8e8' }));
      cream.position.y = 4.4; g.add(cream);
      const biscuit2 = new THREE.Mesh(new THREE.BoxGeometry(8, 1.2, 8), toon({ color: '#e8b86b' }));
      biscuit2.position.y = 6.8; g.add(biscuit2);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.6, 5.2, 10), toon({ color: '#9c4c3a' }));
      cup.position.set(7.5, 3.2, 0); g.add(cup);
      const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 4, 6), toon({ color: '#ff8db8' }));
      straw.position.set(7.8, 7.0, 0); straw.rotation.z = -0.25; g.add(straw);
      g.position.set(cx, top, cz);
      animated.push((t) => { g.rotation.y = Math.sin(t * 0.8) * 0.25; });
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(cx, top + 14, cz), zoom: L.zoom });
      continue;
    }

    // 17. 微熱山丘・土鳳梨酥: red-brick Sanheyuan + giant Q-version pineapple + pineapple fields!
    if (L.id === 'sunnyhills') {
      const g = new THREE.Group();
      const mainH = new THREE.Mesh(new THREE.BoxGeometry(22, 6, 10), toon({ color: '#c96548' }));
      mainH.position.set(0, 3, -6); g.add(mainH);
      const mr = hipRoof(12, 6, 3.6, '#b5563e'); mr.position.set(0, 6, -6); g.add(mr);
      for (const sx of [-11, 11]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(7, 5, 16), toon({ color: '#d47457' }));
        wing.position.set(sx, 2.5, 4); g.add(wing);
        const wr = hipRoof(4.2, 8.8, 2.6, '#b5563e'); wr.position.set(sx, 5, 4); g.add(wr);
      }
      const pBody = new THREE.Mesh(new THREE.SphereGeometry(5.2, 12, 10), toon({ color: '#f7b93c' }));
      pBody.scale.set(1, 1.35, 1); pBody.position.set(0, 8.5, 7); g.add(pBody);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(1.4, 5.5, 4), toon({ color: '#4ea854' }));
        leaf.position.set(Math.cos(a) * 1.8, 16.5, 7 + Math.sin(a) * 1.8);
        leaf.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4);
        g.add(leaf);
      }
      const pfMat = toon({ color: '#63b856' }), pyMat = toon({ color: '#f5c242' });
      for (let r = -2; r <= 2; r++) for (let c = 0; c < 4; c++) {
        const px = -26 - c * 7, pz = r * 7;
        const lf = new THREE.Mesh(new THREE.ConeGeometry(2.0, 2.2, 5), pfMat);
        lf.position.set(px, 1.1, pz); g.add(lf);
        const fr = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 6), pyMat);
        fr.position.set(px, 2.0, pz); g.add(fr);
      }
      g.position.set(x, y, z);
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(x, y + 24, z), zoom: L.zoom });
      continue;
    }

    // 18. 台灣麻糬主題館: 3 cute stacked pastel mochi!
    if (L.id === 'mochi') {
      const g = new THREE.Group();
      const colors = ['#fff5e4', '#ffc4d6', '#c5e8b7'];
      colors.forEach((col, k) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(4.6 - k * 0.8, 12, 10), toon({ color: col }));
        m.scale.set(1, 0.65, 1);
        m.position.y = 12 + k * 4.5;
        g.add(m);
      });
      g.position.set(x, y, z);
      animated.push((t) => { g.position.y = y + Math.sin(t * 2.5) * 0.8; });
      group.add(g);
      anchors.push({ L, pos: new THREE.Vector3(x, y + 28, z), zoom: L.zoom });
      continue;
    }
  }

  return { group, anchors, night, animated, eggs };
}

function skyBridge(cx, cz) {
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
    p.y -= 14 * 4 * t * (1 - t);
    deckPts.push(p);
    const c = A.clone().lerp(B, t); c.y += 9 - 10 * 4 * t * (1 - t);
    cableL.push(c.clone().add(new THREE.Vector3(nx * 1.6, 0, nz * 1.6)));
    cableR.push(c.clone().add(new THREE.Vector3(-nx * 1.6, 0, -nz * 1.6)));
  }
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
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cp), 48, 0.35, 6), lamps);
    tube.castShadow = true; g.add(tube);
    for (let i = 2; i < 40; i += 2) {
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
