import assert from "node:assert/strict";
import test from "node:test";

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

test("WeChat sharing exports a temporary card with the current layer count", async () => {
  const drawn = [];
  const context = new Proxy({}, {
    get: (target, key) => {
      if (key === "fillText") return (...args) => drawn.push(args[0]);
      return () => {};
    },
    set: () => true,
  });
  globalThis.wx = {
    getStorageSync: () => undefined,
    setStorageSync: () => {},
    createImage: () => {
      const image = {};
      Object.defineProperty(image, "src", { set() { image.onload?.(); } });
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
  prepareShareCard();
  let shareOptions;
  globalThis.wx.shareAppMessage = (options) => { shareOptions = options; options.success?.(); };
  await platform.share(7, "云海");
  assert.equal(shareOptions.imageUrl, "wxfile://dynamic-share-card.png");
  assert.ok(drawn.some((text) => /7 层/.test(text)));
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
  const { platform, rewardAdAvailable, rewardAdSimulated } = await import(`../src/platform.js?ads-preview=${Date.now()}`);
  assert.equal(rewardAdAvailable("continue"), true);
  assert.equal(rewardAdSimulated("continue"), true);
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
