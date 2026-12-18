const RATE = 22050;

let audioContext;
let musicSource = null;
let musicPlaying = false;
let wantMusic = false;
let sfxEnabled = true;
let musicEnabled = true;
let priming = false;
let musicReady = false;
let duckTimer = null;
const MUSIC_LEVEL = 0.42;
const sfx = {};

function createContext() {
  if (audioContext) return audioContext;
  try {
    const factory = globalThis.wx?.createWebAudioContext;
    if (typeof factory === "function") audioContext = factory();
    else {
      const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (AudioContext) audioContext = new AudioContext();
    }
  } catch {
    audioContext = null;
  }
  return audioContext;
}

function unlock() {
  const ctx = createContext();
  if (!ctx) return null;
  try {
    if (ctx.state === "suspended") ctx.resume?.();
  } catch {
    // 恢复失败时后面的播放会自己跳过。
  }
  return ctx;
}

function hash(n) {
  let x = n | 0;
  x = Math.imul(x ^ (x >>> 16), 2246822519);
  x = Math.imul(x ^ (x >>> 13), 3266489917);
  x ^= x >>> 16;
  return ((x >>> 0) / 4294967296) * 2 - 1;
}

function normalize(data) {
  let peak = 0;
  for (let i = 0; i < data.length; i += 1) peak = Math.max(peak, Math.abs(data[i]));
  const gain = peak > 0.001 ? 0.9 / peak : 1;
  const fade = Math.min(400, data.length);
  for (let i = 0; i < data.length; i += 1) {
    let edge = 1;
    if (i > data.length - fade) edge = (data.length - i) / fade;
    data[i] *= gain * edge;
  }
}

function ensureMusic() {
  if (musicSource) return musicSource;
  try {
    const createInner = globalThis.wx?.createInnerAudioContext;
    if (typeof createInner === "function") {
      const audio = createInner();
      audio.src = "audio/bgm.m4a";
      audio.loop = true;
      audio.volume = MUSIC_LEVEL;
      musicSource = audio;
      return audio;
    }
    if (typeof Audio === "function") {
      const audio = new Audio("/audio/bgm.m4a");
      audio.loop = true;
      audio.volume = MUSIC_LEVEL;
      musicSource = audio;
      return audio;
    }
  } catch (error) {
    console.error(error);
  }
  return null;
}

function toneBuffer(duration, writer) {
  const data = new Float32Array(Math.floor(RATE * duration));
  for (let i = 0; i < data.length; i += 1) data[i] = writer(i / RATE, i);
  normalize(data);
  return data;
}

function buildSfx() {
  sfx.releaseCargo = toneBuffer(0.28, (t, i) => {
    const n = hash(i + 9) * Math.exp(-t * 18) * 0.25;
    const body = Math.sin(Math.PI * 2 * 118 * t) * Math.exp(-t * 10) * 0.85;
    const click = Math.sin(Math.PI * 2 * 620 * t) * Math.exp(-t * 36) * 0.4;
    return n + body + click;
  });
  sfx.good = toneBuffer(0.26, (t) => {
    const thump = Math.sin(Math.PI * 2 * 150 * t) * Math.exp(-t * 18) * 0.7;
    const note = Math.sin(Math.PI * 2 * 523.25 * t) * Math.exp(-t * 7) * 0.4;
    return thump + note;
  });
  sfx.great = toneBuffer(0.34, (t) => {
    const thump = Math.sin(Math.PI * 2 * 160 * t) * Math.exp(-t * 16) * 0.55;
    const a = t > 0.02 ? Math.sin(Math.PI * 2 * 659.25 * (t - 0.02)) * Math.exp(-(t - 0.02) * 7) * 0.38 : 0;
    const b = t > 0.1 ? Math.sin(Math.PI * 2 * 880 * (t - 0.1)) * Math.exp(-(t - 0.1) * 6) * 0.34 : 0;
    return thump + a + b;
  });
  sfx.perfect = toneBuffer(0.5, (t) => {
    const thump = Math.sin(Math.PI * 2 * 170 * t) * Math.exp(-t * 14) * 0.5;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    let tone = 0;
    notes.forEach((freq, index) => {
      const start = index * 0.07;
      if (t < start) return;
      const dt = t - start;
      tone += Math.sin(Math.PI * 2 * freq * dt) * Math.exp(-dt * 6.5) * 0.32;
    });
    return thump + tone;
  });
  sfx.perfectChain = toneBuffer(0.22, (t) => Math.sin(Math.PI * 2 * 1568 * t) * Math.exp(-t * 9) * 0.35
    + Math.sin(Math.PI * 2 * 2093 * t) * Math.exp(-t * 10) * 0.18);
  sfx.risky = toneBuffer(0.3, (t, i) => {
    const thump = Math.sin(Math.PI * 2 * 120 * t) * Math.exp(-t * 10) * 0.7;
    const buzz = Math.sin(Math.PI * 2 * 185 * t) * Math.sin(Math.PI * 2 * 196 * t) * Math.exp(-t * 6) * 0.35;
    const grit = hash(i + 3) * Math.exp(-t * 20) * 0.15;
    return thump + buzz + grit;
  });
  sfx.over = toneBuffer(0.55, (t, i) => {
    const hit = hash(i + 11) * Math.exp(-t * 24) * 0.45;
    const fall = 240 - 150 * Math.min(1, t / 0.4);
    const metal = Math.sin(Math.PI * 2 * fall * t) * Math.exp(-t * 3.2) * 0.4;
    const sub = Math.sin(Math.PI * 2 * 98 * t) * Math.exp(-t * 4) * 0.25;
    return hit + metal + sub;
  });
}

export function primeAudio() {
  if (priming || musicReady) return;
  priming = true;
  setTimeout(() => {
    try {
      buildSfx();
    } catch (error) {
      console.error(error);
    }
    musicReady = true;
    priming = false;
    if (wantMusic) startMusic();
  }, 0);
}

function makeBuffer(ctx, data) {
  const rate = ctx.sampleRate || RATE;
  if (Math.abs(rate - RATE) < 20) {
    const buffer = ctx.createBuffer(1, data.length, RATE);
    buffer.getChannelData(0).set(data);
    return buffer;
  }
  const length = Math.max(1, Math.round(data.length * rate / RATE));
  const buffer = ctx.createBuffer(1, length, rate);
  const out = buffer.getChannelData(0);
  const scale = RATE / rate;
  for (let i = 0; i < length; i += 1) {
    const pos = i * scale;
    const index = Math.floor(pos);
    const frac = pos - index;
    const a = data[index] || 0;
    const b = data[Math.min(index + 1, data.length - 1)] || 0;
    out[i] = a + (b - a) * frac;
  }
  return buffer;
}

function playBuffer(data, gainValue) {
  const ctx = unlock();
  if (!ctx || !data) return;
  try {
    const now = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = makeBuffer(ctx, data);
    gain.gain.setValueAtTime(gainValue, now);
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
    source.onended = () => {
      try {
        source.disconnect();
        gain.disconnect();
      } catch {
        // 节点已经拆掉时忽略。
      }
    };
  } catch (error) {
    console.error(error);
  }
}

export function setSfxEnabled(enabled) {
  sfxEnabled = enabled !== false;
}

export function setMusicEnabled(enabled) {
  musicEnabled = enabled !== false;
  if (!musicEnabled) stopMusic();
}

function stopMusic() {
  wantMusic = false;
  musicPlaying = false;
  clearTimeout(duckTimer);
  duckTimer = null;
  try {
    musicSource?.pause?.();
  } catch {
    // 已经停过时忽略。
  }
}

export function startMusic() {
  if (!musicEnabled) {
    wantMusic = false;
    return;
  }
  wantMusic = true;
  unlock();
  const audio = ensureMusic();
  if (!audio || musicPlaying) return;
  try {
    audio.volume = MUSIC_LEVEL;
    const played = audio.play?.();
    played?.catch?.(() => {
      musicPlaying = false;
    });
    musicPlaying = true;
  } catch (error) {
    console.error(error);
    musicPlaying = false;
  }
}

function duckMusic(recover = 0.62) {
  const audio = musicSource;
  if (!audio) return;
  try {
    audio.volume = 0.08;
  } catch {
    return;
  }
  clearTimeout(duckTimer);
  duckTimer = setTimeout(() => {
    try {
      if (musicSource && musicEnabled) musicSource.volume = MUSIC_LEVEL;
    } catch {
      // 音量恢复失败不影响结算。
    }
  }, recover * 1000);
}

export function playDrop() {
  if (!sfxEnabled) return;
  duckMusic(0.5);
  playBuffer(sfx.releaseCargo, 0.95);
}

export function playLandingFeedback({ rating, perfectChain }) {
  if (!sfxEnabled) return;
  duckMusic(0.7);
  if (rating === "risky") playBuffer(sfx.risky, 0.85);
  else if (rating === "good") playBuffer(sfx.good, 0.82);
  else if (rating === "great") playBuffer(sfx.great, 0.86);
  else {
    playBuffer(sfx.perfect, 0.9);
    if (perfectChain >= 3) playBuffer(sfx.perfectChain, 0.4);
  }
}

export function playGameOver() {
  if (!sfxEnabled) return;
  playBuffer(sfx.over, 0.85);
  duckMusic(1.3);
}
