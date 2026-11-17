const RATE = 22050;
const LOOP = 8;

let audioContext;
let musicGain;
let musicPlaying = false;
let wantMusic = false;
let priming = false;
let musicReady = false;
let musicData = null;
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

function mixMusic(data, from, to) {
  // 120 BPM，四小节。低音走一句上行，主旋律在高音区应答，方便手机喇叭听清。
  const bass = [
    146.83, 146.83, 174.61, 146.83, 220, 220, 174.61, 146.83,
    261.63, 261.63, 220, 174.61, 146.83, 174.61, 220, 261.63,
    146.83, 174.61, 220, 261.63, 293.66, 261.63, 220, 174.61,
    220, 174.61, 146.83, 130.81, 146.83, 0, 0, 0,
  ];
  const lead = [
    587.33, 0, 698.46, 783.99, 880, 0, 783.99, 698.46,
    880, 1046.5, 0, 880, 783.99, 0, 698.46, 587.33,
    698.46, 880, 1046.5, 1174.66, 1046.5, 0, 880, 783.99,
    880, 698.46, 587.33, 523.25, 587.33, 0, 0, 0,
  ];
  for (let i = from; i < to; i += 1) {
    const t = i / RATE;
    let sample = 0;
    const kick = t % 0.5;
    if (kick < 0.11) {
      const sweep = 190 - 80 * Math.min(1, kick / 0.05);
      sample += Math.sin(Math.PI * 2 * sweep * kick) * Math.exp(-kick * 26) * 0.62;
      sample += Math.sin(Math.PI * 2 * 920 * kick) * Math.exp(-kick * 160) * 0.22;
    }
    let snareAt = (t - 0.5) % 1;
    if (snareAt < 0) snareAt += 1;
    if (snareAt < 0.15) {
      const n = hash(i + 17) - 0.65 * hash(i + 16);
      sample += n * Math.exp(-snareAt * 18) * 0.42;
      sample += Math.sin(Math.PI * 2 * 196 * snareAt) * Math.exp(-snareAt * 22) * 0.28;
    }
    if (t > 7.5) {
      const fill = (t - 7.5) % 0.125;
      if (fill < 0.07) sample += hash(i + 90) * Math.exp(-fill * 28) * 0.22;
    }
    const hat = t % 0.25;
    const offbeat = Math.floor(t / 0.25) % 2 === 1;
    if (hat < (offbeat ? 0.04 : 0.018)) {
      const n = hash(i + 400) - 0.85 * hash(i + 399);
      sample += n * Math.exp(-hat * (offbeat ? 62 : 110)) * (offbeat ? 0.14 : 0.06);
      sample += Math.sin(Math.PI * 2 * 5200 * hat) * Math.exp(-hat * 220) * 0.04;
    }
    const eighth = Math.floor(t / 0.25);
    const local = t - eighth * 0.25;
    const bassFreq = bass[eighth];
    if (bassFreq && local < 0.22) {
      const bent = bassFreq * (1 + 0.035 * Math.exp(-local * 70));
      const phase = Math.PI * 2 * bent * local;
      const pluck = Math.exp(-local * 13);
      sample += (Math.sin(phase) * 0.62 + Math.sin(phase * 2) * 0.24 + Math.sin(phase * 3) * 0.08) * pluck * 0.46;
    }
    const leadFreq = lead[eighth];
    if (leadFreq && local < 0.23) {
      const phase = Math.PI * 2 * leadFreq * local;
      const pluck = Math.exp(-local * 8.5);
      sample += (Math.sin(phase) + Math.sin(phase * 2.004) * 0.22) * pluck * 0.2;
    }
    if (t > 7.55) {
      const rise = (t - 7.55) / 0.4;
      sample += hash(i + 1200) * rise * rise * 0.08;
    }
    data[i] = sample;
  }
}

function toneBuffer(duration, writer) {
  const data = new Float32Array(Math.floor(RATE * duration));
  for (let i = 0; i < data.length; i += 1) data[i] = writer(i / RATE, i);
  normalize(data);
  return data;
}

function buildSfx() {
  sfx.drop = toneBuffer(0.16, (t, i) => {
    const n = hash(i + 9) * Math.exp(-t * 16) * 0.4;
    const click = Math.sin(Math.PI * 2 * 740 * t) * Math.exp(-t * 48) * 0.45
      + Math.sin(Math.PI * 2 * 430 * t) * Math.exp(-t * 36) * 0.25;
    return n + click;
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

export function startMusic() {
  wantMusic = true;
  const ctx = unlock();
  if (!ctx || musicPlaying || !musicReady) return;
  try {
    const now = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
    const source = ctx.createBufferSource();
    musicGain = ctx.createGain();
    source.buffer = makeBuffer(ctx, musicData);
    source.loop = true;
    musicGain.gain.setValueAtTime(0.34, now);
    source.connect(musicGain);
    musicGain.connect(ctx.destination);
    source.start(now);
    musicPlaying = true;
  } catch (error) {
    console.error(error);
    musicPlaying = false;
  }
}

function duckMusic() {
  const ctx = audioContext;
  if (!ctx || !musicGain?.gain) return;
  try {
    const now = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
    musicGain.gain.cancelScheduledValues?.(now);
    musicGain.gain.setValueAtTime(0.1, now);
    musicGain.gain.linearRampToValueAtTime?.(0.34, now + 1.1);
  } catch {
    // 音量包络失败不影响结算。
  }
}

export function playDrop() {
  playBuffer(sfx.drop, 0.55);
}

export function playLandingFeedback({ rating, combo }) {
  if (rating === "risky") playBuffer(sfx.risky, 0.7);
  else if (rating === "good") playBuffer(sfx.good, 0.66);
  else if (rating === "great") playBuffer(sfx.great, 0.7);
  else {
    playBuffer(sfx.perfect, 0.74);
    if (combo >= 3) playBuffer(sfx.combo, 0.4);
  }
}

export function playGameOver() {
  playBuffer(sfx.over, 0.72);
  duckMusic();
}
