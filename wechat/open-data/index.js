const sharedCanvas = wx.getSharedCanvas();
const ctx = sharedCanvas.getContext("2d");

function readRankScore(user, key) {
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

  const ranked = users
    .map((user) => ({ ...user, score: readRankScore(user, key) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  if (!ranked.length) {
    ctx.fillStyle = "#657985";
    ctx.font = "16px sans-serif";
    ctx.fillText("还没有好友玩过", 24, 96);
    ctx.fillText("玩过的微信好友会出现在这里", 24, 126);
    return;
  }
  ranked.forEach((user, index) => {
    const y = 82 + index * 44;
    const name = (user.nickname || "微信好友").slice(0, 8);
    ctx.fillStyle = index < 3 ? "#ef713f" : "#657985";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(String(index + 1), 24, y);
    ctx.fillStyle = "#17313e";
    ctx.fillText(name, 58, y);
    ctx.textAlign = "right";
    ctx.fillText(`${user.score} 层`, width - 24, y);
    ctx.textAlign = "left";
  });
}

wx.onMessage((message) => {
  if (message.type !== "ranking") return;
  const key = "bestClean";
  wx.getFriendCloudStorage({
    keyList: [key],
    success(result) {
      drawRanking(result.data || [], key, "历史最高");
    },
    fail() {
      drawRanking([], key, "历史最高");
    },
  });
});
