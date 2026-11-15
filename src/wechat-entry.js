import { StackGame } from "./game.js";
import { platform } from "./platform.js";

const canvas = globalThis.canvas || wx.createCanvas();
let bestClean = Number(platform.load("bestClean", 0));
let bestExplore = Number(platform.load("bestExplore", 0));

if (wx.cloud) wx.cloud.init({ traceUser: true });
platform.login();
platform.completeAssistFromLaunch();
wx.showShareMenu({ withShareTicket: true });
wx.onShareAppMessage(() => ({
  title: `我在叠上天里吊到了${bestClean}层`,
  query: `h=${bestClean}`,
}));

const game = new StackGame(canvas, {
  onGameOver(result) {
    bestClean = Math.max(bestClean, result.cleanHeight);
    bestExplore = Math.max(bestExplore, result.height);
    platform.save("bestClean", bestClean);
    platform.save("bestExplore", bestExplore);
    platform.uploadScore(bestClean, bestExplore);
  },
  onFeedback(feedback) {
    platform.vibrateFeedback(feedback.rating);
  },
});
game.setSkin(platform.load("equippedSkin", "wood"));
game.setCrane(platform.load("equippedCrane", "industrial"));
game.setBackground(platform.load("equippedBackground", "daybreak"));

wx.onTouchStart(() => {
  if (game.state === "over" || game.state === "idle") game.start();
  else if (game.state === "swing") game.drop();
});

game.start();
