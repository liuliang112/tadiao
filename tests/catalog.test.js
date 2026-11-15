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
  assert.deepEqual(
    CRANES.filter((item) => item.currency === "nuts").map((item) => item.price),
    [0, 320, 1800, 4600, 6400, 8200],
  );
  assert.deepEqual(
    CRANES.filter((item) => item.currency === "coins").map((item) => item.price),
    [180, 520],
  );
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

test("every premium cosmetic has a server-authoritative price", () => {
  const premium = [...SKINS, ...CRANES, ...BACKGROUNDS]
    .filter((item) => item.currency === "coins");
  assert.deepEqual(
    Object.fromEntries(premium.map((item) => [item.id, item.price])),
    PREMIUM_ITEMS,
  );
});
