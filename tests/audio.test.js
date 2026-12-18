import assert from "node:assert/strict";
import test from "node:test";
import { TowerBuildGame, topChromeShift } from "../src/game.js";

test("the score bar moves up to the capsule and stays on screen", () => {
  assert.equal(topChromeShift(0, 90), 0);
  assert.equal(topChromeShift(10, 90), 0);
  assert.equal(topChromeShift(155, 91), -64);
  assert.equal(topChromeShift(155, 400), 0);
});

test("the crane hook rises with the top gap and keeps the rope length", () => {
  const game = Object.create(TowerBuildGame.prototype);
  game.swingTime = 0;
  game.height = 0;
  game.chromeShift = () => 0;
  const parked = game.hookPosition();
  game.chromeShift = () => -64;
  const raised = game.hookPosition();
  assert.equal(raised.hookY, parked.hookY - 64);
  assert.equal(raised.x, parked.x);
});

test("the box still drops when the sound effect throws", () => {
  const game = Object.create(TowerBuildGame.prototype);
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
  game.releaseCargo();
  assert.equal(game.state, "falling");
  assert.equal(game.dropBox.x, 180);
  assert.equal(game.dropBox.y, 240);
});

test("a throwing sound hook does not stop the next frame", () => {
  const game = Object.create(TowerBuildGame.prototype);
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
