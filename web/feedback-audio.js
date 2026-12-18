let audioContext;

function context() {
  if (!audioContext) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) audioContext = new AudioContext();
  }
  if (audioContext?.state === "suspended") audioContext.resume();
  return audioContext;
}

function tone(ctx, frequency, start, duration, gainValue, type = "sine") {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

export function playLandingFeedback({ rating, perfectChain }) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  tone(ctx, 92, now, 0.09, 0.08, "triangle");

  if (rating === "risky") {
    tone(ctx, 155, now + 0.03, 0.16, 0.06, "square");
    navigator.vibrate?.(30);
  } else if (rating === "good") {
    tone(ctx, 440, now + 0.04, 0.13, 0.055);
    navigator.vibrate?.(12);
  } else if (rating === "great") {
    tone(ctx, 523, now + 0.03, 0.12, 0.06);
    tone(ctx, 659, now + 0.11, 0.17, 0.055);
    navigator.vibrate?.([10, 25, 10]);
  } else {
    const lift = Math.min(perfectChain, 8) * 12;
    tone(ctx, 659 + lift, now + 0.02, 0.14, 0.065);
    tone(ctx, 784 + lift, now + 0.1, 0.16, 0.06);
    tone(ctx, 988 + lift, now + 0.19, 0.22, 0.055);
    navigator.vibrate?.([12, 22, 12]);
  }
}
