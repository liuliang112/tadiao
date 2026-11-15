const isWeChat = typeof wx !== "undefined";

export const platform = {
  isWeChat,

  load(key, fallback = 0) {
    try {
      if (isWeChat) return wx.getStorageSync(key) ?? fallback;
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
    if (!isWeChat) return;
    wx.login({ fail: () => {} });
  },

  share(height, zone) {
    if (!isWeChat) return;
    wx.shareAppMessage({
      title: `我把箱子叠到了${height}层，已经到${zone}了`,
      query: `h=${height}&z=${encodeURIComponent(zone)}`,
    });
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

  async rewardedVideo(adUnitId) {
    if (!isWeChat || !adUnitId || !wx.createRewardedVideoAd) return true;
    const ad = wx.createRewardedVideoAd({ adUnitId });
    return new Promise((resolve) => {
      const finish = (result) => {
        ad.offClose(finish);
        resolve(result?.isEnded !== false);
      };
      ad.onClose(finish);
      ad.show().catch(() => ad.load().then(() => ad.show()).catch(() => resolve(false)));
    });
  },

  async purchaseCoins(pack) {
    if (!isWeChat) {
      await new Promise((resolve) => setTimeout(resolve, 450));
      return { success: true, simulated: true, coins: pack.coins };
    }
    if (!wx.checkIsSupportMidasPayment || !wx.requestMidasPaymentGameItem) {
      return { success: false, reason: "当前微信版本暂不支持虚拟支付" };
    }
    const supported = await new Promise((resolve) => {
      wx.checkIsSupportMidasPayment({
        success: (result) => resolve(Boolean(result.data?.allow_pay)),
        fail: () => resolve(false),
      });
    });
    if (!supported) return { success: false, reason: "当前设备暂不支持虚拟支付" };
    if (!wx.cloud?.callFunction) return { success: false, reason: "支付云函数尚未配置" };

    try {
      const order = await wx.cloud.callFunction({
        name: "createCoinOrder",
        data: { productId: pack.id },
      });
      const payment = order.result?.payment;
      if (!payment) return { success: false, reason: "订单创建失败" };
      await new Promise((resolve, reject) => {
        wx.requestMidasPaymentGameItem({ ...payment, mode: "coins", success: resolve, fail: reject });
      });
      return { success: true, coins: pack.coins };
    } catch (error) {
      return { success: false, reason: error?.errMsg || "支付没有完成" };
    }
  },

  async requestFriendAssist(height) {
    if (!isWeChat) {
      await new Promise((resolve) => setTimeout(resolve, 650));
      return { granted: true, simulated: true };
    }
    if (!wx.cloud?.callFunction) return { granted: false, reason: "好友助力云函数尚未配置" };
    try {
      const invite = await wx.cloud.callFunction({
        name: "createAssistInvite",
        data: { height },
      });
      const inviteId = invite.result?.inviteId;
      if (!inviteId) return { granted: false, reason: "助力邀请创建失败" };
      wx.shareAppMessage({
        title: `我的塔已经叠到${height}层，帮我送一张续吊券`,
        query: `assist=${encodeURIComponent(inviteId)}`,
      });
      return { granted: false, pending: true };
    } catch (error) {
      return { granted: false, reason: error?.errMsg || "暂时无法发起助力" };
    }
  },

  async claimFriendAssist() {
    if (!isWeChat || !wx.cloud?.callFunction) return 0;
    try {
      const result = await wx.cloud.callFunction({ name: "claimAssistReward" });
      return Number(result.result?.tickets || 0);
    } catch {
      return 0;
    }
  },

  completeAssistFromLaunch() {
    if (!isWeChat || !wx.cloud?.callFunction) return;
    const inviteId = wx.getLaunchOptionsSync?.().query?.assist;
    if (!inviteId) return;
    wx.cloud.callFunction({ name: "completeAssist", data: { inviteId } }).catch(() => {});
  },

  vibrateFeedback(rating) {
    if (!isWeChat || !wx.vibrateShort) return;
    wx.vibrateShort({ type: rating === "perfect" || rating === "great" ? "medium" : "light" });
  },
};
