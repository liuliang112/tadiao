import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WechatUI } from "../src/wechat-ui.js";
import { WELCOME_GIFT } from "../src/catalog.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(here, "../src/wechat-ui.js"), "utf8");

test("WeChat achievements paginate so every milestone stays reachable", () => {
  assert.match(src, /this\.achievementPage = 0;/);
  assert.match(src, /const pageSize = 8;/);
  assert.match(src, /this\.achievementPage \* 8 \+ row/);
  assert.match(src, /if \(pages > 1\) \{[\s\S]*?上一页[\s\S]*?下一页/);
});

test("WeChat welcome dialog draws and claims the same first-login gift", () => {
  assert.match(src, /this\.welcomeOpen = !platform\.load\(WELCOME_GIFT\.flag, false\)/);
  assert.match(src, /if \(this\.welcomeOpen\) this\.drawWelcome\(ctx\)/);
  const ui = Object.create(WechatUI.prototype);
  const saved = {};
  Object.assign(ui, {
    platform: { save: (key, value) => { saved[key] = value; }, load: () => false },
    game: {
      chromeShift: () => 0,
      assets: {},
      setCrane: () => {},
      setSkin: () => {},
      render: () => {},
    },
    ownedCranes: ["sakura"],
    ownedSkins: ["wood"],
    equippedCrane: "sakura",
    equippedSkin: "wood",
    welcomeOpen: true,
    toast: "",
  });
  const noop = () => {};
  const ctx = {};
  for (const k of ["fill", "stroke", "beginPath", "moveTo", "lineTo", "arc", "arcTo",
    "ellipse", "closePath", "fillRect", "fillText", "drawImage", "save", "restore", "clip"]) ctx[k] = noop;
  ctx.createLinearGradient = () => ({ addColorStop: noop });
  assert.doesNotThrow(() => ui.drawWelcome(ctx));
  ui.claimWelcomeGift();
  assert.equal(saved[WELCOME_GIFT.flag], true);
  for (const id of WELCOME_GIFT.cranes) assert.ok(ui.ownedCranes.includes(id), id);
  for (const id of WELCOME_GIFT.skins) assert.ok(ui.ownedSkins.includes(id), id);
  assert.equal(ui.equippedCrane, "volt");
  assert.equal(ui.equippedSkin, "dragon");
  assert.equal(ui.welcomeOpen, false);
});

test("WeChat achievement and daily share rewards pay once through shared helpers", () => {
  const ui = Object.create(WechatUI.prototype);
  const store = new Map();
  Object.assign(ui, {
    platform: {
      load: (key, fallback) => (store.has(key) ? store.get(key) : fallback),
      save: (key, value) => { store.set(key, value); },
    },
    game: { render: () => {} },
    bestClean: 24,
    bolts: 0,
    ownedSkins: ["wood"],
    ownedCranes: ["sakura"],
    ownedBackgrounds: ["daybreak"],
    equippedSkin: "wood",
    equippedCrane: "sakura",
    equippedBackground: "daybreak",
    coins: 0,
    toast: "",
    showToast: () => {},
  });
  ui.claimHeightAchievement("alt-24");
  assert.ok(ui.ownedCranes.includes("abyss"));
  assert.equal(ui.bolts, 0);
  ui.claimHeightAchievement("alt-24");
  assert.equal(ui.ownedCranes.filter((id) => id === "abyss").length, 1);
  ui.bestClean = 12;
  ui.claimHeightAchievement("alt-12");
  assert.equal(ui.bolts, 150);
  ui.claimHeightAchievement("alt-12");
  assert.equal(ui.bolts, 150);
  ui.grantDailyShareReward();
  assert.equal(ui.bolts, 250);
  ui.grantDailyShareReward();
  assert.equal(ui.bolts, 250);
});
