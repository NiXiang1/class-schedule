const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event = {}) => {
  const db = cloud.database();
  const wxContext = cloud.getWXContext();
  const limit = Math.min(Number(event.limit) || 30, 50);

  const result = await db.collection("reminder_logs")
    .where({ openid: wxContext.OPENID })
    .orderBy("createdAt", "desc")
    .limit(limit)
    .get();

  return {
    ok: true,
    logs: result.data
  };
};
