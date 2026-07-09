const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async () => {
  const db = cloud.database();
  const wxContext = cloud.getWXContext();

  try {
    const result = await db.collection("schedule_backups").doc(wxContext.OPENID).get();
    return {
      ok: true,
      backup: result.data
    };
  } catch (error) {
    return {
      ok: false,
      backup: null,
      message: "没有找到云端课表备份"
    };
  }
};
