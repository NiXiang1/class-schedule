const { getStore, updateStore } = require("../../utils/store");
const { enrichCourse, findCourseConflicts, formatConflict } = require("../../utils/schedule");

const EDIT_COURSE_KEY = "njit_edit_course_id";

Page({
  data: {
    theme: {},
    course: null,
    conflictTexts: []
  },

  onLoad(options) {
    this.courseId = options.id || "";
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const store = getStore();
    const rawCourse = store.courses.find((item) => item.id === this.courseId);
    if (!rawCourse) {
      wx.showToast({ title: "课程不存在", icon: "none" });
      setTimeout(() => wx.navigateBack(), 600);
      return;
    }
    const conflicts = findCourseConflicts(rawCourse, store.courses);
    this.setData({
      theme: store.theme,
      course: enrichCourse(rawCourse, store.sectionTimes),
      conflictTexts: conflicts.map((item) => formatConflict(rawCourse, item, store.sectionTimes))
    });
  },

  editCourse() {
    wx.setStorageSync(EDIT_COURSE_KEY, this.courseId);
    wx.switchTab({ url: "/pages/edit/edit" });
  },

  deleteCourse() {
    wx.showModal({
      title: "删除课程",
      content: "删除后今日课程、周课表和提醒设置都会同步更新。",
      confirmText: "删除",
      confirmColor: "#b42318",
      success: (res) => {
        if (!res.confirm) return;
        updateStore((store) => {
          store.courses = store.courses.filter((course) => course.id !== this.courseId);
          return store;
        });
        wx.showToast({ title: "已删除", icon: "success" });
        setTimeout(() => wx.navigateBack(), 500);
      }
    });
  }
});
