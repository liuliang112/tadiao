const crypto = require("node:crypto");
const cloud = require("wx-server-sdk");
const { applyDelivery, validDeliverySignature, validateOrder } = require("./verification");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const EVENT = "minigame_game_pay_goods_deliver_notify";

function response(body, statusCode = 200) {
  return {
    statusCode,
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  };
}

function verifyUrl(query) {
  const token = process.env.WECHAT_MESSAGE_TOKEN || "";
  if (!token || !query?.signature) return false;
  const digest = crypto
    .createHash("sha1")
    .update([token, query.timestamp, query.nonce].sort().join(""))
    .digest("hex");
  const signature = String(query.signature);
  return digest.length === signature.length
    && crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(signature));
}

async function ensureWallet(openid) {
  const reference = db.collection("playerWallets").doc(openid);
  try {
    await reference.get();
  } catch {
    await reference.set({
      data: { balance: 0, ownedItems: [], updatedAt: db.serverDate() },
    });
  }
}

async function deliver(body) {
  if (body.Event !== EVENT || !body.MiniGame?.Payload || !body.MiniGame?.PayEventSig) {
    return { ErrCode: 400, ErrMsg: "Invalid event" };
  }
  let payload;
  try {
    payload = JSON.parse(body.MiniGame.Payload);
  } catch {
    return { ErrCode: 400, ErrMsg: "Invalid payload" };
  }
  const appKey = Number(payload.Env) === 1
    ? process.env.MIDAS_APP_KEY_SANDBOX
    : process.env.MIDAS_APP_KEY;
  if (!appKey) return { ErrCode: 500, ErrMsg: "Missing AppKey" };
  if (!validDeliverySignature(
    appKey,
    body.Event,
    body.MiniGame.Payload,
    body.MiniGame.PayEventSig,
  )) {
    return { ErrCode: 403, ErrMsg: "Invalid PayEventSig" };
  }

  const orderId = payload.OutTradeNo;
  let order;
  try {
    order = await db.collection("coinOrders").doc(orderId).get();
  } catch {
    return { ErrCode: 404, ErrMsg: "Order not found" };
  }
  const value = order.data;
  if (!validateOrder(value, payload)) {
    return { ErrCode: 409, ErrMsg: "Order mismatch" };
  }
  if (value.status === "delivered") return { ErrCode: 0, ErrMsg: "Success" };

  await ensureWallet(value.openid);
  await db.runTransaction(async (transaction) => {
    const orderReference = db.collection("coinOrders").doc(orderId);
    const walletReference = db.collection("playerWallets").doc(value.openid);
    const currentOrder = (await transaction.get(orderReference)).data;
    if (currentOrder.status === "delivered") return;
    const currentWallet = (await transaction.get(walletReference)).data;
    const next = applyDelivery(currentOrder, currentWallet);
    await transaction.update(walletReference, {
      data: {
        balance: next.wallet.balance,
        updatedAt: db.serverDate(),
      },
    });
    await transaction.update(orderReference, {
      data: {
        status: "delivered",
        transactionId: payload.WeChatPayInfo?.TransactionId || "",
        deliveredAt: db.serverDate(),
      },
    });
  });
  return { ErrCode: 0, ErrMsg: "Success" };
}

exports.main = async (event) => {
  const isHttp = Boolean(event.httpMethod || event.requestContext);
  const query = event.queryStringParameters || event.query || {};
  if ((event.httpMethod || "").toUpperCase() === "GET") {
    if (!verifyUrl(query)) return response("invalid signature", 403);
    return response(query.echostr || "");
  }
  let body = event.body ?? event;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return isHttp ? response({ ErrCode: 400, ErrMsg: "Invalid JSON" }, 400) : { ErrCode: 400 };
    }
  }
  const result = await deliver(body);
  return isHttp ? response(result, result.ErrCode === 0 ? 200 : 400) : result;
};
