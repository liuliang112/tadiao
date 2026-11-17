import { StackGame } from "./game.js";
import { platform } from "./platform.js";
import { WechatUI, touchPoint } from "./wechat-ui.js";

const canvas = globalThis.canvas || wx.createCanvas();
let ui;

try {
  if (wx.cloud) wx.cloud.init({ traceUser: true });
} catch {
  // 云开发没开通时，游戏仍然可以进入。
}
platform.login();
try {
  wx.showShareMenu({ withShareTicket: true });
} catch {
  // 分享菜单失败不影响开局。
}
wx.onShareAppMessage(() => ({
  title: `来玩塔吊叠叠乐，看看谁能吊得更高`,
  query: "from=share",
}));

const game = new StackGame(canvas, {
  onStart() {
    ui?.onStart();
  },
  onGameOver(result) {
    ui?.onGameOver(result);
    platform.uploadScore(ui?.bestClean || 0, ui?.bestExplore || 0);
  },
  onFeedback(feedback) {
    platform.vibrateFeedback(feedback.rating);
  },
});
ui = new WechatUI(game, platform);

wx.onTouchStart((event) => {
  const point = touchPoint(event, game);
  if (point) ui.touch(point.x, point.y);
});
wx.onWindowResize?.(() => {
  game.resize();
  game.render();
});

game.render();
