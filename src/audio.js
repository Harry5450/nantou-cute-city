// Zero-dependency Web Audio synthesizer for cute Japanese-game SFX & rain ambiance.
let ctx = null;
let enabled = true;
let rainNode = null;
let rainGain = null;

function ensure() {
  if (!enabled) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function setSoundEnabled(on) {
  enabled = on;
  if (!on && rainGain && ctx) rainGain.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
}
export function isSoundEnabled() { return enabled; }

function tone(freq, dur, type = 'sine', vol = 0.12, delay = 0, freqEnd = null) {
  const c = ensure(); if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
  g.gain.setValueAtTime(0.001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g); g.connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

export function playStamp() {
  tone(587, 0.12, 'triangle', 0.12, 0);
  tone(880, 0.22, 'triangle', 0.13, 0.09);
}

export function playFortune() {
  // Wooden fortune-box clacks + lucky chime
  for (let i = 0; i < 3; i++) tone(320 + i * 35, 0.055, 'square', 0.07, i * 0.11, 180);
  tone(659, 0.16, 'sine', 0.11, 0.38);
  tone(784, 0.16, 'sine', 0.11, 0.48);
  tone(1046, 0.35, 'sine', 0.13, 0.58);
}

export function playFirework() {
  const c = ensure(); if (!c) return;
  // Whistle up
  tone(420, 0.26, 'sine', 0.06, 0, 1280);
  // Soft filtered noise pop
  const t0 = c.currentTime + 0.28;
  const len = Math.floor(c.sampleRate * 0.45);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
  const src = c.createBufferSource(); src.buffer = buf;
  const flt = c.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.setValueAtTime(950, t0);
  const g = c.createGain(); g.gain.setValueAtTime(0.18, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.45);
  src.connect(flt); flt.connect(g); g.connect(c.destination);
  src.start(t0);
}

export function playAnimal(id) {
  if (id === 'cat') {
    // Cute "Meow~"
    tone(720, 0.18, 'triangle', 0.12, 0, 960);
    tone(960, 0.28, 'triangle', 0.12, 0.16, 560);
  } else if (id === 'monkey') {
    // Playful "Oo-oo-ah!"
    tone(520, 0.1, 'sine', 0.11, 0, 820);
    tone(620, 0.12, 'sine', 0.11, 0.13, 980);
    tone(860, 0.16, 'sine', 0.12, 0.27, 640);
  } else {
    // Gentle bird chirp
    tone(1400, 0.09, 'sine', 0.09, 0, 2100);
    tone(1600, 0.11, 'sine', 0.09, 0.12, 2300);
  }
}

export function setRainAudio(on) {
  if (!on) {
    if (rainGain && ctx) rainGain.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
    return;
  }
  const c = ensure(); if (!c) return;
  if (!rainNode) {
    const len = c.sampleRate * 2;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const flt = c.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 1100; flt.Q.value = 0.7;
    rainGain = c.createGain(); rainGain.gain.value = 0;
    src.connect(flt); flt.connect(rainGain); rainGain.connect(c.destination);
    src.start();
    rainNode = src;
  }
  rainGain.gain.setTargetAtTime(0.055, c.currentTime, 0.25);
}

// ---------------------------------------------------------------------------
// Studio AI-Generated BGM (Lyria 3): ./bgm-day.mp3 & ./bgm-night.mp3
// Smooth crossfade between daytime sunny town & nighttime riverside lullaby!
// ---------------------------------------------------------------------------
let bgmOn = false;
let bgmNight = false;
let dayAudio = null;
let nightAudio = null;
let fadeTimer = null;
const TARGET_VOL = 0.45;

function initTracks() {
  if (dayAudio) return;
  dayAudio = new Audio('./bgm-day.mp3');
  dayAudio.loop = true;
  dayAudio.volume = 0;
  nightAudio = new Audio('./bgm-night.mp3');
  nightAudio.loop = true;
  nightAudio.volume = 0;
}

function updateVolumes() {
  if (!dayAudio || !nightAudio) return;
  const wantDay = bgmOn && enabled && !bgmNight ? TARGET_VOL : 0;
  const wantNight = bgmOn && enabled && bgmNight ? TARGET_VOL : 0;
  clearInterval(fadeTimer);
  fadeTimer = setInterval(() => {
    let done = true;
    for (const [el, target] of [[dayAudio, wantDay], [nightAudio, wantNight]]) {
      const diff = target - el.volume;
      if (Math.abs(diff) > 0.02) {
        el.volume = Math.max(0, Math.min(1, el.volume + diff * 0.18));
        done = false;
      } else {
        el.volume = target;
        if (target === 0 && !el.paused) el.pause();
      }
    }
    if (done) clearInterval(fadeTimer);
  }, 60);
}

export function setBgmEnabled(on) {
  bgmOn = on;
  initTracks();
  if (on && enabled) {
    const active = bgmNight ? nightAudio : dayAudio;
    active.play().catch(() => {});
  }
  updateVolumes();
}

export function isBgmEnabled() { return bgmOn; }

export function setBgmNight(isNight) {
  if (bgmNight === isNight) return;
  bgmNight = isNight;
  if (bgmOn && enabled) {
    initTracks();
    const active = bgmNight ? nightAudio : dayAudio;
    active.play().catch(() => {});
    updateVolumes();
  }
}

