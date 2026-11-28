import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { ACHIEVEMENTS, BACKGROUNDS, CARGO_ART, COIN_PACKS, CRANES, DAILY_SHARE_REWARD, RANK_ORDER, SKINS, TOP_TIER_CRANE_IDS, WELCOME_GIFT, sortByRank } from "../src/catalog.js";

const require = createRequire(import.meta.url);
const { COIN_PACKS: SERVER_PACKS, PREMIUM_ITEMS } = require("../cloudfunctions/commerce/rules.js");

test("eleven signature crane skins have unique artwork and increasing tiers", () => {
  assert.equal(CRANES.length, 11);
  assert.equal(new Set(CRANES.map((item) => item.id)).size, 11);
  assert.equal(new Set(CRANES.map((item) => item.spriteIndex)).size, 11);
  assert.deepEqual(CRANES.map((item) => item.spriteIndex), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  // 岩浆塔吊已下架，只剩签名塔吊；最弱的樱花免费开局。
  assert.equal(CRANES[0].id, "sakura");
  assert.equal(CRANES[0].price, 0);
  assert.ok(CRANES.slice(1).every((item) => item.currency === "nuts" && item.price > 0));
  assert.deepEqual(CRANES.map((item) => item.price), [
    0, 4500, 9000, 15000, 24000, 35000, 40000, 70000, 125000, 155000, 90000,
  ]);
  // 数组顺序是素材/spriteIndex 顺序，不是价格顺序：降为高级的鎏金圣殿排在末尾但门槛更低。
  assert.deepEqual(CRANES.map((item) => item.unlock), [
    0, 12, 26, 42, 60, 82, 100, 138, 210, 240, 180,
  ]);
  for (let index = 1; index < CRANES.length - 1; index += 1) {
    assert.ok(CRANES[index].unlock > CRANES[index - 1].unlock);
    assert.ok(CRANES[index].price > CRANES[index - 1].price);
  }
  assert.ok(CRANES.at(-1).unlock < CRANES.at(-3).unlock);
  assert.ok(CRANES.at(-1).price < CRANES.at(-3).price);
  // 按命中特效表现力从弱到强排列，气压能力并入蒸汽塔吊后不再有独立重炮。
  assert.deepEqual(CRANES.map((item) => item.id), [
    "sakura", "abyss", "jade", "glacier", "nebula",
    "steampunk", "nano", "volt", "phoenix", "blacksteel", "aureate",
  ]);
});

test("signature cranes use independent structure blueprints", () => {
  const root = path.dirname(fileURLToPath(import.meta.url));
  const source = fs.readFileSync(path.join(root, "../scripts/generate-signature-cranes.mjs"), "utf8");
  for (const crane of CRANES) {
    assert.match(source, new RegExp(`function ${crane.id}\\(t\\)`), crane.id);
  }
  // 不再共用 latticeBoom / bridge / tip 这类同骨架模板，11 套各自拥有完整剪影。
  assert.doesNotMatch(source, /latticeBoom/);
  assert.doesNotMatch(source, /function bridge\(/);
  assert.doesNotMatch(source, /function tip\(/);
  // 画面只保留可见的塔帽/吊臂/驾驶室/塔身，不再画会被左缘裁掉或挤在塔身正面的后臂配重。
  assert.doesNotMatch(source, /const rear =/);
  assert.doesNotMatch(source, /\brear\b/g);
  assert.match(source, /export async function generateSignatureCranes/);
});

test("crane artwork names resolve to real files, including id/filename mismatches", () => {
  const root = path.dirname(fileURLToPath(import.meta.url));
  const names = CRANES.map((item) => item.art || item.id);
  assert.equal(new Set(names).size, names.length);
  for (const name of names) {
    assert.ok(fs.existsSync(path.join(root, "../public/art", `crane-${name}.png`)), `缺少 crane-${name}.png`);
  }
  assert.equal(CRANES.find((item) => item.id === "steampunk").art, undefined);
});

test("rare tier sits between advanced and top and workshop sorts by rank", () => {
  assert.deepEqual(RANK_ORDER, ["低级", "中级", "高级", "稀有", "顶级"]);
  // 极地冰川、烈焰凤凰按需求从顶级降为稀有（与黑钢熔炉同档）；纳米隐者已调为高级。
  assert.deepEqual([...CRANES].sort((a, b) => RANK_ORDER.indexOf(a.rank) - RANK_ORDER.indexOf(b.rank))
    .filter((item) => item.rank === "稀有").map((item) => item.id), ["glacier", "phoenix", "blacksteel"]);
  assert.deepEqual(SKINS.filter((item) => item.rank === "稀有").map((item) => item.id), []);
  const sortedCranes = sortByRank(CRANES);
  assert.deepEqual(sortedCranes.map((item) => item.rank), [
    "低级", "低级", "中级", "高级", "高级", "稀有", "稀有", "稀有", "顶级", "顶级", "顶级",
  ]);
  assert.deepEqual(sortedCranes[0].id, "sakura");
  // 顶级按赠送优先级排：雷霆（首登赠送）→ 蒸汽 → 星云；不再按价格把星云排前面。
  assert.deepEqual(sortedCranes.filter((item) => item.rank === "顶级").map((item) => item.id), TOP_TIER_CRANE_IDS);
  assert.deepEqual(sortedCranes.slice(-3).map((item) => item.id), ["volt", "steampunk", "nebula"]);
  assert.deepEqual(sortedCranes[sortedCranes.length - 1].id, "nebula");
  const sortedSkins = sortByRank(SKINS);
  assert.equal(sortedSkins[0].id, "wood");
  assert.equal(sortedSkins[sortedSkins.length - 1].rank, "顶级");
});

test("retired rare themes are fully removed from both clients", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const url = require("node:url");
  const here = path.dirname(url.fileURLToPath(import.meta.url));
  const sources = [
    fs.readFileSync(path.join(here, "../src/game.js"), "utf8"),
    fs.readFileSync(path.join(here, "../src/catalog.js"), "utf8"),
    fs.readFileSync(path.join(here, "../web/game-entry.js"), "utf8"),
    fs.readFileSync(path.join(here, "../scripts/build-wechat.mjs"), "utf8"),
  ].join("\n");
  // 月华/星核两套已下架（一个撞冰川、一个驾驶室错位），素材与特效不得残留。
  for (const stale of ["crane-lunar", "crane-starcore", "cargo-pearl", "cargo-pixel",
    "moonDrift", "starCircuit", "pearlFrame", "pixelFrame", "moonBurst", "pixelBurst",
    "drawPearlAim", "drawPixelAim"]) {
    assert.doesNotMatch(sources, new RegExp(stale), stale);
  }
  assert.match(sources, /blacksteel/);
  assert.match(sources, /aureate/);
  // 熔火锻箱/鎏金圣殿箱两款程序化箱皮已下架：目录、箱皮绘制、存档清理都不得残留箱皮 id。
  assert.doesNotMatch(sources, /id: "forge"/);
  assert.doesNotMatch(sources, /id: "sanctum"/);
});

test("signature crane effects stay in the render layer only", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const url = require("node:url");
  const here = path.dirname(url.fileURLToPath(import.meta.url));
  const source = fs.readFileSync(path.join(here, "../src/game.js"), "utf8");
  assert.match(source, /CRANE_SIGNATURE_FX = new Set\(\[/);
  assert.match(source, /drawSignatureFx\(ctx, id, accent, progress, life\)/);
  // 特效方法只接收绘图上下文与进度/颜色，不接收任何游戏状态对象。
  assert.doesNotMatch(source, /drawSignatureFx\([^)]*this\.(blocks|angle|state)/);
});

test("three-layer crane fx keeps ambient away from the stack and voltk static", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const url = require("node:url");
  const here = path.dirname(url.fileURLToPath(import.meta.url));
  const source = fs.readFileSync(path.join(here, "../src/game.js"), "utf8");
  // 三层框架齐全：常驻 / 瞄准 / 命中，且挂在渲染流程。
  assert.match(source, /const CRANE_FX = \{/);
  assert.match(source, /ambient: "[^"]+", aim: "[^"]+", impact: "[^"]+"/);
  assert.match(source, /drawCraneAmbient\(ctx\);/);
  assert.match(source, /drawSignatureAim\(ctx, id, x, y\)/);
  assert.match(source, /drawVoltBolt\(ctx, landX, landY, life, tier = 0\)/);
  // 常驻层限制在左侧塔身带，不进入中部箱子堆叠区。
  assert.match(source, /只环绕左侧塔身（x<70）/);
  assert.match(source, /mastX = MAST_LEFT \+ 10/);
  // 雷霆常驻电流与瞄准态都不读 worldTime（静态、不跳动放电）。
  const ambientBlock = source.slice(
    source.indexOf("drawCraneAmbient(ctx) {"),
    source.indexOf("drawCraneFx(ctx) {"),
  );
  const staticArcBlock = ambientBlock.slice(
    ambientBlock.indexOf('cfg.ambient === "staticArc"'),
    ambientBlock.indexOf('cfg.ambient === "leafDrift"'),
  );
  assert.doesNotMatch(staticArcBlock, /worldTime|Math\.sin/);
  // 命中电弧短促：前 0.42 秒后直接返回。
  const boltBlock = source.slice(
    source.indexOf("drawVoltBolt(ctx, landX, landY, life, tier = 0) {"),
    source.indexOf("drawCraneAmbient(ctx) {"),
  );
  assert.match(boltBlock, /t > 0\.42\) return/);
  // 十套签名塔吊都配置了三层。
  for (const id of [
    "glacier", "sakura", "abyss", "volt", "jade", "nebula",
    "steampunk", "phoenix", "nano",
  ]) {
    assert.match(source, new RegExp(`${id}:\\s+\\{ ambient:`));
  }
});

test("three signature cranes are flagged top-tier", () => {
  // 首登赠送的雷霆排第一，星云压轴；顺序同时用于工坊展示。
  assert.deepEqual(TOP_TIER_CRANE_IDS, ["volt", "steampunk", "nebula"]);
  for (const id of TOP_TIER_CRANE_IDS) {
    const crane = CRANES.find((item) => item.id === id);
    assert.equal(crane.rank, "顶级", id);
    assert.equal(crane.topTier, true, id);
  }
  // 冰川、凤凰降为稀有后不再带 topTier 金色描边。
  for (const id of ["glacier", "phoenix"]) {
    const crane = CRANES.find((item) => item.id === id);
    assert.equal(crane.rank, "稀有", id);
    assert.equal(crane.topTier, undefined, id);
  }
  assert.ok(!CRANES.some((item) => item.id === "magma"), "hell magma crane removed");
});

test("first-login gift unlocks one top-tier crane and one premium skin and equips volt", () => {
  assert.equal(WELCOME_GIFT.flag, "welcomeGiftClaimed");
  for (const id of WELCOME_GIFT.cranes) assert.ok(CRANES.some((item) => item.id === id), id);
  for (const id of WELCOME_GIFT.skins) assert.ok(SKINS.some((item) => item.id === id), id);
  assert.deepEqual(WELCOME_GIFT.cranes, ["volt"]);
  assert.deepEqual(WELCOME_GIFT.skins, ["dragon"]);
  assert.equal(WELCOME_GIFT.equipCrane, "volt");
  assert.equal(WELCOME_GIFT.equipSkin, "dragon");
});

test("height achievements mix nuts with crane and skin rewards", () => {
  assert.equal(ACHIEVEMENTS.length, 18);
  assert.deepEqual(ACHIEVEMENTS.map((item) => item.height), [12, 24, 30, 36, 50, 60, 70, 90, 110, 150, 210, 250, 300, 400, 500, 650, 800, 1000]);
  assert.equal(new Set(ACHIEVEMENTS.map((item) => item.id)).size, ACHIEVEMENTS.length);
  for (const entry of ACHIEVEMENTS) {
    assert.ok(entry.nuts > 0 || entry.item, entry.id);
    if (!entry.item) continue;
    const catalog = entry.item.type === "crane" ? CRANES : SKINS;
    assert.ok(catalog.some((item) => item.id === entry.item.id), entry.id);
  }
  assert.ok(ACHIEVEMENTS.some((entry) => entry.nuts > 0));
  assert.equal(ACHIEVEMENTS.filter((entry) => entry.item?.type === "crane").length, 7);
  assert.equal(ACHIEVEMENTS.filter((entry) => entry.item?.type === "skin").length, 5);
  assert.equal(DAILY_SHARE_REWARD.nuts, 100);
  assert.equal(DAILY_SHARE_REWARD.flag, "dailyShareReward");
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

test("cargo skins have unique ids, matched artwork, and increasing tiers", () => {
  // 所有箱皮均使用独立 PNG 素材，不占素材索引的特例已随 forge/sanctum 下架。
  assert.equal(SKINS.length, CARGO_ART.length);
  assert.equal(new Set(SKINS.map((item) => item.id)).size, SKINS.length);
  const indexes = SKINS.filter((item) => Number.isInteger(item.spriteIndex)).map((item) => item.spriteIndex);
  assert.equal(new Set(indexes).size, indexes.length);
  assert.deepEqual([...indexes].sort((a, b) => a - b), CARGO_ART.map((_, index) => index));
  for (let index = 1; index < SKINS.length; index += 1) {
    assert.ok(SKINS[index].unlock > SKINS[index - 1].unlock, SKINS[index].name);
    assert.ok(SKINS[index].price > SKINS[index - 1].price, SKINS[index].name);
  }
});

test("only the first skin, crane, and background are free", () => {
  for (const catalog of [SKINS, CRANES, BACKGROUNDS]) {
    assert.equal(catalog[0].price, 0);
    assert.ok(catalog.slice(1).every((item) => item.currency === "nuts" && item.price > 0));
  }
  assert.equal(PREMIUM_ITEMS.gold, 120);
});
