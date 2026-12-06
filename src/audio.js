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
// Studio AI-Generated 4-Period BGM (Lyria 3) with Seamless Zero-Gap Looping:
//   morning (05:00–09:30): ./bgm-morning.mp3
//   day     (09:30–16:30): ./bgm-day.mp3
//   sunset  (16:30–19:30): ./bgm-sunset.mp3
//   night   (19:30–05:00): ./bgm-night.mp3
// Uses Web Audio decoded buffers + automatic silence trimming + 3.0s overlap
// self-crossfade so every track loops infinitely with ZERO abrupt cuts!
// ---------------------------------------------------------------------------
const BGM_URLS = {
  morning: './bgm-morning.mp3',
  day: './bgm-day.mp3',
  sunset: './bgm-sunset.mp3',
  night: './bgm-night.mp3',
};
const BGM_VOL = 0.46;
const LOOP_XFADE = 3.0; // seconds of smooth overlap between loop iterations

let bgmOn = false;
let currentPeriod = 'day';
let bgmMaster = null;
const trackState = {}; // period -> { loading, buffer, trimStart, trimEnd, gain, activeSources, timer }

function ensureBgmCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  if (!bgmMaster) {
    bgmMaster = ctx.createGain();
    bgmMaster.gain.value = BGM_VOL;
    bgmMaster.connect(ctx.destination);
  }
  return ctx;
}

function findTrimBounds(buffer) {
  const ch = buffer.getChannelData(0);
  const sr = buffer.sampleRate;
  const thresh = 0.008;
  let s = 0, e = ch.length - 1;
  while (s < ch.length && Math.abs(ch[s]) < thresh) s++;
  while (e > s && Math.abs(ch[e]) < thresh) e--;
  const start = Math.max(0, s / sr - 0.04);
  const end = Math.min(buffer.duration, e / sr + 0.04);
  return (end - start > 6) ? [start, end] : [0, buffer.duration];
}

async function loadTrack(period) {
  if (trackState[period]?.buffer) return trackState[period];
  if (trackState[period]?.loading) return trackState[period].loading;
  const c = ensureBgmCtx(); if (!c) return null;
  const st = trackState[period] || (trackState[period] = { activeSources: [] });
  st.loading = fetch(BGM_URLS[period])
    .then((r) => r.arrayBuffer())
    .then((ab) => c.decodeAudioData(ab))
    .then((buf) => {
      const [ts, te] = findTrimBounds(buf);
      st.buffer = buf;
      st.trimStart = ts;
      st.trimEnd = te;
      st.gain = c.createGain();
      st.gain.gain.value = 0;
      st.gain.connect(bgmMaster);
      st.loading = null;
      return st;
    })
    .catch(() => { st.loading = null; return null; });
  return st.loading;
}

function stopTrackLoop(period) {
  const st = trackState[period];
  if (!st) return;
  if (st.timer) { clearTimeout(st.timer); st.timer = null; }
  if (st.activeSources) {
    for (const s of st.activeSources) { try { s.stop(); } catch (_) {} }
    st.activeSources = [];
  }
  st.looping = false;
}

function startTrackLoop(period) {
  const c = ensureBgmCtx(); if (!c) return;
  const st = trackState[period];
  if (!st?.buffer || st.looping) return;
  st.looping = true;

  const dur = st.trimEnd - st.trimStart;
  const xf = Math.min(LOOP_XFADE, dur * 0.28);
  const step = Math.max(2, dur - xf);

  const schedulePass = (when, firstPass) => {
    if (!st.looping || !bgmOn) return;
    const src = c.createBufferSource();
    src.buffer = st.buffer;
    const env = c.createGain();
    const fadeIn = firstPass ? 0.6 : xf;
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(1.0, when + fadeIn);
    env.gain.setValueAtTime(1.0, Math.max(when + fadeIn, when + dur - xf));
    env.gain.linearRampToValueAtTime(0.0001, when + dur);

    src.connect(env);
    env.connect(st.gain);
    src.start(when, st.trimStart, dur);
    st.activeSources.push(src);
    src.onended = () => {
      st.activeSources = st.activeSources.filter((x) => x !== src);
    };

    const nextWhen = when + step;
    const waitMs = Math.max(200, (nextWhen - c.currentTime - 1.2) * 1000);
    st.timer = setTimeout(() => schedulePass(nextWhen, false), waitMs);
  };

  schedulePass(c.currentTime + 0.05, true);
}

async function syncBgmPlayback() {
  const c = ensureBgmCtx(); if (!c) return;
  const now = c.currentTime;

  if (!bgmOn) {
    for (const p of Object.keys(trackState)) {
      const st = trackState[p];
      if (st?.gain) {
        st.gain.gain.cancelScheduledValues(now);
        st.gain.gain.setValueAtTime(st.gain.gain.value, now);
        st.gain.gain.linearRampToValueAtTime(0.0001, now + 0.6);
      }
      setTimeout(() => { if (!bgmOn) stopTrackLoop(p); }, 700);
    }
    return;
  }

  const target = currentPeriod;
  const st = await loadTrack(target);
  if (!st || !bgmOn || currentPeriod !== target) return;

  startTrackLoop(target);
  const tNow = c.currentTime;
  for (const p of Object.keys(trackState)) {
    const s = trackState[p];
    if (!s?.gain) continue;
    s.gain.gain.cancelScheduledValues(tNow);
    s.gain.gain.setValueAtTime(s.gain.gain.value, tNow);
    if (p === target) {
      s.gain.gain.linearRampToValueAtTime(1.0, tNow + 1.6);
    } else {
      s.gain.gain.linearRampToValueAtTime(0.0001, tNow + 1.6);
      setTimeout(() => { if (currentPeriod !== p || !bgmOn) stopTrackLoop(p); }, 1800);
    }
  }
}

export function periodFromHour(hour) {
  if (hour >= 5 && hour < 9.5) return 'morning';
  if (hour >= 9.5 && hour < 16.5) return 'day';
  if (hour >= 16.5 && hour < 19.5) return 'sunset';
  return 'night';
}

export function setBgmEnabled(on) {
  bgmOn = on;
  syncBgmPlayback();
}

export function isBgmEnabled() { return bgmOn; }

export function setBgmPeriod(hour) {
  const next = periodFromHour(hour);
  if (next === currentPeriod) return;
  currentPeriod = next;
  if (bgmOn) syncBgmPlayback();
}

export function setBgmNight(isNight) {
  setBgmPeriod(isNight ? 21 : 11);
}


