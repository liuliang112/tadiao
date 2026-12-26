import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WechatUI } from "../src/wechat-ui.js";
import { RESULT_AD_COINS_ENTRY, WELCOME_GIFT } from "../src/catalog.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(here, "../src/wechat-ui.js"), "utf8");

test("WeChat opaque sub-pages fill the whole screen including the top safe area", () => {
  for (const title of ["好友榜", "设置", "高度里程", "吊装工坊"]) {
    const marker = `this.drawBackHeader(ctx, top, "${title}"`;
    const at = src.indexOf(marker);
    assert.ok(at >= 0, `missing back header for ${title}`);
    const before = src.slice(Math.max(0, at - 160), at);
    assert.match(before, /ctx\.fillRect\(0, 0, W, H\);/, `${title} must fill full screen, not H - top`);
  }
});

test("WeChat milestone route uses badge cards and vertical swipes, not a task list", () => {
  assert.match(src, /this\.achievementPage = 0;/);
  assert.match(src, /const pageSize = 4;/);
  assert.match(src, /milestoneCardRect\(index, top\)/);
  assert.match(src, /drawMilestoneRewardArt\(ctx, entry, rect\)/);
  assert.match(src, /ctx\.drawImage\(art,/);
  assert.match(src, /swipeMilestoneSegments\(direction\)/);
  assert.match(src, /上下滑动切换 · 点卡片领取/);
  const at = src.indexOf("drawAchievements(ctx) {");
  const body = src.slice(at, src.indexOf("drawShop(ctx) {", at));
  assert.doesNotMatch(body, /上一页|下一页/);
  assert.doesNotMatch(body, /this\.button\(ctx, 278/);

  const ui = Object.create(WechatUI.prototype);
  Object.assign(ui, {
    screen: "achievements",
    welcomeOpen: false,
    achievementPage: 0,
    platform: { load: () => [], save: () => {} },
    bestClean: 0,
    game: { render: () => {} },
  });
  ui.swipeMilestoneSegments("up");
  assert.equal(ui.achievementPage, 1);
  ui.swipeMilestoneSegments("down");
  assert.equal(ui.achievementPage, 0);
  ui.screen = "home";
  ui.swipeMilestoneSegments("up");
  assert.equal(ui.achievementPage, 0, "segment swipe must not affect other screens");
});

test("WeChat achievement cards draw the new description without empty or undefined text", () => {
  const texts = [];
  const noop = () => {};
  const ctx = {};
  for (const k of ["fill", "stroke", "beginPath", "moveTo", "lineTo", "arc", "arcTo",
    "ellipse", "closePath", "fillRect", "drawImage", "save", "restore", "clip"]) ctx[k] = noop;
  ctx.fillText = (text) => texts.push(String(text));
  ctx.measureText = (text) => ({ width: String(text).length * 10 });
  ctx.createLinearGradient = () => ({ addColorStop: noop });
  const ui = Object.create(WechatUI.prototype);
  Object.assign(ui, {
    screen: "achievements",
    welcomeOpen: false,
    achievementPage: 0,
    platform: { load: () => [], save: () => {} },
    bestClean: 24,
    bolts: 100,
    game: { chromeShift: () => 0, assets: {}, render: () => {} },
  });
  assert.doesNotThrow(() => ui.drawAchievements(ctx));
  assert.ok(texts.some((text) => text.includes("叠到 24 层")), "description must be drawn");
  assert.ok(texts.some((text) => text.includes("配重块")), "currency name must be drawn");
  assert.ok(texts.every((text) => !/undefined|null|NaN/.test(text)), "no undefined copy");
});

test("WeChat achievement badge sits in the title row and never overlaps card text", () => {
  // 徽章并入标题行左侧后，18 档卡片在 2×2 版式下的标题、两行描述都不能与徽章圆相交。
  const noop = () => {};
  const ui = Object.create(WechatUI.prototype);
  const ctx = {
    measureText: (text) => {
      const size = Number((/(\d+(?:\.\d+)?)px/.exec(ctx.font) || [0, 10])[1]);
      return { width: String(text).length * size * 0.72, actualBoundingBoxAscent: size * 0.8, actualBoundingBoxDescent: size * 0.2 };
    },
    createLinearGradient: () => ({ addColorStop: noop }),
  };
  for (const k of ["fill", "stroke", "beginPath", "moveTo", "lineTo", "arcTo", "ellipse",
    "closePath", "fillRect", "drawImage", "save", "restore", "clip"]) ctx[k] = noop;
  const texts = [];
  const arcs = [];
  ctx.fillText = (text, x, y, maxWidth) => {
    const metrics = ctx.measureText(text);
    const width = Math.min(metrics.width, maxWidth ?? Infinity);
    const left = ctx.textAlign === "center" ? x - width / 2 : ctx.textAlign === "right" ? x - width : x;
    const top = ctx.textBaseline === "middle" ? y - (metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent) / 2
      : y - metrics.actualBoundingBoxAscent;
    texts.push({ text: String(text), font: ctx.font, left, top, width,
      height: metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent });
  };
  ctx.arc = (x, y, r) => {
    if (r >= 12 && r <= 18) arcs.push({ x, y, r });
  };
  Object.assign(ui, {
    screen: "achievements",
    welcomeOpen: false,
    achievementPage: 0,
    platform: { load: () => [], save: () => {} },
    bestClean: 1000,
    bolts: 100,
    game: { chromeShift: () => 0, assets: {}, render: () => {} },
  });

  const circleGap = (circle, rect) => {
    const cx = Math.max(rect.left, Math.min(circle.x, rect.left + rect.width));
    const cy = Math.max(rect.top, Math.min(circle.y, rect.top + rect.height));
    return Math.hypot(circle.x - cx, circle.y - cy) - circle.r;
  };

  let cards = 0;
  for (let page = 0; page < 5; page += 1) {
    texts.length = 0;
    arcs.length = 0;
    ui.achievementPage = page;
    ui.drawAchievements(ctx);
    for (let index = 0; index < 4; index += 1) {
      const rect = ui.milestoneCardRect(index, 0);
      const badge = arcs.find((arc) => arc.x > rect.x + 8 && arc.x < rect.x + rect.width - 8
        && arc.y > rect.y + 6 && arc.y < rect.y + rect.height - 6);
      const inside = texts.filter((entry) => entry.left >= rect.x - 1 && entry.left < rect.x + rect.width
        && entry.top >= rect.y - 1 && entry.top < rect.y + rect.height);
      if (!badge || !inside.length) continue;
      cards += 1;
      const isBadgeNumber = (entry) => Math.hypot(entry.left + entry.width / 2 - badge.x,
        entry.top + entry.height / 2 - badge.y) < badge.r;
      const body = inside.filter((entry) => !isBadgeNumber(entry));
      for (const entry of body) {
        assert.ok(circleGap(badge, entry) > 0,
          `第 ${page + 1} 段卡 ${index + 1} 的「${entry.text}」压到了层数徽章`);
      }
      const title = body.find((entry) => entry.font.includes("bold 14px"));
      assert.ok(title && title.left - (badge.x + badge.r) >= 8, "标题与徽章至少留 8px 间距");
      const desc = body.find((entry) => entry.font === "10px sans-serif" && entry.text.includes("叠到"));
      assert.ok(desc && desc.top - (badge.y + badge.r) >= 4, "描述首行要在徽章底边下方 ≥4px");
    }
  }
  assert.equal(cards, 18, "must verify all 18 milestone cards");
});

test("WeChat shop background cards are labeled as scenes, not paid currency", () => {
  // 背景目录没有 rank/label 字段，旧写法会回落到「吊钩币」，这里必须显式显示「场景」。
  assert.match(src, /this\.tab === "backgrounds"\s*\? "场景"/);
});

test("WeChat shop switches pages by vertical swipe instead of next/prev buttons", () => {
  const shopAt = src.indexOf("drawShop(ctx) {");
  assert.ok(shopAt >= 0, "drawShop not found");
  const shopBody = src.slice(shopAt, src.indexOf("drawProduct(ctx, item, index) {", shopAt));
  assert.doesNotMatch(shopBody, /上一页|下一页/);
  assert.match(shopBody, /上下滑动翻页/);

  const ui = Object.create(WechatUI.prototype);
  Object.assign(ui, {
    screen: "shop",
    pendingExchange: null,
    welcomeOpen: false,
    page: 0,
    items: () => Array.from({ length: 14 }, (_, i) => ({ id: i })),
    game: { render: () => {} },
  });
  ui.swipeShop("up");
  assert.equal(ui.page, 1);
  ui.swipeShop("up");
  assert.equal(ui.page, 2);
  ui.swipeShop("up");
  assert.equal(ui.page, 2, "must clamp at the last page");
  ui.swipeShop("down");
  assert.equal(ui.page, 1);
  ui.screen = "home";
  ui.swipeShop("up");
  assert.equal(ui.page, 1, "swipe must not affect other screens");
  ui.screen = "shop";
  ui.pendingExchange = {};
  ui.swipeShop("up");
  assert.equal(ui.page, 1, "swipe must be ignored while exchange is pending");
});

test("WeChat registers a single solid backdrop for all opaque sub-pages", () => {
  assert.match(src, /this\.game\.hooks\.backdropColor = \(\) => screenBg\(this\.screen\)/);
  // 二级页统一深青，只靠标题和强调色区分，避免一个游戏里出现多种颜色。
  assert.match(src, /const SECONDARY_BG = "#10262f";/);
  const theme = src.match(/const SCREEN_THEME = \{([\s\S]*?)\};/);
  assert.ok(theme, "SCREEN_THEME map not found");
  for (const screen of ["shop", "achievements", "rank", "settings"]) {
    assert.match(theme[1], new RegExp(`${screen}:\\s*SECONDARY_BG`), `${screen} uses shared dark teal`);
  }
  // 不再为各页保留不同色相，也不给首页等非二级页映射。
  assert.doesNotMatch(theme[1], /#201a33|#14243c|#1c2833/);
  assert.doesNotMatch(theme[1], /home:|play:|result:/);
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
    backdropId: "daybreak",
    coins: 0,
    toast: "",
    showToast: () => {},
  });
  ui.redeemMilestoneCard("alt-24");
  assert.ok(ui.ownedCranes.includes("abyss"));
  assert.equal(ui.bolts, 0);
  ui.redeemMilestoneCard("alt-24");
  assert.equal(ui.ownedCranes.filter((id) => id === "abyss").length, 1);
  ui.bestClean = 12;
  ui.redeemMilestoneCard("alt-12");
  assert.equal(ui.bolts, 150);
  ui.redeemMilestoneCard("alt-12");
  assert.equal(ui.bolts, 150);
  ui.settleShareTicket();
  assert.equal(ui.bolts, 250);
  ui.settleShareTicket();
  assert.equal(ui.bolts, 250);
});

test("WeChat result share button only describes sharing and pays the bonus silently", () => {
  const text = [];
  const toasts = [];
  const store = new Map();
  const noop = () => {};
  const ctx = {
    measureText: (value) => ({ width: String(value).length * 10 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    fillText: (value) => text.push(String(value)),
  };
  for (const key of ["fill", "stroke", "beginPath", "moveTo", "lineTo", "arc", "arcTo",
    "ellipse", "closePath", "fillRect", "drawImage", "save", "restore", "clip"]) ctx[key] = noop;
  const ui = Object.create(WechatUI.prototype);
  Object.assign(ui, {
    result: { height: 17, zone: "云海", earnedBolts: 40 },
    resultButtons: [],
    adBusy: "",
    bolts: 0,
    platform: {
      load: (key, fallback) => (store.has(key) ? store.get(key) : fallback),
      save: (key, value) => { store.set(key, value); },
      // 假设广告位已接入且处于预览态：领配重块入口仍应被开关挡住不渲染。
      rewardAdAvailable: () => true,
      isRewardAdPreview: () => true,
    },
    game: { chromeShift: () => 0, render: () => {} },
    save: () => {},
    showToast: (message) => toasts.push(message),
  });
  ui.drawResult(ctx);
  assert.ok(text.includes("把这 17 层战绩晒给好友"), "share button must use this run's height");
  assert.ok(text.every((value) => !/领\s*\d|奖励/.test(value)), "result dialog must not promise rewards");
  // 「看广告领 30 配重块」入口默认关闭：广告位可用时也不出按钮、不出文案。
  assert.equal(RESULT_AD_COINS_ENTRY, false);
  assert.ok(!ui.resultButtons.some((button) => button.id === "ad-coins"), "ad-coins entry must stay hidden");
  assert.ok(text.every((value) => !value.includes("看广告领")), "ad-coins copy must not be drawn");
  // 分享成功后的每日分享奖励仍然发放，但只静默入账，不弹任何提示。
  ui.settleShareTicket();
  assert.equal(ui.bolts, 100);
  ui.settleShareTicket();
  assert.equal(ui.bolts, 100);
  assert.equal(toasts.length, 0);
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
    releaseCargo() { updates.push("releaseCargo"); },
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
  assert.equal(updates.length, 0, "taps while paused must not releaseCargo the box");
  // 暂停面板内点「退出本局」→ 回首页且清掉暂停态。
  ui.touch(195, 415);
  assert.equal(ui.screen, "home");
  assert.equal(ui.pauseOpen, false);
  assert.equal(game.paused, false);
  assert.equal(game.state, "idle");
});
