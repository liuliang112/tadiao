import { playDrop, playGameOver, playLandingFeedback, primeAudio, startMusic } from "./audio.js";
import { TowerBuildGame } from "./game.js";
import { platform, prepareShareCard, shareContent } from "./platform.js";
import { WechatUI, touchPoint } from "./wechat-ui.js";

const canvas = globalThis.canvas || wx.createCanvas();
let ui;

// 云环境还没开通，先不登录、不调用云接口。
// 好友榜的共享画布在苹果真机上会铺满屏幕并挡住点击，先收成 1 像素。
platform.hideSharedCanvas();
// 预载当前装备塔吊，让首次分享就能用玩家自己的塔吊合成卡片。
prepareShareCard(platform.load("equippedCrane", "sakura"));
try {
  wx.showShareMenu({ menus: ["shareAppMessage"] });
} catch {
  // 分享菜单失败不影响开局。
}

const game = new TowerBuildGame(canvas, {
  onStart() {
    startMusic();
    ui?.onStart();
  },
  onDrop() {
    playDrop();
  },
  onGameOver(result) {
    playGameOver();
    ui?.onGameOver(result);
    platform.uploadScore(ui?.bestClean || 0, ui?.bestExplore || 0);
  },
  onFeedback(feedback) {
    startMusic();
    playLandingFeedback(feedback);
    platform.vibrateFeedback(feedback.rating);
  },
});
ui = new WechatUI(game, platform);
wx.onShareAppMessage(() => shareContent(game.height, undefined, { craneId: game.craneStyle.id }));

// 工坊上下滑动翻页：按下记录起点，抬起时按垂直位移判定滑动，否则当作点击。
// 阈值用设计坐标，略小于半个商品卡片高度，避免点击商品时的轻微抖动误翻页。
const SWIPE_THRESHOLD = 44;
let touchStart = null;
const onTouchStart = (event) => {
  const point = touchPoint(event, game);
  if (!point) return;
  touchStart = { x: point.x, y: point.y };
  startMusic();
};
const onTouchEnd = (event) => {
  if (!touchStart) return;
  const start = touchStart;
  touchStart = null; // 立即清理，防止一次抬起被多个监听重复处理。
  const point = touchPoint(event, game);
  if (!point) return;
  const dy = point.y - start.y;
  const dx = point.x - start.x;
  if (Math.abs(dy) > SWIPE_THRESHOLD && Math.abs(dy) > Math.abs(dx) * 1.2) {
    const direction = dy < 0 ? "up" : "down";
    if (ui.screen === "achievements") ui.swipeMilestoneSegments(direction);
    else ui.swipeShop(direction);
    return;
  }
  ui.touch(point.x, point.y);
};
wx.onTouchStart(onTouchStart);
wx.onTouchEnd?.(onTouchEnd);
canvas.addEventListener?.("touchstart", onTouchStart);
canvas.addEventListener?.("touchend", onTouchEnd);
canvas.addEventListener?.("touchcancel", () => { touchStart = null; });
wx.onWindowResize?.(() => {
  game.resize();
  game.render();
});
wx.onShow?.(() => {
  game.resize();
  game.beginLoop();
});

primeAudio();
game.render();
