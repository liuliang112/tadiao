// 通用激励视频闸门：只负责「能不能播 / 播完没有」，
// 广告位 ID、场景名、奖励发多少都由调用方注入，模块内不出现任何游戏文案或业务规则。
const DEFAULT_TIMEOUT = 30000;
const DEFAULT_MOCK_DELAY = 700;

export function createRewardGate({
  scenes = [],
  rehearse = () => false,
  timeoutMs = DEFAULT_TIMEOUT,
  mockDelayMs = DEFAULT_MOCK_DELAY,
} = {}) {
  const unitIds = new Map(scenes.map((scene) => [scene, ""]));

  const ownUnit = (scene) => String(unitIds.get(scene) || "").trim();
  // 场景未单独配置时回退到任一已配置广告位，和运营后台「一个广告位覆盖全部场景」的用法一致。
  const unitFor = (scene) => ownUnit(scene) || [...unitIds.values()].find((id) => id) || "";
  const rehearsing = (scene) => !unitFor(scene) && Boolean(rehearse(scene));

  const available = (scene) => {
    if (typeof wx === "undefined") return false;
    if (unitFor(scene)) return typeof wx.createRewardedVideoAd === "function";
    return rehearsing(scene);
  };

  const configure = (ids = {}) => {
    for (const scene of unitIds.keys()) {
      if (typeof ids[scene] === "string") unitIds.set(scene, ids[scene].trim());
    }
  };

  const play = (scene) => {
    if (!available(scene)) return Promise.resolve({ success: false, reason: "广告暂未开放" });
    const unitId = unitFor(scene);
    if (!unitId) {
      return new Promise((resolve) => {
        setTimeout(() => resolve({ success: true, simulated: true }), mockDelayMs);
      });
    }

    let ad;
    try {
      ad = wx.createRewardedVideoAd({ adUnitId: unitId });
    } catch {
      return Promise.resolve({ success: false, reason: "广告暂未开放" });
    }
    if (!ad || typeof ad.show !== "function") {
      return Promise.resolve({ success: false, reason: "广告暂未开放" });
    }

    // 只有 isEnded 为真才算看完，中途退出不发奖励。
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
      timer = setTimeout(() => finish({ success: false, reason: "广告加载超时，请稍后再试" }), timeoutMs);
      Promise.resolve(ad.load?.())
        .then(() => ad.show())
        .catch(() => finish({ success: false, reason: "广告加载失败，请稍后再试" }));
    });
  };

  return { configure, unitFor, available, rehearsing, play };
}
