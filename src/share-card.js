import { getZone } from "./game.js";

export const SHARE_IMAGE_URL = "art/share-card.png";

const CARD_WIDTH = 1000;
const CARD_HEIGHT = 800;

let baseImage;
let offscreenCanvas;
let loadStarted = false;

// 提前加载底图，分享时就可以同步导出带层数的图片，不打断点击手势。
export function prepareShareCard() {
  if (typeof wx === "undefined" || loadStarted) return;
  const createImage = wx.createImage || (() => new Image());
  if (!createImage) return;
  loadStarted = true;
  try {
    const image = createImage();
    image.onload = () => { baseImage = image; };
    image.onerror = () => { baseImage = undefined; };
    image.src = SHARE_IMAGE_URL;
  } catch {
    // 底图加载失败时退回静态分享图。
  }
}

function getCanvas() {
  if (typeof wx === "undefined" || !wx.createCanvas) return null;
  if (!offscreenCanvas) {
    offscreenCanvas = wx.createCanvas();
    offscreenCanvas.width = CARD_WIDTH;
    offscreenCanvas.height = CARD_HEIGHT;
  }
  return offscreenCanvas;
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

// 返回带本局层数的临时图片；底图或导出不可用时退回静态分享图。
export function createShareImageUrl(height, zone = getZone(height).name) {
  if (!baseImage) return SHARE_IMAGE_URL;
  const canvas = getCanvas();
  if (!canvas || typeof canvas.toTempFilePathSync !== "function") return SHARE_IMAGE_URL;

  const ctx = canvas.getContext("2d");
  if (!ctx) return SHARE_IMAGE_URL;

  ctx.clearRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  ctx.drawImage(baseImage, 0, 0, CARD_WIDTH, CARD_HEIGHT);

  // 与 scripts/generate-share-card.mjs 的成绩模块保持同一坐标契约。
  ctx.fillStyle = "#0a131a";
  roundRect(ctx, 76, 380, 416, 116, 20);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 199, 77, 0.95)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.strokeStyle = "rgba(255, 199, 77, 0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(316, 404);
  ctx.lineTo(316, 474);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#9fb6c2";
  ctx.font = '700 19px "PingFang SC", "Heiti SC", sans-serif';
  ctx.fillText("本局成绩", 100, 412);
  ctx.fillStyle = "#ffd45c";
  ctx.font = '800 50px "PingFang SC", "Heiti SC", sans-serif';
  ctx.fillText(`${height} 层`, 100, 470, 200);

  ctx.fillStyle = "#9fb6c2";
  ctx.font = '700 18px "PingFang SC", "Heiti SC", sans-serif';
  ctx.fillText("到达区域", 338, 412);
  ctx.fillStyle = "#ffe6a8";
  ctx.font = '700 32px "PingFang SC", "Heiti SC", sans-serif';
  ctx.fillText(zone, 338, 468, 140);

  try {
    return canvas.toTempFilePathSync({
      x: 0,
      y: 0,
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      destWidth: CARD_WIDTH,
      destHeight: CARD_HEIGHT,
      fileType: "png",
    });
  } catch {
    return SHARE_IMAGE_URL;
  }
}
