import assert from "node:assert/strict";
import test from "node:test";

test("WeChat sharing opens the game without assist rewards", async () => {
  let shareOptions;
  globalThis.wx = {
    getStorageSync: () => undefined,
    setStorageSync: () => {},
    shareAppMessage: (options) => { shareOptions = options; },
  };
  const { platform } = await import(`../src/platform.js?share=${Date.now()}`);
  platform.share(12, "云海");
  assert.match(shareOptions.title, /12层/);
  assert.doesNotMatch(shareOptions.query, /assist|ticket|reward/);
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
