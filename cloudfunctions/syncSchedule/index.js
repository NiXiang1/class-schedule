const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

function stripImportConfig(importConfig = {}) {
  return {
    portalUrl: importConfig.portalUrl || "",
    outsidePortalUrl: importConfig.outsidePortalUrl || "",
    username: importConfig.username || "",
    rememberAccount: Boolean(importConfig.rememberAccount),
    lastImportAt: importConfig.lastImportAt || ""
  };
}

exports.main = async (event = {}) => {
  const db = cloud.database();
  const wxContext = cloud.getWXContext();
  const store = event.store || {};
  const now = db.serverDate();

  await db.collection("schedule_backups").doc(wxContext.OPENID).set({
    data: {
      openid: wxContext.OPENID,
      termStart: store.termStart || "",
      weekOverride: Number(store.weekOverride) || 0,
      theme: store.theme || {},
      sectionTimes: Array.isArray(store.sectionTimes) ? store.sectionTimes : [],
      reminder: store.reminder || {},
      importConfig: stripImportConfig(store.importConfig),
      courses: Array.isArray(store.courses) ? store.courses : [],
      updatedAt: now
    }
  });

  return {
    ok: true,
    updatedAt: now
  };
};
