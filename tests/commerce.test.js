import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const { COIN_PACKS, buildSignData, hmac } = require("../cloudfunctions/commerce/rules.js");
const {
  applyDelivery,
  validDeliverySignature,
  validateOrder,
} = require("../cloudfunctions/deliverCoinOrder/verification.js");

test("payment sign data uses fixed server price and goods mode", () => {
  const signData = buildSignData({
    config: { offerId: "offer", zoneId: "1", env: 1 },
    pack: COIN_PACKS.coins_60,
    productId: "coins_60",
    orderId: "Gtestorder",
    platform: "ios",
  });
  const parsed = JSON.parse(signData);
  assert.equal(parsed.mode, "goods");
  assert.equal(parsed.goodsPrice, 600);
  assert.equal(parsed.productId, "coins_60");
  assert.equal(parsed.outTradeNo, "Gtestorder");
});

test("delivery signature covers the unmodified payload", () => {
  const payload = JSON.stringify({ OutTradeNo: "G1", Env: 1 });
  const signature = hmac("secret", `minigame_game_pay_goods_deliver_notify&${payload}`);
  assert.equal(validDeliverySignature(
    "secret",
    "minigame_game_pay_goods_deliver_notify",
    payload,
    signature,
  ), true);
  assert.equal(validDeliverySignature(
    "secret",
    "minigame_game_pay_goods_deliver_notify",
    `${payload} `,
    signature,
  ), false);
});

test("delivery validates order identity, product and price", () => {
  const order = { openid: "user", productId: "coins_60", priceCents: 600 };
  const payload = {
    OpenId: "user",
    GoodsInfo: { ProductId: "coins_60", OrigPrice: 600 },
  };
  assert.equal(validateOrder(order, payload), true);
  assert.equal(validateOrder(order, {
    ...payload,
    GoodsInfo: { ...payload.GoodsInfo, OrigPrice: 1 },
  }), false);
});

test("duplicate delivery credits a wallet only once", () => {
  const order = { status: "pending", coins: 60 };
  const wallet = { balance: 10 };
  const first = applyDelivery(order, wallet);
  assert.equal(first.credited, true);
  assert.equal(first.wallet.balance, 70);
  const duplicate = applyDelivery(first.order, first.wallet);
  assert.equal(duplicate.credited, false);
  assert.equal(duplicate.wallet.balance, 70);
});
