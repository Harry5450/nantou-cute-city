// Hand-illustrated Japanese anime/manga 2D canvas sprite textures for vehicles & chibi people.
import * as THREE from 'three';

const INK = '#45322a';

function mkCanvas(w, h, draw) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  return t;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

export function makeCarTexture(bodyCol = '#ff8b94') {
  return mkCanvas(128, 96, (g) => {
    // Shadow
    g.fillStyle = 'rgba(60,45,35,0.22)';
    g.beginPath(); g.ellipse(64, 84, 48, 8, 0, 0, Math.PI * 2); g.fill();
    // Cabin roof
    g.fillStyle = bodyCol; g.strokeStyle = INK; g.lineWidth = 4.5;
    roundRect(g, 32, 16, 62, 34, 16); g.fill(); g.stroke();
    // Windows
    g.fillStyle = '#c4ecff';
    roundRect(g, 39, 22, 22, 20, 6); g.fill(); g.stroke();
    roundRect(g, 66, 22, 22, 20, 6); g.fill(); g.stroke();
    // Lower body
    g.fillStyle = bodyCol;
    roundRect(g, 14, 40, 100, 32, 14); g.fill(); g.stroke();
    // Highlight stripe
    g.fillStyle = 'rgba(255,255,255,0.45)';
    roundRect(g, 24, 45, 80, 7, 4); g.fill();
    // Headlight & taillight
    g.fillStyle = '#fff394';
    g.beginPath(); g.arc(107, 55, 6, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#ff5252';
    g.beginPath(); g.arc(20, 55, 5.5, 0, Math.PI * 2); g.fill(); g.stroke();
    // Wheels
    for (const wx of [36, 92]) {
      g.fillStyle = '#3b3e47';
      g.beginPath(); g.arc(wx, 72, 13, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#f5f2eb';
      g.beginPath(); g.arc(wx, 72, 5.5, 0, Math.PI * 2); g.fill();
    }
  });
}

export function makeBusTexture() {
  return mkCanvas(160, 104, (g) => {
    g.fillStyle = 'rgba(60,45,35,0.22)';
    g.beginPath(); g.ellipse(80, 92, 64, 8, 0, 0, Math.PI * 2); g.fill();
    // Roof AC
    g.fillStyle = '#e5edf2'; g.strokeStyle = INK; g.lineWidth = 4;
    roundRect(g, 48, 8, 56, 12, 5); g.fill(); g.stroke();
    // Bus body
    g.fillStyle = '#fffaf0';
    roundRect(g, 12, 18, 136, 62, 14); g.fill(); g.stroke();
    // Orange Nantou Bus stripe
    g.fillStyle = '#ff8547';
    g.fillRect(14, 54, 132, 13);
    // Windows
    g.fillStyle = '#a8e0fa';
    for (const wx of [22, 50, 78, 106]) {
      roundRect(g, wx, 26, 22, 22, 5); g.fill(); g.stroke();
    }
    // Front headlight
    g.fillStyle = '#fff394';
    g.beginPath(); g.arc(140, 68, 5.5, 0, Math.PI * 2); g.fill(); g.stroke();
    // Wheels
    for (const wx of [40, 120]) {
      g.fillStyle = '#3b3e47';
      g.beginPath(); g.arc(wx, 82, 13, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#f5f2eb';
      g.beginPath(); g.arc(wx, 82, 5.5, 0, Math.PI * 2); g.fill();
    }
  });
}

export function makeScooterTexture(bodyCol = '#7fd1ae') {
  return mkCanvas(112, 112, (g) => {
    g.fillStyle = 'rgba(60,45,35,0.2)';
    g.beginPath(); g.ellipse(56, 98, 36, 7, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = INK; g.lineWidth = 4;
    // Wheels
    for (const wx of [30, 82]) {
      g.fillStyle = '#3b3e47';
      g.beginPath(); g.arc(wx, 86, 11, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#f0ece4';
      g.beginPath(); g.arc(wx, 86, 4.5, 0, Math.PI * 2); g.fill();
    }
    // Scooter body & front shield
    g.fillStyle = bodyCol;
    roundRect(g, 24, 64, 52, 18, 9); g.fill(); g.stroke();
    roundRect(g, 66, 46, 18, 34, 8); g.fill(); g.stroke();
    // Headlight
    g.fillStyle = '#fff394';
    g.beginPath(); g.arc(84, 52, 5.5, 0, Math.PI * 2); g.fill(); g.stroke();
    // Cute rider torso
    g.fillStyle = '#6bb4e8';
    roundRect(g, 40, 40, 22, 26, 8); g.fill(); g.stroke();
    // Rider head + yellow helmet + blush
    g.fillStyle = '#ffe1c6';
    g.beginPath(); g.arc(54, 28, 15, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#ffd452';
    g.beginPath(); g.arc(53, 25, 16, Math.PI * 0.92, Math.PI * 2.15); g.closePath(); g.fill(); g.stroke();
    // Cute eye & cheek
    g.fillStyle = INK; g.beginPath(); g.arc(62, 29, 2.3, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff9cb0'; g.beginPath(); g.arc(60, 34, 3, 0, Math.PI * 2); g.fill();
  });
}

export function makeCyclistTexture(jerseyCol = '#ff4d6d') {
  return mkCanvas(112, 112, (g) => {
    g.fillStyle = 'rgba(60,45,35,0.18)';
    g.beginPath(); g.ellipse(56, 98, 36, 7, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = INK; g.lineWidth = 4;
    // Thin road bike wheels
    for (const wx of [28, 84]) {
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.beginPath(); g.arc(wx, 82, 14, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    // Bike frame
    g.beginPath(); g.moveTo(28, 82); g.lineTo(54, 58); g.lineTo(84, 82); g.moveTo(54, 58); g.lineTo(74, 52); g.stroke();
    // Leaning cyclist
    g.fillStyle = jerseyCol;
    roundRect(g, 42, 36, 26, 22, 8); g.fill(); g.stroke();
    // Aero helmet & face
    g.fillStyle = '#ffe1c6';
    g.beginPath(); g.arc(68, 28, 13, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = jerseyCol;
    g.beginPath(); g.arc(66, 24, 14, Math.PI, Math.PI * 2.1); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(74, 29, 2.2, 0, Math.PI * 2); g.fill();
  });
}

export function makeChibiPersonTexture(shirtCol = '#ff7b89', hairCol = '#4a352a') {
  return mkCanvas(96, 112, (g) => {
    g.fillStyle = 'rgba(60,45,35,0.2)';
    g.beginPath(); g.ellipse(48, 102, 22, 6, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = INK; g.lineWidth = 4;
    // Little legs
    g.fillStyle = '#4e5d73';
    roundRect(g, 33, 76, 12, 22, 5); g.fill(); g.stroke();
    roundRect(g, 51, 76, 12, 22, 5); g.fill(); g.stroke();
    // Cute shirt body
    g.fillStyle = shirtCol;
    roundRect(g, 28, 50, 40, 32, 12); g.fill(); g.stroke();
    // Big chibi head
    g.fillStyle = '#ffe3c8';
    g.beginPath(); g.arc(48, 34, 22, 0, Math.PI * 2); g.fill(); g.stroke();
    // Fluffy hair bangs
    g.fillStyle = hairCol;
    g.beginPath(); g.arc(48, 30, 23, Math.PI * 0.95, Math.PI * 2.05); g.closePath(); g.fill(); g.stroke();
    // Sparkling anime eyes & blush!
    g.fillStyle = INK;
    g.beginPath(); g.arc(40, 36, 3.2, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(56, 36, 3.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(39, 34.5, 1.2, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(55, 34.5, 1.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff9eb5';
    g.beginPath(); g.ellipse(34, 41, 4, 2.5, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(62, 41, 4, 2.5, 0, 0, Math.PI * 2); g.fill();
    // Smile
    g.lineWidth = 2.5;
    g.beginPath(); g.arc(48, 41, 4, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  });
}
