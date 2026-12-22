// 通用键值存档：微信本地缓存与浏览器 localStorage 二选一，失败一律回退到调用方给的默认值。
// 这里不含任何游戏字段名、货币名或业务规则，可以原样被其他项目复用。
function storageApi() {
  return typeof wx !== "undefined" ? wx : null;
}

export function readValue(key, fallback) {
  try {
    const api = storageApi();
    if (api) {
      const value = api.getStorageSync(key);
      if (value === "" || value === undefined || value === null) return fallback;
      return value;
    }
    const raw = globalThis.localStorage?.getItem(key);
    if (raw === null || raw === undefined) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeValue(key, value) {
  try {
    const api = storageApi();
    if (api) api.setStorageSync(key, value);
    else globalThis.localStorage?.setItem(key, JSON.stringify(value));
  } catch {
    // 存储不可用时游戏照常运行，只是不保留进度。
  }
}
