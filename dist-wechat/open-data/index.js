const sharedCanvas = wx.getSharedCanvas();
const ctx = sharedCanvas.getContext("2d");

function scoreOf(user, key) {
  const item = user.KVDataList?.find((entry) => entry.key === key);
  if (!item) return 0;
  try {
    return Number(JSON.parse(item.value)?.wxgame?.score || 0);
  } catch {
    return 0;
  }
}

function drawRanking(users, key, title) {
  const width = sharedCanvas.width;
  const height = sharedCanvas.height;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "rgba(238,247,249,.96)";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#17313e";
  ctx.textAlign = "left";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText(title, 24, 42);

  users
    .map((user) => ({ ...user, score: scoreOf(user, key) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .forEach((user, index) => {
      const y = 82 + index * 48;
      ctx.fillStyle = index < 3 ? "#ef713f" : "#657985";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText(String(index + 1), 24, y);
      ctx.fillStyle = "#17313e";
      ctx.fillText(user.nickname || "微信好友", 58, y);
      ctx.textAlign = "right";
      ctx.fillText(`${user.score} 层`, width - 24, y);
      ctx.textAlign = "left";
    });
}

wx.onMessage((message) => {
  if (message.type !== "ranking") return;
  const key = message.key === "bestClean" ? "bestClean" : "cleanHeight";
  wx.getFriendCloudStorage({
    keyList: [key],
    success(result) {
      drawRanking(result.data || [], key, key === "bestClean" ? "历史好友榜" : "本周好友榜");
    },
  });
});
