const crypto = require("node:crypto");
const cloud = require("wx-server-sdk");
const { COIN_PACKS, PREMIUM_ITEMS, buildSignData, hmac } = require("./rules");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

function paymentConfig() {
  const env = Number(process.env.MIDAS_ENV || 1);
  return {
    env,
    offerId: process.env.MIDAS_OFFER_ID || "",
    zoneId: process.env.MIDAS_ZONE_ID || "1",
    appKey: env === 1
      ? process.env.MIDAS_APP_KEY_SANDBOX || ""
      : process.env.MIDAS_APP_KEY || "",
  };
}

async function ensureWallet(openid) {
  const reference = db.collection("playerWallets").doc(openid);
  try {
    const result = await reference.get();
    return result.data;
  } catch {
    const wallet = { balance: 0, ownedItems: [], updatedAt: db.serverDate() };
    await reference.set({ data: wallet });
    return wallet;
  }
}

async function wallet(openid) {
  const value = await ensureWallet(openid);
  const config = paymentConfig();
  return {
    success: true,
    balance: Number(value.balance || 0),
    ownedItems: Array.isArray(value.ownedItems) ? value.ownedItems : [],
    paymentEnabled: Boolean(config.offerId && config.appKey),
  };
}

async function spend(openid, productId) {
  const price = PREMIUM_ITEMS[productId];
  if (!price) return { success: false, reason: "商品不存在" };
  await ensureWallet(openid);
  return db.runTransaction(async (transaction) => {
    const reference = db.collection("playerWallets").doc(openid);
    const result = await transaction.get(reference);
    const current = result.data;
    const ownedItems = Array.isArray(current.ownedItems) ? current.ownedItems : [];
    if (ownedItems.includes(productId)) {
      return { success: true, balance: Number(current.balance || 0), alreadyOwned: true };
    }
    const balance = Number(current.balance || 0);
    if (balance < price) return { success: false, reason: "吊钩币不够", balance };
    const nextOwned = [...ownedItems, productId];
    await transaction.update(reference, {
      data: {
        balance: balance - price,
        ownedItems: nextOwned,
        updatedAt: db.serverDate(),
      },
    });
    return { success: true, balance: balance - price, ownedItems: nextOwned };
  });
}

async function createOrder(openid, productId, platform) {
  const pack = COIN_PACKS[productId];
  if (!pack) return { success: false, reason: "充值商品不存在" };
  const config = paymentConfig();
  if (!config.offerId || !config.appKey) {
    return { success: false, reason: "微信虚拟支付 2.0 尚未配置" };
  }
  let session;
  try {
    session = await db.collection("playerSessions").doc(openid).get();
  } catch {
    return { success: false, reason: "登录已失效，请重新进入游戏" };
  }
  if (!session.data?.sessionKey) return { success: false, reason: "登录会话不可用" };

  const orderId = `G${Date.now().toString(36)}${crypto.randomBytes(5).toString("hex")}`;
  const signData = buildSignData({ config, pack, productId, orderId, platform });
  const paySig = hmac(config.appKey, `requestMidasPaymentGameItem&${signData}`);
  const signature = hmac(session.data.sessionKey, signData);
  await db.collection("coinOrders").doc(orderId).set({
    data: {
      openid,
      productId,
      coins: pack.coins,
      priceCents: pack.priceCents,
      status: "pending",
      createdAt: db.serverDate(),
    },
  });
  return {
    success: true,
    orderId,
    payment: { signData, paySig, signature },
  };
}

exports.main = async ({ action, productId, platform }) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return { success: false, reason: "无法识别微信用户" };
  if (action === "wallet") return wallet(OPENID);
  if (action === "spend") return spend(OPENID, productId);
  if (action === "createOrder") return createOrder(OPENID, productId, platform);
  return { success: false, reason: "未知的交易操作" };
};
