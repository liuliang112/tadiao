import { getZone } from "./game.js";

export const SHARE_IMAGE_URL = "art/share-card.png";
// 无塔吊底图：分享时按玩家当前装备的塔吊实时合成，静态卡仅作降级/菜单分享用。
export const SHARE_BASE_IMAGE_URL = "art/share-card-base.png";
export const DEFAULT_CRANE_ID = "nebula";

const CARD_WIDTH = 1000;
const CARD_HEIGHT = 800;
// 与 scripts/generate-share-card.mjs 的塔吊合成坐标保持一致。
const CRANE_X = 596;
const CRANE_Y = 36;
const CRANE_W = 430;
const CRANE_H = 764;

let baseImage;
let offscreenCanvas;
let loadStarted = false;
let activeCraneId = DEFAULT_CRANE_ID;
const craneImages = new Map();
const pendingCranes = new Set();

function loadImage(createImage, src, onload, onerror) {
  try {
    const image = createImage();
    image.onload = () => onload?.(image);
    image.onerror = () => onerror?.();
    image.src = src;
  } catch {
    onerror?.();
  }
}

// 提前加载底图与装备塔吊，分享时同步导出，不打断点击手势。
// 玩家换装后再次调用即可预载新塔吊；没加载好时分享会退回静态卡。
export function prepareShareCard(craneId = DEFAULT_CRANE_ID) {
  if (typeof wx === "undefined") return;
  const createImage = wx.createImage || (() => new Image());
  if (!createImage) return;
  if (!loadStarted) {
    loadStarted = true;
    loadImage(createImage, SHARE_BASE_IMAGE_URL, (image) => { baseImage = image; });
  }
  const id = craneId || DEFAULT_CRANE_ID;
  activeCraneId = id;
  if (craneImages.has(id) || pendingCranes.has(id)) return;
  pendingCranes.add(id);
  loadImage(
    createImage,
    `art/crane-${id}.png`,
    (image) => { craneImages.set(id, image); pendingCranes.delete(id); },
    () => { craneImages.set(id, null); pendingCranes.delete(id); },
  );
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

function roundedPath(ctx, x, y, width, height, radius) {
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

// 成绩模块的几何契约：与 scripts/generate-share-card.mjs 的画布坐标一致。
const SCORE_BOX = { x: 76, y: 380, w: 516, h: 116, r: 20 };
const SCORE_SPLIT_X = 376;
const SCORE_LABEL_Y = 412;

// 只负责成绩模块：深色底、金色描边、中间竖分隔线、左右两栏文字。
function paintScoreModule(ctx, layers, areaName) {
  const { x, y, w, h, r } = SCORE_BOX;
  ctx.fillStyle = "#0a131a";
  roundedPath(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 199, 77, 0.95)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.strokeStyle = "rgba(255, 199, 77, 0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(SCORE_SPLIT_X, 404);
  ctx.lineTo(SCORE_SPLIT_X, 474);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#9fb6c2";
  ctx.font = '700 19px "PingFang SC", "Heiti SC", sans-serif';
  ctx.fillText("本局成绩", 100, SCORE_LABEL_Y);
  ctx.fillStyle = "#ffd45c";
  ctx.font = '800 50px "PingFang SC", "Heiti SC", sans-serif';
  ctx.fillText(`${layers} 层`, 100, 470, 200);

  ctx.fillStyle = "#9fb6c2";
  ctx.font = '700 18px "PingFang SC", "Heiti SC", sans-serif';
  ctx.fillText("到达区域", 398, SCORE_LABEL_Y);
  ctx.fillStyle = "#ffe6a8";
  ctx.font = '700 32px "PingFang SC", "Heiti SC", sans-serif';
  ctx.fillText(areaName, 398, 468, 170);
}

// 返回带本局层数与当前装备塔吊的临时图片；素材或导出不可用时退回静态分享图。
export function composeShareCardImage(height, zone = getZone(height).name, craneId = activeCraneId) {
  const crane = craneImages.get(craneId || activeCraneId);
  if (!baseImage || !crane) return SHARE_IMAGE_URL;
  const canvas = getCanvas();
  if (!canvas || typeof canvas.toTempFilePathSync !== "function") return SHARE_IMAGE_URL;

  const ctx = canvas.getContext("2d");
  if (!ctx) return SHARE_IMAGE_URL;

  ctx.clearRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  ctx.drawImage(baseImage, 0, 0, CARD_WIDTH, CARD_HEIGHT);
  ctx.drawImage(crane, CRANE_X, CRANE_Y, CRANE_W, CRANE_H);
  paintScoreModule(ctx, height, zone);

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
