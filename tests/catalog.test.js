import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { BACKGROUNDS, COIN_PACKS, CRANES, SKINS } from "../src/catalog.js";

const require = createRequire(import.meta.url);
const { COIN_PACKS: SERVER_PACKS, PREMIUM_ITEMS } = require("../cloudfunctions/commerce/rules.js");

test("eight crane skins have unique artwork and increasing tiers", () => {
  assert.equal(CRANES.length, 8);
  assert.equal(new Set(CRANES.map((item) => item.id)).size, 8);
  assert.equal(new Set(CRANES.map((item) => item.spriteIndex)).size, 8);
  assert.equal(CRANES[0].price, 0);
  assert.ok(CRANES.slice(1).every((item) => item.currency === "nuts" && item.price > 0));
  assert.deepEqual(CRANES.map((item) => item.price), [0, 900, 2400, 4200, 6800, 9800, 13200, 17000]);
});

test("server payment catalog matches client coin packs exactly", () => {
  for (const pack of COIN_PACKS) {
    assert.deepEqual(SERVER_PACKS[pack.id], {
      coins: pack.coins,
      priceCents: pack.price * 100,
    });
  }
  assert.equal(Object.keys(SERVER_PACKS).length, COIN_PACKS.length);
});

test("backgrounds stay in unlock order and match their artwork", () => {
  assert.deepEqual(BACKGROUNDS.map((item) => item.id), [
    "daybreak", "sunset", "rain", "night", "sakura", "aurora", "desert", "cyber",
  ]);
  assert.deepEqual(BACKGROUNDS.map((item) => item.spriteIndex), BACKGROUNDS.map((_, index) => index));
  for (let index = 1; index < BACKGROUNDS.length; index += 1) {
    assert.ok(BACKGROUNDS[index].unlock >= BACKGROUNDS[index - 1].unlock);
    assert.ok(BACKGROUNDS[index].price > BACKGROUNDS[index - 1].price);
  }
});

test("only the first skin, crane, and background are free", () => {
  for (const catalog of [SKINS, CRANES, BACKGROUNDS]) {
    assert.equal(catalog[0].price, 0);
    assert.ok(catalog.slice(1).every((item) => item.currency === "nuts" && item.price > 0));
  }
  assert.equal(PREMIUM_ITEMS.gold, 120);
});
