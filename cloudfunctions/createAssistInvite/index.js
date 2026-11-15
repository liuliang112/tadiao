const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async ({ height = 0 }) => {
  const { OPENID } = cloud.getWXContext();
  const dateKey = new Date().toISOString().slice(0, 10);
  const existing = await db.collection("assistInvites")
    .where({ owner: OPENID, dateKey, status: "pending" })
    .limit(1)
    .get();
  if (existing.data[0]) return { inviteId: existing.data[0]._id };

  const created = await db.collection("assistInvites").add({
    data: {
      owner: OPENID,
      helper: "",
      height: Math.max(0, Math.min(Number(height) || 0, 10000)),
      dateKey,
      status: "pending",
      claimed: false,
      createdAt: db.serverDate(),
    },
  });
  return { inviteId: created._id };
};
