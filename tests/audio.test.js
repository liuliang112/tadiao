import assert from "node:assert/strict";
import test from "node:test";
import { renderMusicBuffer } from "../src/audio.js";
import { StackGame, topChromeShift } from "../src/game.js";

test("the score bar moves up to the capsule and stays on screen", () => {
  assert.equal(topChromeShift(0, 90), 0);
  assert.equal(topChromeShift(10, 90), 0);
  assert.equal(topChromeShift(155, 91), -64);
  assert.equal(topChromeShift(155, 400), 0);
});

test("the box still drops when the sound effect throws", () => {
  const game = Object.create(StackGame.prototype);
  Object.assign(game, {
    state: "swing",
    height: 0,
    swingTime: 0.4,
    demoMode: false,
    hooks: {
      onDrop() {
        throw new Error("sound failed");
      },
    },
    hookPosition: () => ({ x: 180, boxY: 240, velocityX: 40, velocityY: 0 }),
  });
  game.drop();
  assert.equal(game.state, "falling");
  assert.equal(game.dropBox.x, 180);
  assert.equal(game.dropBox.y, 240);
});

test("a throwing sound hook does not stop the next frame", () => {
  const game = Object.create(StackGame.prototype);
  let frames = 0;
  Object.assign(game, {
    running: true,
    loopToken: 1,
    lastTime: 0,
    nowMs: () => 32,
    update() {
      throw new Error("sound failed");
    },
    render() {},
    scheduleFrame() {
      frames += 1;
    },
  });
  game.frame(0, 1);
  assert.equal(frames, 1);
});

test("the music loop has a beat and a melody", () => {
  const data = renderMusicBuffer();
  assert.equal(data.length, 176400);
  assert.ok(data.every((sample) => Number.isFinite(sample)));
  let peak = 0;
  for (let i = 0; i < data.length; i += 1) peak = Math.max(peak, Math.abs(data[i]));
  assert.ok(peak > 0.82 && peak <= 0.91);
  const windowEnergy = (start, seconds) => {
    const from = Math.floor(start * 22050);
    const to = Math.floor((start + seconds) * 22050);
    let sum = 0;
    for (let i = from; i < to; i += 1) sum += data[i] * data[i];
    return Math.sqrt(sum / (to - from));
  };
  const note = windowEnergy(0.1, 0.2);
  const lift = windowEnergy(5.05, 0.2);
  assert.ok(note > 0.04, `the hook ${note} should be easy to sing`);
  assert.ok(lift > 0.04, `the high point ${lift} should answer the hook`);
  [0.1, 2.1, 5.1, 7.1].forEach((start) => {
    const energy = windowEnergy(start, 0.2);
    assert.ok(energy > 0.02, `the phrase should stay connected at ${start}s (${energy})`);
  });
});
