const isWeChat = typeof wx !== "undefined";
let loginPromise;

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function callFunction() {
  // 云环境未开通。不要调用 wx.cloud，否则 iOS 预览会报错并吃掉触摸。
  return Promise.reject(new Error("微信云开发尚未配置"));
}

export const platform = {
  isWeChat,

  isDeveloperPreview() {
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

  share(height, zone) {
    if (!isWeChat) return Promise.resolve(false);
    return new Promise((resolve) => {
      wx.shareAppMessage({
        title: `我在塔吊叠叠乐叠到了${height}层，到${zone}了，来比比`,
        query: "from=share",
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

  vibrateFeedback(rating) {
    if (!isWeChat || !wx.vibrateShort) return;
    wx.vibrateShort({ type: rating === "perfect" || rating === "great" ? "medium" : "light" });
  },
};
