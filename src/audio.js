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
// Cozy Japanese-Town Adaptive BGM (Music Box + Warm Rhodes Chords)
// ---------------------------------------------------------------------------
let bgmOn = false;
let bgmTimer = null;
let bgmStep = 0;
let bgmNight = false;

// Pentatonic Ghibli / Animal Crossing style melodies (MIDI note numbers)
const DAY_MELODY = [
  72, 74, 76, 79, 76, 74, 72, 0,
  69, 72, 74, 76, 74, 0, 72, 0,
  76, 79, 81, 79, 76, 74, 72, 74,
  76, 74, 72, 69, 72, 0, 0, 0,
];
const NIGHT_MELODY = [
  67, 0, 72, 0, 74, 76, 72, 0,
  69, 0, 72, 0, 67, 0, 0, 0,
  65, 0, 69, 0, 72, 74, 72, 0,
  67, 0, 64, 0, 60, 0, 0, 0,
];
// 4-bar warm major7 / add9 chord progression: Cmaj7 -> Am7 -> Fmaj7 -> G6
const CHORDS = [
  [48, 55, 59, 64],
  [45, 52, 55, 60],
  [41, 48, 52, 57],
  [43, 50, 55, 59],
];

const m2f = (m) => 440 * Math.pow(2, (m - 69) / 12);

function playMusicBox(midi, vol = 0.045, dur = 0.65) {
  const c = ensure(); if (!c) return;
  const t0 = c.currentTime;
  const f = m2f(midi);
  const o = c.createOscillator(), g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(f, t0);
  // Subtle harmonic bell shimmer
  const o2 = c.createOscillator(), g2 = c.createGain();
  o2.type = 'triangle';
  o2.frequency.setValueAtTime(f * 2, t0);
  g2.gain.setValueAtTime(vol * 0.22, t0);
  g2.gain.exponentialRampToValueAtTime(0.0005, t0 + dur * 0.45);

  g.gain.setValueAtTime(0.0008, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0006, t0 + dur);

  o.connect(g); g.connect(c.destination);
  o2.connect(g2); g2.connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
  o2.start(t0); o2.stop(t0 + dur * 0.5);
}

function playPadChord(notes, vol = 0.022, dur = 2.4) {
  const c = ensure(); if (!c) return;
  const t0 = c.currentTime;
  for (const m of notes) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(m2f(m), t0);
    g.gain.setValueAtTime(0.0005, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
}

function bgmTick() {
  if (!bgmOn || !enabled) return;
  const mel = bgmNight ? NIGHT_MELODY : DAY_MELODY;
  const idx = bgmStep % mel.length;
  if (idx % 8 === 0) {
    const chord = CHORDS[(idx / 8) % CHORDS.length];
    playPadChord(chord, bgmNight ? 0.018 : 0.022, bgmNight ? 3.2 : 2.3);
  }
  const note = mel[idx];
  if (note > 0) {
    playMusicBox(note, bgmNight ? 0.036 : 0.045, bgmNight ? 1.1 : 0.7);
  }
  bgmStep++;
}

export function setBgmEnabled(on) {
  bgmOn = on;
  clearInterval(bgmTimer);
  bgmTimer = null;
  if (on && enabled) {
    ensure();
    bgmTick();
    bgmTimer = setInterval(bgmTick, bgmNight ? 480 : 340);
  }
}

export function isBgmEnabled() { return bgmOn; }

export function setBgmNight(isNight) {
  if (bgmNight === isNight) return;
  bgmNight = isNight;
  if (bgmOn) setBgmEnabled(true); // refresh tempo smoothly
}

