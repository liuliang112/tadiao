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

test("WeChat play screen has a top-right pause that freezes the loop and offers resume/exit", () => {
  // 真机右上角暂停入口 + 面板：继续游戏 / 退出本局，吞掉落箱与其它触摸。
  assert.match(src, /this\.pauseOpen = false;/);
  assert.match(src, /this\.drawPauseButton\(ctx, top\);/);
  assert.match(src, /if \(this\.pauseOpen\) \{[\s\S]*?this\.drawPausePanel\(ctx, top\)[\s\S]*?return;/);
  assert.match(src, /y >= 14 \+ top && y < 48 \+ top && x >= 342 && x <= 376/);
  assert.match(src, /if \(this\.pauseOpen\) \{[\s\S]*?this\.resumeGame\(\)[\s\S]*?this\.openHome\(\)[\s\S]*?return;/);
  assert.match(src, /继续游戏/);
  assert.match(src, /退出本局/);
  // 游戏循环在 paused 时冻结 update 但继续 render。
  const gameSource = fs.readFileSync(path.join(here, "../src/game.js"), "utf8");
  assert.match(gameSource, /if \(!this\.paused\) this\.update\(dt\);/);
  assert.match(gameSource, /this\.paused = false;/);

  // 行为：暂停冻结 update，继续恢复；退出回首页清掉暂停态。
  const rendered = [];
  const updates = [];
  const game = {
    chromeShift: () => 0,
    state: "swing",
    height: 7,
    zoneName: "云海",
    paused: false,
    blocks: [],
    reset() { this.paused = false; this.state = "idle"; },
    render() { rendered.push(this.paused); },
    drop() { updates.push("drop"); },
  };
  const ui = Object.create(WechatUI.prototype);
  Object.assign(ui, {
    game,
    platform: { hideSharedCanvas: () => {} },
    screen: "play",
    sceneOpen: false,
    pauseOpen: false,
    stopRankRefresh: () => {},
  });
  // 点右上角暂停按钮 → 冻结；暂停面板内点「继续」→ 恢复。
  ui.touch(360, 30);
  assert.equal(ui.pauseOpen, true);
  assert.equal(game.paused, true);
  ui.touch(195, 350); // 继续游戏
  assert.equal(ui.pauseOpen, false);
  assert.equal(game.paused, false);
  // 暂停时点画面不会误落箱。
  ui.touch(360, 30);
  ui.touch(195, 500);
  assert.equal(updates.length, 0, "taps while paused must not drop the box");
  // 暂停面板内点「退出本局」→ 回首页且清掉暂停态。
  ui.touch(195, 415);
  assert.equal(ui.screen, "home");
  assert.equal(ui.pauseOpen, false);
  assert.equal(game.paused, false);
  assert.equal(game.state, "idle");
});
