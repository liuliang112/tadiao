import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { HEIGHT_MILESTONES, BACKGROUNDS, CARGO_SPRITE_NAMES, COIN_PACKS, CRANE_CATALOG, CURRENCY_NAME, DAILY_SHARE_BONUS, RANK_ORDER, SKINS, TOP_TIER_CRANE_IDS, WELCOME_GIFT, sortByRank, formatBolts } from "../src/catalog.js";

test("formatBolts abbreviates large balances without touching stored values", () => {
  assert.equal(formatBolts(100), "100");
  assert.equal(formatBolts(9999), "9999");
  assert.equal(formatBolts(10000), "1万");
  assert.equal(formatBolts(156126), "15.6万");
  assert.equal(formatBolts(200000), "20万");
  assert.equal(formatBolts(0), "0");
});

const require = createRequire(import.meta.url);
const { COIN_PACKS: SERVER_PACKS, PREMIUM_ITEMS } = require("../cloudfunctions/commerce/rules.js");

test("eleven signature crane skins have unique artwork and increasing tiers", () => {
  assert.equal(CRANE_CATALOG.length, 11);
  assert.equal(new Set(CRANE_CATALOG.map((item) => item.id)).size, 11);
  assert.equal(new Set(CRANE_CATALOG.map((item) => item.spriteIndex)).size, 11);
  assert.deepEqual(CRANE_CATALOG.map((item) => item.spriteIndex), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  // 岩浆塔吊已下架，只剩签名塔吊；最弱的樱花免费开局。
  assert.equal(CRANE_CATALOG[0].id, "sakura");
  assert.equal(CRANE_CATALOG[0].price, 0);
  assert.ok(CRANE_CATALOG.slice(1).every((item) => item.currency === "nuts" && item.price > 0));
  assert.deepEqual(CRANE_CATALOG.map((item) => item.price), [
    0, 4500, 9000, 15000, 24000, 35000, 40000, 70000, 125000, 155000, 90000,
  ]);
  // 数组顺序是素材/spriteIndex 顺序，不是价格顺序：降为高级的鎏金圣殿排在末尾但门槛更低。
  assert.deepEqual(CRANE_CATALOG.map((item) => item.unlock), [
    0, 12, 26, 42, 60, 82, 100, 138, 210, 240, 180,
  ]);
  for (let index = 1; index < CRANE_CATALOG.length - 1; index += 1) {
    assert.ok(CRANE_CATALOG[index].unlock > CRANE_CATALOG[index - 1].unlock);
    assert.ok(CRANE_CATALOG[index].price > CRANE_CATALOG[index - 1].price);
  }
  assert.ok(CRANE_CATALOG.at(-1).unlock < CRANE_CATALOG.at(-3).unlock);
  assert.ok(CRANE_CATALOG.at(-1).price < CRANE_CATALOG.at(-3).price);
  // 按命中特效表现力从弱到强排列，气压能力并入蒸汽塔吊后不再有独立重炮。
  assert.deepEqual(CRANE_CATALOG.map((item) => item.id), [
    "sakura", "abyss", "jade", "glacier", "nebula",
    "steampunk", "nano", "volt", "phoenix", "blacksteel", "aureate",
  ]);
});

test("signature cranes use independent structure blueprints", () => {
  const root = path.dirname(fileURLToPath(import.meta.url));
  const source = fs.readFileSync(path.join(root, "../scripts/generate-signature-cranes.mjs"), "utf8");
  for (const crane of CRANE_CATALOG) {
    assert.match(source, new RegExp(`function ${crane.id}\\(t\\)`), crane.id);
  }
  // 不再共用 latticeBoom / bridge / tip 这类同骨架写法，11 套各自拥有完整剪影。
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
  const names = CRANE_CATALOG.map((item) => item.art || item.id);
  assert.equal(new Set(names).size, names.length);
  for (const name of names) {
    assert.ok(fs.existsSync(path.join(root, "../public/art", `crane-${name}.png`)), `缺少 crane-${name}.png`);
  }
  assert.equal(CRANE_CATALOG.find((item) => item.id === "steampunk").art, undefined);
});

test("rare tier sits between advanced and top and workshop sorts by rank", () => {
  assert.deepEqual(RANK_ORDER, ["低级", "中级", "高级", "稀有", "顶级"]);
  // 极地冰川、烈焰凤凰按需求从顶级降为稀有（与黑钢熔炉同档）；纳米隐者已调为高级。
  assert.deepEqual([...CRANE_CATALOG].sort((a, b) => RANK_ORDER.indexOf(a.rank) - RANK_ORDER.indexOf(b.rank))
    .filter((item) => item.rank === "稀有").map((item) => item.id), ["glacier", "phoenix", "blacksteel"]);
  assert.deepEqual(SKINS.filter((item) => item.rank === "稀有").map((item) => item.id), []);
  const sortedCranes = sortByRank(CRANE_CATALOG);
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
    const crane = CRANE_CATALOG.find((item) => item.id === id);
    assert.equal(crane.rank, "顶级", id);
    assert.equal(crane.topTier, true, id);
  }
  // 冰川、凤凰降为稀有后不再带 topTier 金色描边。
  for (const id of ["glacier", "phoenix"]) {
    const crane = CRANE_CATALOG.find((item) => item.id === id);
    assert.equal(crane.rank, "稀有", id);
    assert.equal(crane.topTier, undefined, id);
  }
  assert.ok(!CRANE_CATALOG.some((item) => item.id === "magma"), "hell magma crane removed");
});

test("first-login gift unlocks one top-tier crane and one premium skin and equips volt", () => {
  assert.equal(WELCOME_GIFT.flag, "welcomeGiftClaimed");
  for (const id of WELCOME_GIFT.cranes) assert.ok(CRANE_CATALOG.some((item) => item.id === id), id);
  for (const id of WELCOME_GIFT.skins) assert.ok(SKINS.some((item) => item.id === id), id);
  assert.deepEqual(WELCOME_GIFT.cranes, ["volt"]);
  assert.deepEqual(WELCOME_GIFT.skins, ["dragon"]);
  assert.equal(WELCOME_GIFT.equipCrane, "volt");
  assert.equal(WELCOME_GIFT.equipSkin, "dragon");
});

test("height achievements mix nuts with crane and skin rewards", () => {
  assert.equal(HEIGHT_MILESTONES.length, 18);
  assert.deepEqual(HEIGHT_MILESTONES.map((item) => item.height), [12, 24, 30, 36, 50, 60, 70, 90, 110, 150, 210, 250, 300, 400, 500, 650, 800, 1000]);
  assert.equal(new Set(HEIGHT_MILESTONES.map((item) => item.id)).size, HEIGHT_MILESTONES.length);
  for (const entry of HEIGHT_MILESTONES) {
    assert.ok(entry.nuts > 0 || entry.item, entry.id);
    if (!entry.item) continue;
    const catalog = entry.item.type === "crane" ? CRANE_CATALOG : SKINS;
    assert.ok(catalog.some((item) => item.id === entry.item.id), entry.id);
  }
  assert.ok(HEIGHT_MILESTONES.some((entry) => entry.nuts > 0));
  assert.equal(HEIGHT_MILESTONES.filter((entry) => entry.item?.type === "crane").length, 7);
  assert.equal(HEIGHT_MILESTONES.filter((entry) => entry.item?.type === "skin").length, 5);
  assert.equal(DAILY_SHARE_BONUS.nuts, 100);
  assert.equal(DAILY_SHARE_BONUS.flag, "dailyShareReward");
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
  assert.equal(SKINS.length, CARGO_SPRITE_NAMES.length);
  assert.equal(new Set(SKINS.map((item) => item.id)).size, SKINS.length);
  const indexes = SKINS.filter((item) => Number.isInteger(item.spriteIndex)).map((item) => item.spriteIndex);
  assert.equal(new Set(indexes).size, indexes.length);
  assert.deepEqual([...indexes].sort((a, b) => a - b), CARGO_SPRITE_NAMES.map((_, index) => index));
  for (let index = 1; index < SKINS.length; index += 1) {
    assert.ok(SKINS[index].unlock > SKINS[index - 1].unlock, SKINS[index].name);
    assert.ok(SKINS[index].price > SKINS[index - 1].price, SKINS[index].name);
  }
});

test("only the first skin, crane, and background are free", () => {
  for (const catalog of [SKINS, CRANE_CATALOG, BACKGROUNDS]) {
    assert.equal(catalog[0].price, 0);
    assert.ok(catalog.slice(1).every((item) => item.currency === "nuts" && item.price > 0));
  }
  assert.equal(PREMIUM_ITEMS.gold, 120);
});

test("every milestone cargo reward maps to its real in-game sprite (no display override)", () => {
  // 成就卡必须与工坊/游戏内展示同一张图，不允许再单独覆盖 spriteIndex。
  for (const milestone of HEIGHT_MILESTONES) {
    if (milestone.item?.type !== "skin") continue;
    const skin = SKINS.find((s) => s.id === milestone.item.id);
    assert.ok(skin, `skin ${milestone.item.id} exists`);
    const name = CARGO_SPRITE_NAMES[skin.spriteIndex];
    assert.ok(name, `sprite name exists for ${milestone.item.id}`);
    assert.ok(
      fs.existsSync(path.join(path.dirname(fileURLToPath(import.meta.url)), `../public/art/cargo-${name}.png`)),
      `real artwork cargo-${name}.png exists for ${milestone.item.id}`,
    );
  }
  const orbital = SKINS.find((s) => s.id === "orbitalPod");
  assert.equal(CARGO_SPRITE_NAMES[orbital.spriteIndex], "carbon", "orbitalPod shows the real carbon artwork");
  assert.ok(
    fs.existsSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../public/art/cargo-carbon-effect.png")),
    "carbon preview artwork with baked core glow exists",
  );
});

test("milestone copy is original, non-empty, and states each height condition", () => {
  // 标题不再直接复用奖品名，描述必须真的写出「叠到多少层」，且不能出现空值/undefined。
  assert.equal(CURRENCY_NAME, "配重块");
  assert.equal(new Set(HEIGHT_MILESTONES.map((entry) => entry.title)).size, HEIGHT_MILESTONES.length);
  for (const milestone of HEIGHT_MILESTONES) {
    assert.equal(typeof milestone.title, "string", milestone.id);
    assert.ok(milestone.title.trim().length >= 2, `${milestone.id} 标题过短`);
    assert.equal(typeof milestone.desc, "string", `${milestone.id} 缺少描述`);
    assert.match(milestone.desc, new RegExp(`${milestone.height}\\s*层`), `${milestone.id} 描述未写层数条件`);
    assert.doesNotMatch(milestone.desc, /undefined|null|NaN/, milestone.id);
    if (milestone.nuts) {
      assert.notEqual(milestone.title, CURRENCY_NAME, `${milestone.id} 标题不应只是货币名`);
      continue;
    }
    const rewardName = milestone.item.type === "crane"
      ? CRANE_CATALOG.find((c) => c.id === milestone.item.id)?.name
      : SKINS.find((s) => s.id === milestone.item.id)?.name;
    assert.ok(rewardName, `${milestone.id} 奖品存在`);
    assert.notEqual(milestone.title, rewardName, `${milestone.id} 标题不应直接复用奖品名`);
  }
});

test("currency display rename keeps the legacy bolts/nuts save contract", () => {
  const root = path.dirname(fileURLToPath(import.meta.url));
  const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
  const runtime = {
    catalog: read("../src/catalog.js"),
    rewards: read("../src/rewards.js"),
    wechatUi: read("../src/wechat-ui.js"),
    webEntry: read("../web/game-entry.js"),
    html: read("../index.html"),
    css: read("../web/style.css"),
  };
  // 界面文案统一改为配重块，旧叫法不得再露出。
  for (const [name, source] of Object.entries(runtime)) {
    assert.doesNotMatch(source, /螺母/, `${name} 仍残留旧货币名`);
  }
  // 存档字段与奖励字段保持原样，旧存档无需迁移。
  assert.match(runtime.webEntry, /platform\.load\("bolts", 100\)/);
  assert.match(runtime.webEntry, /platform\.save\("bolts", bolts\)/);
  assert.match(runtime.wechatUi, /this\.bolts = Number\(platform\.load\("bolts", 100\)\)/);
  assert.match(runtime.wechatUi, /bolts: this\.bolts/);
  assert.match(runtime.rewards, /entry\.nuts/);
  assert.match(runtime.rewards, /DAILY_SHARE_BONUS\.nuts/);
  assert.match(runtime.catalog, /nuts: 150/);
});
