import { playDrop, playGameOver, playLandingFeedback, primeAudio, startMusic } from "./audio.js";
import { StackGame } from "./game.js";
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

const game = new StackGame(canvas, {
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

let lastTouchAt = 0;
const onTouch = (event) => {
  const now = Date.now();
  if (now - lastTouchAt < 280) return;
  const point = touchPoint(event, game);
  if (!point) return;
  lastTouchAt = now;
  startMusic();
  ui.touch(point.x, point.y);
};
wx.onTouchStart(onTouch);
wx.onTouchEnd?.(onTouch);
canvas.addEventListener?.("touchstart", onTouch);
canvas.addEventListener?.("touchend", onTouch);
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
