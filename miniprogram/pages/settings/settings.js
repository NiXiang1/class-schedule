const { getStore, saveStore, updateStore, resetStore, applyTheme } = require("../../utils/store");
const { THEME_PRESETS } = require("../../utils/defaults");
const { callCloudFunction } = require("../../utils/cloud");
const { normalizeTheme } = require("../../utils/theme");

function formatTime(value) {
  if (!value) return "暂无";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "暂无";
  const pad = (num) => (num < 10 ? `0${num}` : `${num}`);
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

Page({
  data: {
    theme: {},
    termStart: "",
    weekOverride: 0,
    sectionTimes: [],
    themeIndex: 0,
    themeNames: THEME_PRESETS.map((item) => item.name),
    cloudSyncing: false,
    cloudRestoring: false,
    lastCloudSyncText: "暂无",
    reminderSummary: "已关闭 · 待授权 · 最近同步 暂无"
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const store = getStore();
    const themeIndex = Math.max(0, THEME_PRESETS.findIndex((item) => item.color === store.theme.color));
    const reminder = store.reminder || {};
    this.setData({
      theme: store.theme,
      termStart: store.termStart,
      weekOverride: store.weekOverride || 0,
      sectionTimes: store.sectionTimes,
      themeIndex,
      lastCloudSyncText: formatTime(store.lastCloudSyncAt),
      reminderSummary: `${reminder.enabled ? "已开启" : "已关闭"} · ${reminder.authorized ? "已授权" : "待授权"} · 最近同步 ${formatTime(reminder.lastSyncedAt)}`
    });
  },

  onThemePresetChange(event) {
    const preset = THEME_PRESETS[Number(event.detail.value)];
    this.setData({
      themeIndex: Number(event.detail.value),
      theme: normalizeTheme({ ...this.data.theme, ...preset })
    });
  },

  onThemeColorInput(event) {
    this.setData({
      theme: normalizeTheme({ ...this.data.theme, color: event.detail.value.trim() }, { preserveColorInput: true, deriveSoft: true })
    });
  },

  onTermStartChange(event) {
    this.setData({ termStart: event.detail.value });
  },

  onWeekOverrideInput(event) {
    const value = Number(event.detail.value) || 0;
    this.setData({ weekOverride: Math.max(0, Math.min(value, 30)) });
  },

  onSectionInput(event) {
    const index = Number(event.currentTarget.dataset.index);
    const key = event.currentTarget.dataset.key;
    const sectionTimes = this.data.sectionTimes.map((item, itemIndex) => (
      itemIndex === index ? { ...item, [key]: event.detail.value } : item
    ));
    this.setData({ sectionTimes });
  },

  openReminders() {
    wx.navigateTo({ url: "/pages/reminders/reminders" });
  },

  saveSettings() {
    const nextStore = updateStore((store) => {
      store.theme = normalizeTheme(this.data.theme);
      store.termStart = this.data.termStart;
      store.weekOverride = this.data.weekOverride;
      store.sectionTimes = this.data.sectionTimes;
      return store;
    });
    applyTheme(nextStore.theme);
    wx.showToast({ title: "已保存", icon: "success" });
  },

  resetAll() {
    resetStore();
    applyTheme(getStore().theme);
    wx.showToast({ title: "已恢复", icon: "success" });
    this.refresh();
  },

  syncToCloud() {
    const store = getStore();
    this.setData({ cloudSyncing: true });

    callCloudFunction("syncSchedule", { store })
      .then(() => {
        const syncedAt = new Date().toISOString();
        updateStore((current) => {
          current.lastCloudSyncAt = syncedAt;
          return current;
        });
        this.setData({ lastCloudSyncText: formatTime(syncedAt) });
        wx.showToast({ title: "已同步", icon: "success" });
      })
      .catch((error) => {
        wx.showModal({
          title: "同步失败",
          content: error.message || "请确认 syncSchedule 云函数已部署。",
          showCancel: false
        });
      })
      .finally(() => this.setData({ cloudSyncing: false }));
  },

  restoreFromCloud() {
    wx.showModal({
      title: "从云端恢复课表",
      content: "这会覆盖当前本机课表和设置，但不会恢复教务系统密码。确定继续吗？",
      success: (res) => {
        if (!res.confirm) return;
        this.doRestoreFromCloud();
      }
    });
  },

  doRestoreFromCloud() {
    this.setData({ cloudRestoring: true });

    callCloudFunction("getScheduleBackup", {})
      .then((res) => {
        const result = res && res.result ? res.result : {};
        if (!result.ok || !result.backup) {
          throw new Error(result.message || "没有找到云端课表备份");
        }

        const local = getStore();
        const backup = result.backup;
        saveStore({
          ...local,
          termStart: backup.termStart || local.termStart,
          weekOverride: backup.weekOverride || 0,
          theme: backup.theme || local.theme,
          sectionTimes: backup.sectionTimes || local.sectionTimes,
          reminder: backup.reminder || local.reminder,
          importConfig: {
            ...local.importConfig,
            ...(backup.importConfig || {}),
            encryptedPassword: local.importConfig.encryptedPassword
          },
          courses: backup.courses || local.courses,
          lastCloudSyncAt: backup.updatedAt || local.lastCloudSyncAt
        });
        applyTheme(getStore().theme);

        wx.showToast({ title: "已恢复", icon: "success" });
        this.refresh();
      })
      .catch((error) => {
        wx.showModal({
          title: "恢复失败",
          content: error.message || "请确认 getScheduleBackup 云函数已部署。",
          showCancel: false
        });
      })
      .finally(() => this.setData({ cloudRestoring: false }));
  }
});
