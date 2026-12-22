// 通用触感反馈：把强度映射到微信震动 API，不支持震动的环境静默跳过。
export function pulse(kind = "light") {
  const vibrate = globalThis.wx?.vibrateShort;
  if (typeof vibrate !== "function") return;
  try {
    vibrate({ type: kind });
  } catch {
    // 部分机型不支持短震动，忽略即可。
  }
}
