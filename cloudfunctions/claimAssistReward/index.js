const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async () => {
  const { OPENID } = cloud.getWXContext();
  const dateKey = new Date().toISOString().slice(0, 10);
  const rewards = await db.collection("assistInvites")
    .where({
      owner: OPENID,
      dateKey,
      status: "completed",
      claimed: false,
    })
    .limit(1)
    .get();
  if (!rewards.data[0]) return { tickets: 0 };
  await db.collection("assistInvites").doc(rewards.data[0]._id).update({
    data: { claimed: true, claimedAt: db.serverDate() },
  });
  return { tickets: 1 };
};
