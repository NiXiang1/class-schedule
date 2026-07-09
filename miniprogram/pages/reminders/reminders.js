const { getStore, updateStore } = require("../../utils/store");
const { BUILTIN_REMINDER_TEMPLATE } = require("../../utils/defaults");
const { enrichCourse, getTodayCourses } = require("../../utils/schedule");
const { isCloudReady, callCloudFunction } = require("../../utils/cloud");
const { getReminderAuthStatus } = require("../../utils/reminderStatus");

const MODE_VALUES = ["daily", "perCourse"];
const MODE_OPTIONS = ["当天课程汇总", "每节课单独提醒"];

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
    reminder: {},
    courses: [],
    modeOptions: MODE_OPTIONS,
    modeIndex: 0,
    builtinTemplate: BUILTIN_REMINDER_TEMPLATE,
    hasBuiltinTemplate: Boolean(BUILTIN_REMINDER_TEMPLATE.templateId),
    cloudReady: false,
    syncStatus: "未同步",
    authorizedText: "待授权",
    lastAuthorizedText: "暂无",
    lastSyncedText: "暂无",
    lastTestText: "暂无",
    todayAuthText: "今日待补授权",
    estimateText: "授权后通常可发送 1 次提醒",
    authDetailText: "一次性订阅额度以微信实际结果为准，用完后需要再次授权。",
    syncing: false,
    testing: false,
    checkingSchedule: false
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const store = getStore();
    const reminder = store.reminder;
    const courses = store.courses.map((course) => enrichCourse(course, store.sectionTimes));
    const authStatus = getReminderAuthStatus(store, getTodayCourses(store));
    this.setData({
      theme: store.theme,
      reminder,
      courses,
      modeIndex: Math.max(0, MODE_VALUES.indexOf(reminder.mode)),
      hasBuiltinTemplate: Boolean(BUILTIN_REMINDER_TEMPLATE.templateId),
      cloudReady: isCloudReady(),
      authorizedText: reminder.authorized ? "已授权" : "待授权",
      lastAuthorizedText: formatTime(reminder.lastAuthorizedAt),
      lastSyncedText: formatTime(reminder.lastSyncedAt),
      lastTestText: formatTime(reminder.lastTestAt),
      todayAuthText: authStatus.todayAuthText,
      estimateText: authStatus.estimateText,
      authDetailText: authStatus.detailText
    });
  },

  onEnabledChange(event) {
    this.setData({ "reminder.enabled": event.detail.value });
  },

  onModeChange(event) {
    const index = Number(event.detail.value);
    this.setData({
      modeIndex: index,
      "reminder.mode": MODE_VALUES[index]
    });
  },

  onDailyTimeChange(event) {
    this.setData({ "reminder.dailyTime": event.detail.value });
  },

  onBeforeMinutesInput(event) {
    this.setData({ "reminder.beforeMinutes": Number(event.detail.value) || 30 });
  },

  onTemplateInput(event) {
    this.setData({ "reminder.templateId": event.detail.value.trim() });
  },

  requestSubscribe() {
    const templateId = this.data.reminder.templateId;
    if (!templateId) {
      wx.showToast({ title: "先填写模板 ID", icon: "none" });
      return;
    }

    wx.requestSubscribeMessage({
      tmplIds: [templateId],
      success: (res) => {
        const accepted = res[templateId] === "accept";
        const authorizedAt = accepted ? new Date().toISOString() : this.data.reminder.lastAuthorizedAt;
        this.setData({
          "reminder.authorized": accepted,
          "reminder.lastAuthorizedAt": authorizedAt,
          authorizedText: accepted ? "已授权" : "待授权",
          lastAuthorizedText: formatTime(authorizedAt),
          todayAuthText: accepted ? "今日已补授权" : this.data.todayAuthText,
          estimateText: accepted ? "预计可发送 1 次提醒" : this.data.estimateText
        });
        updateStore((store) => {
          store.reminder = {
            ...store.reminder,
            ...this.data.reminder,
            authorized: accepted,
            lastAuthorizedAt: authorizedAt
          };
          return store;
        });
        wx.showToast({ title: accepted ? "已授权" : "未授权", icon: "none" });
      },
      fail: () => wx.showToast({ title: "授权失败", icon: "none" })
    });
  },

  requestSubscribeOnce() {
    const templateId = this.data.reminder.templateId;
    if (!templateId) {
      wx.showToast({ title: "先填写模板 ID", icon: "none" });
      return Promise.reject(new Error("先填写模板 ID"));
    }

    return new Promise((resolve, reject) => {
      wx.requestSubscribeMessage({
        tmplIds: [templateId],
        success: (res) => {
          const accepted = res[templateId] === "accept";
          const authorizedAt = accepted ? new Date().toISOString() : this.data.reminder.lastAuthorizedAt;
          this.setData({
            "reminder.authorized": accepted,
            "reminder.lastAuthorizedAt": authorizedAt,
            authorizedText: accepted ? "已授权" : "待授权",
            lastAuthorizedText: formatTime(authorizedAt),
            todayAuthText: accepted ? "今日已补授权" : this.data.todayAuthText,
            estimateText: accepted ? "预计可发送 1 次提醒" : this.data.estimateText
          });
          updateStore((store) => {
            store.reminder = {
              ...store.reminder,
              ...this.data.reminder,
              authorized: accepted,
              lastAuthorizedAt: authorizedAt
            };
            return store;
          });
          if (accepted) {
            resolve();
          } else {
            reject(new Error("你这次没有授权订阅消息"));
          }
        },
        fail: () => reject(new Error("授权失败"))
      });
    });
  },

  saveReminder() {
    const reminder = this.data.reminder;
    const store = getStore();
    const nextStore = updateStore((current) => {
      current.reminder = { ...current.reminder, ...reminder };
      return current;
    });

    if (!reminder.enabled) {
      this.setData({ syncStatus: "已保存到本机" });
      wx.showToast({ title: "已保存", icon: "success" });
      return;
    }

    this.syncToCloud(nextStore.reminder, { ...store, reminder: nextStore.reminder });
  },

  syncToCloud(reminder, store) {
    if (!reminder.templateId) {
      this.setData({ syncStatus: "缺少模板 ID" });
      wx.showToast({ title: "先填写模板 ID", icon: "none" });
      return;
    }

    if (!reminder.authorized) {
      this.setData({ syncStatus: "待授权订阅消息" });
      wx.showToast({ title: "先授权订阅消息", icon: "none" });
      return;
    }

    this.setData({ syncing: true, syncStatus: "同步中" });

    callCloudFunction("syncReminders", {
      reminder,
      termStart: store.termStart,
      weekOverride: store.weekOverride || 0,
      sectionTimes: store.sectionTimes,
      courses: store.courses
    })
      .then(() => {
        const syncedAt = new Date().toISOString();
        this.setData({
          syncStatus: "已同步到云端",
          "reminder.lastSyncedAt": syncedAt,
          lastSyncedText: formatTime(syncedAt)
        });
        updateStore((store) => {
          store.reminder = { ...store.reminder, lastSyncedAt: syncedAt };
          return store;
        });
        wx.showToast({ title: "已同步", icon: "success" });
      })
      .catch((error) => {
        this.setData({ syncStatus: error.message || "同步失败" });
        wx.showModal({
          title: "还差一步配置",
          content: error.message || "请先开通云开发并填写云环境 ID。",
          showCancel: false
        });
      })
      .finally(() => this.setData({ syncing: false }));
  },

  sendTestReminder() {
    const reminder = this.data.reminder;
    const store = getStore();
    this.setData({ testing: true });

    this.requestSubscribeOnce()
      .then(() => {
        const latestStore = getStore();
        return callCloudFunction("syncReminders", {
          reminder: { ...latestStore.reminder, authorized: true },
          termStart: latestStore.termStart,
          weekOverride: latestStore.weekOverride || 0,
          sectionTimes: latestStore.sectionTimes,
          courses: latestStore.courses
        });
      })
      .then(() => callCloudFunction("sendCourseReminders", {
        test: true,
        reminder: { ...getStore().reminder, authorized: true },
        termStart: store.termStart,
        weekOverride: store.weekOverride || 0,
        sectionTimes: store.sectionTimes,
        courses: store.courses
      }))
      .then((res) => {
        const result = res && res.result ? res.result : {};
        if (result.sent) {
          const testedAt = new Date().toISOString();
          this.setData({
            "reminder.lastTestAt": testedAt,
            lastTestText: formatTime(testedAt)
          });
          updateStore((store) => {
            store.reminder = { ...store.reminder, lastTestAt: testedAt };
            return store;
          });
          wx.showModal({
            title: "测试提醒已发送",
            content: "请查看你的微信服务通知。",
            showCancel: false
          });
        } else {
          const failed = result.results && result.results.find((item) => item.ok === false);
          wx.showModal({
            title: "没有发送成功",
            content: (failed && failed.message) || result.message || "请确认模板 ID、订阅授权和云函数是否配置正确。",
            showCancel: false
          });
        }
      })
      .catch((error) => {
        wx.showModal({
          title: "测试失败",
          content: error.message || "请稍后再试。",
          showCancel: false
        });
      })
      .finally(() => this.setData({ testing: false }));
  },

  runScheduleCheck() {
    const store = getStore();
    this.setData({ checkingSchedule: true });

    callCloudFunction("syncReminders", {
      reminder: store.reminder,
      termStart: store.termStart,
      weekOverride: store.weekOverride || 0,
      sectionTimes: store.sectionTimes,
      courses: store.courses
    })
      .then(() => callCloudFunction("sendCourseReminders", {
        dryRun: true
      }))
      .then((res) => {
        const result = res && res.result ? res.result : {};
        const count = result.results ? result.results.length : 0;
        wx.showModal({
          title: "模拟检查完成",
          content: count ? `当前时间会命中 ${count} 条提醒，已写入日志。` : "当前时间不会发送提醒，已写入检查结果。",
          showCancel: false
        });
      })
      .catch((error) => {
        wx.showModal({
          title: "检查失败",
          content: error.message || "请稍后再试。",
          showCancel: false
        });
      })
      .finally(() => this.setData({ checkingSchedule: false }));
  },

  goLogs() {
    wx.navigateTo({ url: "/pages/logs/logs" });
  },

  onCourseReminderChange(event) {
    const id = event.currentTarget.dataset.id;
    const checked = event.detail.value;
    updateStore((store) => {
      store.courses = store.courses.map((course) => (
        course.id === id ? { ...course, reminderEnabled: checked } : course
      ));
      return store;
    });
    this.refresh();
  }
});
