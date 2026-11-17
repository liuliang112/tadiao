import { StackGame } from "./game.js";
import { platform } from "./platform.js";
import { WechatUI, touchPoint } from "./wechat-ui.js";

const canvas = globalThis.canvas || wx.createCanvas();
const systemInfo = wx.getSystemInfoSync?.() || { windowWidth: 390, windowHeight: 693 };
let ui;

if (wx.cloud) wx.cloud.init({ traceUser: true });
platform.login();
wx.showShareMenu({ withShareTicket: true });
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
  const point = touchPoint(event, systemInfo);
  if (point) ui.touch(point.x, point.y);
});

game.render();
