const crypto = require("node:crypto");

const COIN_PACKS = Object.freeze({
  coins_60: Object.freeze({ coins: 60, priceCents: 600 }),
  coins_330: Object.freeze({ coins: 330, priceCents: 3000 }),
  coins_780: Object.freeze({ coins: 780, priceCents: 6800 }),
  coins_1500: Object.freeze({ coins: 1500, priceCents: 12800 }),
});

const PREMIUM_ITEMS = Object.freeze({
  gold: 120,
  reactor: 220,
  cosmos: 320,
  dragonRelic: 420,
  dragon: 560,
  orbitalPod: 760,
  lunar: 180,
  imperialDragon: 520,
  night: 120,
  cyber: 200,
});

const hmac = (secret, value) => crypto
  .createHmac("sha256", secret)
  .update(value)
  .digest("hex");

function buildSignData({ config, pack, productId, orderId, platform }) {
  return JSON.stringify({
    mode: "goods",
    offerId: config.offerId,
    buyQuantity: 1,
    env: config.env,
    currencyType: "CNY",
    platform: platform === "ios" ? "ios" : "android",
    zoneId: config.zoneId,
    productId,
    goodsPrice: pack.priceCents,
    outTradeNo: orderId,
    attach: JSON.stringify({ coins: pack.coins }),
  });
}

module.exports = { COIN_PACKS, PREMIUM_ITEMS, buildSignData, hmac };
