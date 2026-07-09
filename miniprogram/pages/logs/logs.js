const { getStore } = require("../../utils/store");
const { callCloudFunction } = require("../../utils/cloud");

function formatTime(value) {
  if (!value) return "暂无";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "暂无";
  const pad = (num) => (num < 10 ? `0${num}` : `${num}`);
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function normalizeLog(log) {
  const statusMap = {
    sent: "已发送",
    failed: "发送失败",
    dry_run: "模拟检查"
  };
  const fallbackStatus = log.test ? "sent" : (log.dryRun ? "dry_run" : "");
  const status = log.status || fallbackStatus;
  return {
    ...log,
    courseName: log.courseName || "课程提醒",
    location: log.location || "暂无",
    remark: log.remark || "暂无",
    remindAt: log.remindAt || "暂无",
    statusText: statusMap[status] || status || "未知",
    statusClass: status === "failed" ? "failed" : (status === "dry_run" ? "dry-run" : ""),
    typeText: log.test ? "测试" : (log.dryRun ? "模拟" : "正式"),
    createdText: formatTime(log.createdAt || log.sentAt)
  };
}

Page({
  data: {
    theme: {},
    logs: [],
    loading: false
  },

  onShow() {
    const store = getStore();
    this.setData({ theme: store.theme });
    this.loadLogs();
  },

  loadLogs() {
    this.setData({ loading: true });
    callCloudFunction("getReminderLogs", { limit: 30 })
      .then((res) => {
        const result = res && res.result ? res.result : {};
        this.setData({
          logs: (result.logs || []).map(normalizeLog)
        });
      })
      .catch((error) => {
        wx.showModal({
          title: "读取失败",
          content: error.message || "请确认 getReminderLogs 云函数已部署。",
          showCancel: false
        });
      })
      .finally(() => this.setData({ loading: false }));
  }
});
