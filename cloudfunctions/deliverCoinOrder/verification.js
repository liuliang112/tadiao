const crypto = require("node:crypto");

const hmac = (secret, value) => crypto
  .createHmac("sha256", secret)
  .update(value)
  .digest("hex");

function validDeliverySignature(appKey, event, payload, signature) {
  if (!appKey || !event || !payload || !signature) return false;
  const expected = hmac(appKey, `${event}&${payload}`);
  const actual = String(signature);
  return expected.length === actual.length
    && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(actual));
}

function validateOrder(order, payload) {
  const goods = payload.GoodsInfo || {};
  return Boolean(
    order
    && order.openid === payload.OpenId
    && order.productId === goods.ProductId
    && Number(order.priceCents) === Number(goods.OrigPrice),
  );
}

function applyDelivery(order, wallet) {
  if (order.status === "delivered") {
    return { credited: false, order, wallet };
  }
  return {
    credited: true,
    order: { ...order, status: "delivered" },
    wallet: {
      ...wallet,
      balance: Number(wallet.balance || 0) + Number(order.coins || 0),
    },
  };
}

module.exports = { applyDelivery, validDeliverySignature, validateOrder };
