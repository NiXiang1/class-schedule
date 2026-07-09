const { getStore, updateStore } = require("../../utils/store");
const { WEEKDAY_NAMES, createId, enrichCourse, findCourseConflicts, formatConflict } = require("../../utils/schedule");

const EDIT_COURSE_KEY = "njit_edit_course_id";

const WEEKDAY_VALUES = [1, 2, 3, 4, 5, 6, 0];
const WEEK_TYPE_VALUES = ["all", "odd", "even"];
const WEEK_TYPE_OPTIONS = ["每周", "单周", "双周"];

function emptyForm(themeColor) {
  return {
    id: "",
    name: "",
    teacher: "",
    location: "",
    weekday: 1,
    startSection: 1,
    endSection: 2,
    startTime: "",
    endTime: "",
    weeks: "1-16",
    weekType: "all",
    note: "",
    color: themeColor || "#0f766e",
    reminderEnabled: true,
    source: "manual"
  };
}

Page({
  data: {
    theme: {},
    courses: [],
    form: emptyForm(),
    weekdayOptions: ["周一", "周二", "周三", "周四", "周五", "周六", "周日"],
    weekdayIndex: 0,
    weekTypeOptions: WEEK_TYPE_OPTIONS,
    weekTypeIndex: 0
  },

  onShow() {
    const editId = wx.getStorageSync(EDIT_COURSE_KEY);
    if (editId) {
      wx.removeStorageSync(EDIT_COURSE_KEY);
      this.refresh();
      this.loadCourseToForm(editId);
      return;
    }
    this.refresh();
  },

  refresh(keepForm) {
    const store = getStore();
    const form = keepForm ? this.data.form : emptyForm(store.theme.color);
    this.setData({
      theme: store.theme,
      courses: store.courses.map((course) => enrichCourse(course, store.sectionTimes)),
      form,
      weekdayIndex: Math.max(0, WEEKDAY_VALUES.indexOf(form.weekday)),
      weekTypeIndex: Math.max(0, WEEK_TYPE_VALUES.indexOf(form.weekType))
    });
  },

  onInput(event) {
    const key = event.currentTarget.dataset.key;
    this.setData({ [`form.${key}`]: event.detail.value });
  },

  onNumberInput(event) {
    const key = event.currentTarget.dataset.key;
    this.setData({ [`form.${key}`]: Number(event.detail.value) || 1 });
  },

  onWeekdayChange(event) {
    const index = Number(event.detail.value);
    this.setData({
      weekdayIndex: index,
      "form.weekday": WEEKDAY_VALUES[index]
    });
  },

  onWeekTypeChange(event) {
    const index = Number(event.detail.value);
    this.setData({
      weekTypeIndex: index,
      "form.weekType": WEEK_TYPE_VALUES[index]
    });
  },

  onReminderChange(event) {
    this.setData({ "form.reminderEnabled": event.detail.value });
  },

  selectCourse(event) {
    const id = event.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/course/course?id=${id}` });
  },

  loadCourseToForm(id) {
    const store = getStore();
    const course = store.courses.find((item) => item.id === id);
    if (!course) return;
    this.setData({
      form: { ...course },
      weekdayIndex: Math.max(0, WEEKDAY_VALUES.indexOf(course.weekday)),
      weekTypeIndex: Math.max(0, WEEK_TYPE_VALUES.indexOf(course.weekType))
    });
    wx.pageScrollTo({ scrollTop: 0, duration: 240 });
  },

  saveCourse() {
    const form = {
      ...this.data.form,
      name: this.data.form.name.trim(),
      teacher: this.data.form.teacher.trim(),
      location: this.data.form.location.trim(),
      weeks: this.data.form.weeks.trim(),
      color: this.data.form.color.trim() || this.data.theme.color
    };

    if (!form.name) {
      wx.showToast({ title: "请填写课程名", icon: "none" });
      return;
    }

    const store = getStore();
    const conflicts = findCourseConflicts(form, store.courses);
    if (conflicts.length) {
      wx.showModal({
        title: "发现课程冲突",
        content: `${formatConflict(form, conflicts[0], store.sectionTimes)}${conflicts.length > 1 ? ` 等 ${conflicts.length} 处冲突` : ""}。仍然保存吗？`,
        cancelText: "先检查",
        confirmText: "仍保存",
        success: (res) => {
          if (res.confirm) this.commitCourse(form);
        }
      });
      return;
    }

    this.commitCourse(form);
  },

  commitCourse(form) {
    updateStore((store) => {
      if (form.id) {
        store.courses = store.courses.map((course) => (course.id === form.id ? form : course));
      } else {
        store.courses.unshift({ ...form, id: createId(), source: "manual" });
      }
      return store;
    });

    wx.showToast({ title: "已保存", icon: "success" });
    this.refresh();
  },

  deleteCourse() {
    const id = this.data.form.id;
    if (!id) return;
    updateStore((store) => {
      store.courses = store.courses.filter((course) => course.id !== id);
      return store;
    });
    wx.showToast({ title: "已删除", icon: "success" });
    this.refresh();
  },

  newCourse() {
    this.refresh();
  }
});
