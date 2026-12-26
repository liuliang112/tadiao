import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

test("share card generator keeps a crane-free base and a nebula default card", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const source = fs.readFileSync(path.join(here, "../scripts/generate-share-card.mjs"), "utf8");
  assert.match(source, /crane-nebula\.png/);
  assert.match(source, /const BASE_OUTPUT = "public\/art\/share-card-base\.png"/);
  assert.match(source, /\.composite\(layers\)/);
  assert.match(source, /width="580" height="688"/);
  assert.match(source, /const SCORE_PANEL = \{ x: 76, y: 380, w: 516, h: 116, radius: 20 \}/);
  const dynamic = fs.readFileSync(path.join(here, "../src/share-card.js"), "utf8");
  // 动态合成与脚本共用同一组几何常量：成绩框 76/380/516/116、分隔线 376、右栏 398。
  assert.match(dynamic, /const SCORE_BOX = \{ x: 76, y: 380, w: 516, h: 116, r: 20 \}/);
  assert.match(dynamic, /const SCORE_SPLIT_X = 376/);
  assert.match(dynamic, /ctx\.moveTo\(SCORE_SPLIT_X, 404\)/);
  assert.match(dynamic, /ctx\.fillText\("到达区域", 398, SCORE_LABEL_Y\)/);
  assert.ok(fs.existsSync(path.join(here, "../public/art/share-card-base.png")));
});

test("WeChat sharing opens the game without assist rewards", async () => {
  let shareOptions;
  globalThis.wx = {
    getStorageSync: () => undefined,
    setStorageSync: () => {},
    shareAppMessage: (options) => { shareOptions = options; },
  };
  const { platform, SHARE_IMAGE_URL } = await import(`../src/platform.js?share=${Date.now()}`);
  platform.share(12, "云海");
  assert.match(shareOptions.title, /12层/);
  assert.equal(shareOptions.imageUrl, SHARE_IMAGE_URL);
  assert.match(shareOptions.imageUrl, /^art\/share-card\.png$/);
  assert.doesNotMatch(shareOptions.query, /assist|ticket|reward/);
  delete globalThis.wx;
});

test("Menu sharing uses the same custom card and generic title", async () => {
  const { shareContent } = await import(`../src/platform.js?menu=${Date.now()}`);
  const content = shareContent();
  assert.match(content.title, /塔吊叠叠乐/);
  assert.equal(content.imageUrl, "art/share-card.png");
  assert.equal(content.query, "from=share");
});

test("WeChat sharing exports a card with the current layers and equipped crane", async () => {
  const drawn = [];
  const loaded = [];
  const context = new Proxy({}, {
    get: (target, key) => {
      if (key === "fillText") return (...args) => drawn.push(args[0]);
      if (key === "drawImage") return (...args) => drawn.push(args);
      return () => {};
    },
    set: () => true,
  });
  globalThis.wx = {
    getStorageSync: () => undefined,
    setStorageSync: () => {},
    createImage: () => {
      const image = {};
      Object.defineProperty(image, "src", {
        get() { return image._src; },
        set(value) { image._src = value; loaded.push(value); image.onload?.(); },
      });
      return image;
    },
    createCanvas: () => ({
      width: 0,
      height: 0,
      getContext: () => context,
      toTempFilePathSync: () => "wxfile://dynamic-share-card.png",
    }),
  };
  const { platform, prepareShareCard } = await import(`../src/platform.js?dynamic=${Date.now()}`);
  prepareShareCard("volt");
  assert.ok(loaded.includes("art/share-card-base.png"));
  assert.ok(loaded.includes("art/crane-volt.png"));
  let shareOptions;
  globalThis.wx.shareAppMessage = (options) => { shareOptions = options; options.success?.(); };
  await platform.share(7, "云海", "volt");
  assert.equal(shareOptions.imageUrl, "wxfile://dynamic-share-card.png");
  assert.ok(drawn.some((text) => /7 层/.test(text)));
  assert.ok(drawn.some((args) => Array.isArray(args) && args[0]._src === "art/share-card-base.png"));
  const craneDraw = drawn.find((args) => Array.isArray(args) && args[0]._src === "art/crane-volt.png");
  assert.deepEqual(craneDraw.slice(1), [596, 36, 430, 764]);

  // 换装后再次分享：底图不变，新装备的塔吊替换上去。
  prepareShareCard("nebula");
  await platform.share(8, "云海", "nebula");
  assert.ok(drawn.some((args) => Array.isArray(args) && args[0]._src === "art/crane-nebula.png"));
  assert.ok(drawn.some((text) => /8 层/.test(text)));
  delete globalThis.wx;
});

test("reward ads stay closed until an ad unit is configured", async () => {
  globalThis.wx = {
    getAccountInfoSync: () => ({ miniProgram: { envVersion: "release" } }),
    getStorageSync: () => undefined,
    setStorageSync: () => {},
  };
  const { platform, rewardAdAvailable } = await import(`../src/platform.js?ads-closed=${Date.now()}`);
  assert.equal(rewardAdAvailable("continue"), false);
  assert.equal((await platform.showRewardAd("continue")).success, false);
  delete globalThis.wx;
});

test("developer preview simulates reward ads without an ad unit", async () => {
  globalThis.wx = {
    getAccountInfoSync: () => ({ miniProgram: { envVersion: "develop" } }),
    getStorageSync: () => undefined,
    setStorageSync: () => {},
  };
  const { platform, rewardAdAvailable, isRewardAdPreview } = await import(`../src/platform.js?ads-preview=${Date.now()}`);
  assert.equal(rewardAdAvailable("continue"), true);
  assert.equal(isRewardAdPreview("continue"), true);
  assert.deepEqual(await platform.showRewardAd("continue"), { success: true, simulated: true });
  delete globalThis.wx;
});

test("reward ads only pay out when the video is fully watched", async () => {
  let close;
  let shown = 0;
  globalThis.wx = {
    getAccountInfoSync: () => ({ miniProgram: { envVersion: "release" } }),
    getStorageSync: () => undefined,
    setStorageSync: () => {},
    createRewardedVideoAd: ({ adUnitId }) => {
      assert.equal(adUnitId, "adunit-lifttest");
      return {
        load: () => Promise.resolve(),
        show: () => { shown += 1; return Promise.resolve(); },
        onClose: (handler) => { close = handler; },
        offClose: () => {},
      };
    },
  };
  const { platform, configureRewardAds } = await import(`../src/platform.js?ads-live=${Date.now()}`);
  configureRewardAds({ continue: "adunit-lifttest" });

  const skipped = platform.showRewardAd("continue");
  close({ isEnded: false });
  assert.equal((await skipped).success, false);

  const finished = platform.showRewardAd("continue");
  close({ isEnded: true });
  assert.equal((await finished).success, true);
  assert.equal(shown, 2);
  delete globalThis.wx;
});

test("payment fails closed when Midas is unavailable", async () => {
  globalThis.wx = {
    getStorageSync: () => undefined,
    setStorageSync: () => {},
  };
  const { platform } = await import(`../src/platform.js?payment=${Date.now()}`);
  const result = await platform.purchaseCoins({ id: "coins_60", coins: 60 });
  assert.equal(result.success, false);
  assert.match(result.reason, /不支持虚拟支付/);
  delete globalThis.wx;
});
