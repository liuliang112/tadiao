import { createShareImageUrl, SHARE_IMAGE_URL } from "./share-card.js";

const isWeChat = typeof wx !== "undefined";

// 激励视频广告位：开通流量主后，在「流量主 → 广告管理 → 激励视频」创建广告位，
// 把生成的 adunit-xxx 填进来即可生效；留空时正式版不会出现任何广告入口。
// 两个场景可分别配置，未单独配置时回退到另一个已配置的广告位。
const REWARD_AD_UNIT_IDS = {
  continue: "",
  coins: "",
};

// 供配置和单元测试使用，运行时也支持后续改成后台下发。
export function configureRewardAds(ids = {}) {
  for (const scene of ["continue", "coins"]) {
    if (typeof ids[scene] === "string") REWARD_AD_UNIT_IDS[scene] = ids[scene].trim();
  }
}

function rewardUnitId(scene) {
  return REWARD_AD_UNIT_IDS[scene] || REWARD_AD_UNIT_IDS.continue || REWARD_AD_UNIT_IDS.coins;
}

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

// 未配置广告位时，开发版用模拟广告提前走通奖励流程；正式版不模拟。
function isSimulatedRewardAd(scene) {
  return isWeChat && !rewardUnitId(scene) && isDeveloperPreviewEnv();
}

export function rewardAdAvailable(scene) {
  if (!isWeChat) return false;
  if (rewardUnitId(scene)) return typeof wx.createRewardedVideoAd === "function";
  return isSimulatedRewardAd(scene);
}

export function rewardAdSimulated(scene) {
  return rewardAdAvailable(scene) && isSimulatedRewardAd(scene);
}

export { SHARE_IMAGE_URL } from "./share-card.js";
export { prepareShareCard } from "./share-card.js";

export function shareContent(height, zone, { scoreTitle = false, craneId } = {}) {
  const hasScore = typeof height === "number";
  return {
    title: hasScore && scoreTitle
      ? `我在塔吊叠叠乐叠到了${height}层，到${zone}了，来比比`
      : "来玩塔吊叠叠乐，看看谁能吊得更高",
    imageUrl: hasScore ? createShareImageUrl(height, zone, craneId) : SHARE_IMAGE_URL,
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
    try {
      if (isWeChat) {
        const value = wx.getStorageSync(key);
        if (value === "" || value === undefined || value === null) return fallback;
        return value;
      }
      const value = localStorage.getItem(key);
      return value === null ? fallback : JSON.parse(value);
    } catch {
      return fallback;
    }
  },

  save(key, value) {
    try {
      if (isWeChat) wx.setStorageSync(key, value);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // The game remains playable if storage is unavailable.
    }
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
    if (!isWeChat || !wx.getOpenDataContext) return;
    try {
      const shared = wx.getOpenDataContext().canvas;
      shared.width = 1;
      shared.height = 1;
    } catch {
      // 没有开放数据域时不影响点击。
    }
  },

  openFriendRank() {
    if (!isWeChat || !wx.getOpenDataContext) return null;
    const context = wx.getOpenDataContext();
    const shared = context.canvas;
    shared.width = 342;
    shared.height = 470;
    context.postMessage({ type: "ranking", key: "bestClean" });
    return shared;
  },

  uploadScore(cleanHeight, exploreHeight) {
    if (!isWeChat || !wx.setUserCloudStorage) return;
    const updateTime = Math.floor(Date.now() / 1000);
    const value = (score) => JSON.stringify({ wxgame: { score, update_time: updateTime } });
    wx.setUserCloudStorage({
      KVDataList: [
        { key: "cleanHeight", value: value(cleanHeight) },
        { key: "bestClean", value: value(cleanHeight) },
        { key: "explore", value: value(exploreHeight) },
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
      return { success: false, reason: error?.errMsg || error?.message || "购买失败" };
    }
  },

  rewardAdAvailable(scene) {
    return rewardAdAvailable(scene);
  },

  rewardAdSimulated(scene) {
    return rewardAdSimulated(scene);
  },

  // 播放激励视频。只有 isEnded 为真才算看完，中途退出不发奖励。
  showRewardAd(scene = "continue") {
    if (!rewardAdAvailable(scene)) {
      return Promise.resolve({ success: false, reason: "广告暂未开放" });
    }
    if (isSimulatedRewardAd(scene)) {
      return new Promise((resolve) => {
        setTimeout(() => resolve({ success: true, simulated: true }), 700);
      });
    }

    let ad;
    try {
      ad = wx.createRewardedVideoAd({ adUnitId: rewardUnitId(scene) });
    } catch {
      return Promise.resolve({ success: false, reason: "广告暂未开放" });
    }
    if (!ad || typeof ad.show !== "function") {
      return Promise.resolve({ success: false, reason: "广告暂未开放" });
    }

    return new Promise((resolve) => {
      let settled = false;
      let timer;
      let onClose;
      const finish = (result) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (onClose) ad.offClose?.(onClose);
        resolve(result);
      };
      onClose = (result) => {
        finish(result?.isEnded
          ? { success: true }
          : { success: false, reason: "要看完广告才能拿到奖励" });
      };
      ad.onClose?.(onClose);
      timer = setTimeout(() => finish({ success: false, reason: "广告加载超时，请稍后再试" }), 30000);
      Promise.resolve(ad.load?.())
        .then(() => ad.show())
        .catch(() => finish({ success: false, reason: "广告加载失败，请稍后再试" }));
    });
  },

  vibrateFeedback(rating) {
    if (!isWeChat || !wx.vibrateShort) return;
    wx.vibrateShort({ type: rating === "perfect" || rating === "great" ? "medium" : "light" });
  },
};
