const RATE = 22050;
const LOOP_SAMPLES = 176400;
const LOOP = LOOP_SAMPLES / RATE;

let audioContext;
let musicGain;
let musicSource = null;
let musicPlaying = false;
let wantMusic = false;
let sfxEnabled = true;
let musicEnabled = true;
let priming = false;
let musicReady = false;
let musicData = null;
const MUSIC_LEVEL = 0.16;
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

const MELODY = [329.63, 392, 440, 392, 329.63, 293.66, 261.63, 293.66, 392, 440, 523.25, 440, 392, 329.63, 293.66, 261.63];

function addTone(data, from, to, start, duration, frequency, amplitude) {
  const begin = Math.max(from, Math.floor(start * RATE));
  const end = Math.min(to, Math.floor((start + duration) * RATE));
  for (let i = begin; i < end; i += 1) {
    const time = i / RATE - start;
    const attack = Math.min(1, time / 0.03);
    const release = Math.exp(-time * 3.1);
    data[i] += Math.sin(Math.PI * 2 * frequency * time) * amplitude * attack * release;
  }
}

function mixMusic(data, from, to) {
  for (let i = from; i < to; i += 1) data[i] = 0;
  MELODY.forEach((frequency, index) => {
    addTone(data, from, to, index * 0.5, 0.42, frequency, 0.22);
    if (index % 2 === 0) addTone(data, from, to, index * 0.5, 0.46, 130.81, 0.12);
  });
}

function toneBuffer(duration, writer) {
  const data = new Float32Array(Math.floor(RATE * duration));
  for (let i = 0; i < data.length; i += 1) data[i] = writer(i / RATE, i);
  normalize(data);
  return data;
}

function buildSfx() {
  sfx.drop = toneBuffer(0.28, (t, i) => {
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
  sfx.combo = toneBuffer(0.22, (t) => Math.sin(Math.PI * 2 * 1568 * t) * Math.exp(-t * 9) * 0.35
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

export function renderMusicBuffer() {
  const data = new Float32Array(Math.floor(RATE * LOOP));
  mixMusic(data, 0, data.length);
  normalize(data);
  return data;
}

function pump() {
  if (!musicData) {
    musicData = new Float32Array(Math.floor(RATE * LOOP));
    musicData._cursor = 0;
  }
  const from = musicData._cursor || 0;
  const to = Math.min(musicData.length, from + 3072);
  mixMusic(musicData, from, to);
  musicData._cursor = to;
  if (to < musicData.length) {
    setTimeout(pump, 0);
    return;
  }
  delete musicData._cursor;
  normalize(musicData);
  musicReady = true;
  priming = false;
  if (wantMusic) startMusic();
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
    pump();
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
  const source = musicSource;
  musicSource = null;
  musicPlaying = false;
  try {
    source?.stop?.();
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
  const ctx = unlock();
  if (!ctx || musicPlaying || !musicReady) return;
  try {
    const now = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
    const source = ctx.createBufferSource();
    musicGain = ctx.createGain();
    source.buffer = makeBuffer(ctx, musicData);
    source.loop = true;
    musicSource = source;
    musicGain.gain.setValueAtTime(MUSIC_LEVEL, now);
    source.connect(musicGain);
    musicGain.connect(ctx.destination);
    source.start(now);
    musicPlaying = true;
  } catch (error) {
    console.error(error);
    musicPlaying = false;
  }
}

function duckMusic(recover = 0.62) {
  const ctx = audioContext;
  if (!ctx || !musicGain?.gain) return;
  try {
    const now = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
    musicGain.gain.cancelScheduledValues?.(now);
    musicGain.gain.setValueAtTime(0.03, now);
    musicGain.gain.linearRampToValueAtTime?.(MUSIC_LEVEL, now + recover);
  } catch {
    // 音量包络失败不影响结算。
  }
}

export function playDrop() {
  if (!sfxEnabled) return;
  duckMusic(0.5);
  playBuffer(sfx.drop, 0.95);
}

export function playLandingFeedback({ rating, combo }) {
  if (!sfxEnabled) return;
  duckMusic(0.7);
  if (rating === "risky") playBuffer(sfx.risky, 0.85);
  else if (rating === "good") playBuffer(sfx.good, 0.82);
  else if (rating === "great") playBuffer(sfx.great, 0.86);
  else {
    playBuffer(sfx.perfect, 0.9);
    if (combo >= 3) playBuffer(sfx.combo, 0.4);
  }
}

export function playGameOver() {
  if (!sfxEnabled) return;
  playBuffer(sfx.over, 0.85);
  duckMusic(1.3);
}
