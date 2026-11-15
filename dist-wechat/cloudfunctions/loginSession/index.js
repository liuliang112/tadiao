const https = require("node:https");
const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

function getJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (response) => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", (chunk) => { body += chunk; });
      response.on("end", () => {
        try {
          resolve(JSON.parse(body));
        } catch (error) {
          reject(error);
        }
      });
    }).on("error", reject);
  });
}

exports.main = async ({ code }) => {
  const { OPENID } = cloud.getWXContext();
  const appId = process.env.WECHAT_APP_ID;
  const appSecret = process.env.WECHAT_APP_SECRET;
  if (!appId || !appSecret) return { success: false, reason: "微信登录环境变量尚未配置" };
  if (!code) return { success: false, reason: "缺少微信登录凭证" };

  const query = new URLSearchParams({
    appid: appId,
    secret: appSecret,
    js_code: code,
    grant_type: "authorization_code",
  });
  const session = await getJson(`https://api.weixin.qq.com/sns/jscode2session?${query}`);
  if (!session.session_key || session.openid !== OPENID) {
    return { success: false, reason: session.errmsg || "微信登录校验失败" };
  }

  await db.collection("playerSessions").doc(OPENID).set({
    data: {
      sessionKey: session.session_key,
      updatedAt: db.serverDate(),
    },
  });
  try {
    await db.collection("playerWallets").doc(OPENID).get();
  } catch {
    await db.collection("playerWallets").doc(OPENID).set({
      data: { balance: 0, ownedItems: [], updatedAt: db.serverDate() },
    });
  }
  return { success: true };
};
