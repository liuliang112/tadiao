const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async ({ inviteId }) => {
  const { OPENID } = cloud.getWXContext();
  if (!inviteId) return { completed: false };
  const invite = await db.collection("assistInvites").doc(inviteId).get();
  const data = invite.data;
  if (!data || data.owner === OPENID || data.status !== "pending") {
    return { completed: false };
  }
  await db.collection("assistInvites").doc(inviteId).update({
    data: {
      helper: OPENID,
      status: "completed",
      completedAt: db.serverDate(),
    },
  });
  return { completed: true };
};
