// 场景底板绘制：把视口、配色与背景素材拼成整块画布底色。
// 只读传入参数，不碰任何游戏状态，网页版与微信版共用同一套铺底规则。
const ARTWORK_TINT = "rgba(7,16,24,.14)";
const LETTERBOX_FILL = "#94b6db";
const SPACE_FILL = "#05070f";

export function paintSceneBackdrop(ctx, {
  canvas,
  solidColor,
  artwork = null,
  height = 0,
  pixelRatio = 1,
  offsetX = 0,
  offsetY = 0,
  scale = 1,
  designWidth = 390,
  designHeight = 693,
  cloudLine = 0,
  orbitLine = Number.POSITIVE_INFINITY,
  style = null,
  zone = { top: "#8ec8ee", bottom: "#bfe3f6" },
}) {
  if (solidColor) {
    ctx.fillStyle = solidColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return;
  }

  const dpr = pixelRatio || 1;
  const destX = Math.round(offsetX * dpr);
  const destW = Math.max(1, Math.round(designWidth * scale * dpr));
  const destH = Math.max(1, Math.round((offsetY + designHeight * scale) * dpr));

  // 低空：直接用购买的背景图铺满，再用一层极淡的暗色压住饱和，避免和 UI 抢视觉。
  if (artwork?.width && artwork?.height && height < cloudLine) {
    ctx.fillStyle = LETTERBOX_FILL;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(artwork, 0, 0, artwork.width, artwork.height, destX, 0, destW, destH);
    ctx.fillStyle = ARTWORK_TINT;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return;
  }

  // 高空：胶囊安全区与宽高比留白原本只填一层纯色，和下方渐变星空形成硬分界
  // （真机看起来就是顶部一块黑）。这里用与高空天空同一组颜色铺满整块画布，
  // 视口上方先铺起始色，保证逻辑 y=0 处无缝衔接。
  const inSpace = height >= orbitLine;
  const usePurchasedSky = !inSpace && height < cloudLine && style?.id !== "daybreak";
  const topColor = usePurchasedSky ? style?.top : zone.top;
  const bottomColor = inSpace ? SPACE_FILL : zone.bottom;
  const baseColor = usePurchasedSky ? style?.bottom : zone.bottom;
  const viewTopPx = offsetY * dpr;

  if (viewTopPx > 0) {
    ctx.fillStyle = topColor;
    ctx.fillRect(0, 0, canvas.width, viewTopPx);
  }

  const gradient = ctx.createLinearGradient(0, viewTopPx, 0, canvas.height);
  gradient.addColorStop(0, topColor);
  gradient.addColorStop(0.58, baseColor);
  gradient.addColorStop(1, bottomColor);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, viewTopPx, canvas.width, canvas.height - viewTopPx);
}
