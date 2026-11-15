import assert from "node:assert/strict";
import test from "node:test";
import { StackGame } from "../src/game.js";

test("a failed run can continue exactly once", () => {
  let continues = 0;
  const game = Object.create(StackGame.prototype);
  Object.assign(game, {
    state: "over",
    usedContinue: false,
    assisted: false,
    angle: 0.16,
    targetAngle: 0.12,
    angularVelocity: 0.7,
    stability: 20,
    dropBox: { x: 1 },
    height: 9,
    cleanHeight: 9,
    score: 900,
    demoMode: false,
    hooks: { onContinue: () => { continues += 1; } },
  });

  game.continueGame();
  assert.equal(game.state, "swing");
  assert.equal(game.usedContinue, true);
  assert.equal(game.assisted, true);
  assert.equal(game.dropBox, null);
  assert.equal(continues, 1);

  game.state = "over";
  game.continueGame();
  assert.equal(game.state, "over");
  assert.equal(continues, 1);
});
