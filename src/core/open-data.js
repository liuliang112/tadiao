// 通用开放数据域桥接：只做共享画布尺寸调整与消息转发，榜单 key、内容类型由调用方决定。
function openDataContext() {
  try {
    return globalThis.wx?.getOpenDataContext?.() || null;
  } catch {
    return null;
  }
}

export function resizeSharedCanvas(width, height) {
  const canvas = openDataContext()?.canvas;
  if (!canvas) return null;
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function postOpenDataMessage(message) {
  const context = openDataContext();
  if (!context) return false;
  try {
    context.postMessage(message);
    return true;
  } catch {
    return false;
  }
}
