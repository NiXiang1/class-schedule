const { getStore } = require("../../utils/store");
const { formatDate, getCurrentWeek, getTodayCourses } = require("../../utils/schedule");
const { getReminderAuthStatus } = require("../../utils/reminderStatus");

Page({
  data: {
    theme: {},
    todayText: "",
    currentWeek: 1,
    todayCourses: [],
    reminderNeedsAuth: false,
    reminderAuthText: "",
    reminderEstimateText: ""
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const store = getStore();
    const now = new Date();
    const todayCourses = getTodayCourses(store, now);
    const authStatus = getReminderAuthStatus(store, todayCourses, now);
    this.setData({
      theme: store.theme,
      todayText: formatDate(now),
      currentWeek: getCurrentWeek(store.termStart, now, store.weekOverride),
      todayCourses,
      reminderNeedsAuth: authStatus.needsAuthorization,
      reminderAuthText: authStatus.todayAuthText,
      reminderEstimateText: authStatus.estimateText
    });
  },

  goEdit() {
    wx.switchTab({ url: "/pages/edit/edit" });
  },

  goImport() {
    wx.navigateTo({ url: "/pages/import/import" });
  },

  goReminders() {
    wx.navigateTo({ url: "/pages/reminders/reminders" });
  },

  openCourse(event) {
    const id = event.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/course/course?id=${id}` });
  }
});
