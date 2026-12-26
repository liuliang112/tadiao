import { createRewardGate } from "../vendor/wx-canvas-kit/src/reward-gate.js";
import { pulse } from "../vendor/wx-canvas-kit/src/haptics.js";
import { postOpenDataMessage, resizeSharedCanvas } from "../vendor/wx-canvas-kit/src/open-data.js";
import { readValue, writeValue } from "../vendor/wx-canvas-kit/src/storage.js";
import { composeShareCardImage, SHARE_IMAGE_URL } from "./share-card.js";

const isWeChat = typeof wx !== "undefined";

// 本文件是「业务适配层」：通用能力（存档 / 激励视频 / 触感 / 开放数据域）放在 src/core，
// 这里只保留本项目自己的运营配置、分享文案、榜单字段与商品定义，保证业务逻辑始终在主包。

// 激励视频广告位：开通流量主后，在「流量主 → 广告管理 → 激励视频」创建广告位，
// 把生成的 adunit-xxx 填进来即可生效；留空时正式版不会出现任何广告入口。
// 两个场景可分别配置，未单独配置时回退到另一个已配置的广告位。
const AD_SCENES = ["continue", "coins"];

// 通用闸门只回传结果，提示文案由业务层提供，保证本项目的文案只留在主包。
const AD_MESSAGES = {
  unavailable: "广告暂未开放",
  notCompleted: "要看完广告才能拿到奖励",
  timeout: "广告加载超时，请稍后再试",
  loadFailed: "广告加载失败，请稍后再试",
};

// 好友榜 KV 字段：沿用微信开放数据域官方榜单协议，改名会导致历史成绩丢失。
const SCORE_FIELDS = { clean: "cleanHeight", best: "bestClean", explore: "explore" };
const FRIEND_BOARD = { width: 342, height: 470, type: "ranking", key: "bestClean" };

function isDeveloperPreviewEnv() {
  try {
    const host = globalThis.location?.hostname;
    if (host === "127.0.0.1" || host === "localhost") return true;
  } catch {
    // 没有页面地址时按正式环境处理。
  }
  try {
    const env = globalThis.wx?.getAccountInfoSync?.()?.miniProgram?.envVersion;
    return env === "develop";
  } catch {
    return false;
  }
}

const rewardGate = createRewardGate({
  scenes: AD_SCENES,
  // 未配置广告位时，开发版用模拟广告提前走通奖励流程；正式版不模拟。
  rehearse: isDeveloperPreviewEnv,
  messages: AD_MESSAGES,
});

// 供配置和单元测试使用，运行时也支持后续改成后台下发。
export function configureRewardAds(ids = {}) {
  rewardGate.configure(ids);
}

export function rewardAdAvailable(scene) {
  return rewardGate.available(scene);
}

export function isRewardAdPreview(scene) {
  return rewardGate.available(scene) && rewardGate.rehearsing(scene);
}

export { SHARE_IMAGE_URL } from "./share-card.js";
export { prepareShareCard } from "./share-card.js";

export function shareContent(height, zone, { scoreTitle = false, craneId } = {}) {
  const hasScore = typeof height === "number";
  return {
    title: hasScore && scoreTitle
      ? `我在塔吊叠叠乐叠到了${height}层，到${zone}了，来比比`
      : "来玩塔吊叠叠乐，看看谁能吊得更高",
    imageUrl: hasScore ? composeShareCardImage(height, zone, craneId) : SHARE_IMAGE_URL,
    query: "from=share",
  };
}

let loginPromise;

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function callFunction() {
  // 云环境未开通。不要调用 wx.cloud，否则 iOS 预览会报错并吃掉触摸。
  return Promise.reject(new Error("微信云开发尚未配置"));
}

export const platform = {
  isWeChat,

  isDeveloperPreview() {
    return isDeveloperPreviewEnv();
  },

  load(key, fallback = 0) {
    return readValue(key, fallback);
  },

  save(key, value) {
    writeValue(key, value);
  },

  login() {
    if (!isWeChat) return Promise.resolve({ success: true, simulated: true });
    if (loginPromise) return loginPromise;
    loginPromise = new Promise((resolve) => {
      wx.login({
        success: async ({ code }) => {
          try {
            resolve(await callFunction("loginSession", { code }));
          } catch (error) {
            resolve({ success: false, reason: error?.errMsg || error?.message || "微信登录失败" });
          }
        },
        fail: () => resolve({ success: false, reason: "微信登录失败" }),
      });
    });
    return loginPromise;
  },

  share(height, zone, craneId) {
    if (!isWeChat) return Promise.resolve(false);
    return new Promise((resolve) => {
      wx.shareAppMessage({
        ...shareContent(height, zone, { scoreTitle: true, craneId }),
        success: () => resolve(true),
        fail: () => resolve(false),
      });
    });
  },

  hideSharedCanvas() {
    if (!isWeChat) return;
    resizeSharedCanvas(1, 1);
  },

  openFriendRank() {
    if (!isWeChat) return null;
    const shared = resizeSharedCanvas(FRIEND_BOARD.width, FRIEND_BOARD.height);
    if (!shared) return null;
    postOpenDataMessage({ type: FRIEND_BOARD.type, key: FRIEND_BOARD.key });
    return shared;
  },

  uploadScore(cleanHeight, exploreHeight) {
    if (!isWeChat || !wx.setUserCloudStorage) return;
    const updateTime = Math.floor(Date.now() / 1000);
    const value = (score) => JSON.stringify({ wxgame: { score, update_time: updateTime } });
    wx.setUserCloudStorage({
      KVDataList: [
        { key: SCORE_FIELDS.clean, value: value(cleanHeight) },
        { key: SCORE_FIELDS.best, value: value(cleanHeight) },
        { key: SCORE_FIELDS.explore, value: value(exploreHeight) },
      ],
    });
  },

  async purchaseCoins(pack) {
    if (!isWeChat) {
      await wait(450);
      return { success: true, simulated: true, coins: pack.coins };
    }
    if (!wx.requestMidasPaymentGameItem) {
      return { success: false, reason: "当前微信版本暂不支持虚拟支付" };
    }
    if (wx.checkIsSupportMidasPayment) {
      const supported = await new Promise((resolve) => {
        wx.checkIsSupportMidasPayment({
          success: (result) => resolve(Boolean(result.data?.allow_pay)),
          fail: () => resolve(false),
        });
      });
      if (!supported) return { success: false, reason: "当前设备暂不支持虚拟支付" };
    }

    try {
      const login = await this.login();
      if (!login.success) return login;
      const before = await this.getWallet();
      const system = wx.getDeviceInfo?.() || wx.getSystemInfoSync?.() || {};
      const order = await callFunction("commerce", {
        action: "createOrder",
        productId: pack.id,
        platform: system.platform,
      });
      if (!order.success || !order.payment) {
        return { success: false, reason: order.reason || "订单创建失败" };
      }
      await new Promise((resolve, reject) => {
        wx.requestMidasPaymentGameItem({ ...order.payment, success: resolve, fail: reject });
      });
      const expected = Number(before.balance || 0) + pack.coins;
      for (let attempt = 0; attempt < 12; attempt += 1) {
        await wait(attempt === 0 ? 500 : 1000);
        const wallet = await this.getWallet();
        if (wallet.success && wallet.balance >= expected) {
          return { success: true, balance: wallet.balance };
        }
      }
      return {
        success: true,
        pending: true,
        balance: Number(before.balance || 0),
        reason: "支付已完成，吊钩币正在到账",
      };
    } catch (error) {
      return { success: false, reason: error?.errMsg || "支付没有完成" };
    }
  },

  async getWallet() {
    if (!isWeChat) {
      return {
        success: true,
        simulated: true,
        balance: Number(this.load("coins", 0)),
        ownedItems: [],
        paymentEnabled: false,
      };
    }
    try {
      const result = await callFunction("commerce", { action: "wallet" });
      return result.success ? result : { success: false, reason: result.reason || "钱包读取失败" };
    } catch (error) {
      return { success: false, reason: error?.errMsg || error?.message || "钱包读取失败" };
    }
  },

  async spendCoins(productId) {
    if (!isWeChat) return { success: false, reason: "暂时不能充值" };
    try {
      const result = await callFunction("commerce", { action: "spend", productId });
      return result.success ? result : { success: false, reason: result.reason || "购买失败" };
    } catch (error) {
      return { success: false, reason: error?.errMsg || "购买失败" };
    }
  },

  rewardAdAvailable(scene) {
    return rewardGate.available(scene);
  },

  isRewardAdPreview(scene) {
    return isRewardAdPreview(scene);
  },

  showRewardAd(scene = "continue") {
    return rewardGate.play(scene);
  },

  vibrateFeedback(rating) {
    if (!isWeChat) return;
    pulse(rating === "perfect" || rating === "great" ? "medium" : "light");
  },
};
