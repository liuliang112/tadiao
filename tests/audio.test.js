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
  assert.equal(data.length, 22050 * 8);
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
  const kick = windowEnergy(0.002, 0.04);
  const between = windowEnergy(0.2, 0.04);
  const lead = windowEnergy(0.5, 0.12);
  assert.ok(kick > between * 1.4, `kick ${kick} should punch harder than the gap ${between}`);
  assert.ok(lead > 0.04, `melody ${lead} should stay audible`);
  assert.ok(windowEnergy(7.7, 0.12) < kick, "the loop ending should breathe before the next kick");
});
