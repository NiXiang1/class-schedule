const { getStore } = require("../../utils/store");
const { WEEKDAY_NAMES, getCurrentWeek, isCourseInWeek, enrichCourse } = require("../../utils/schedule");

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0];
const MIN_WEEK = 1;
const MAX_WEEK = 30;

function getDateLabelForWeekday(weekday) {
  const today = new Date();
  const current = today.getDay();
  const currentAsMondayFirst = current === 0 ? 7 : current;
  const targetAsMondayFirst = weekday === 0 ? 7 : weekday;
  const date = new Date(today);
  date.setDate(today.getDate() + targetAsMondayFirst - currentAsMondayFirst);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

Page({
  data: {
    theme: {},
    currentWeek: 1,
    baseWeek: 1,
    viewWeek: 1,
    weekIndex: 0,
    weekOptions: Array.from({ length: MAX_WEEK }, (_, index) => `第 ${index + 1} 周`),
    isCurrentWeek: true,
    weekDays: [],
    sectionRows: [],
    gridCourses: [],
    gridHeight: 0
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const store = getStore();
    const baseWeek = Math.max(MIN_WEEK, Math.min(MAX_WEEK, getCurrentWeek(store.termStart, new Date(), store.weekOverride)));
    this.renderWeek(store, baseWeek, baseWeek);
  },

  renderWeek(store, viewWeek, baseWeek = this.data.baseWeek || viewWeek) {
    const sections = store.sectionTimes || [];
    const rowHeight = 136;
    const dayWidth = 89;
    const today = new Date().getDay();
    const normalizedWeek = Math.max(MIN_WEEK, Math.min(MAX_WEEK, Number(viewWeek) || baseWeek || MIN_WEEK));
    const isCurrentWeek = normalizedWeek === baseWeek;
    const weekDays = WEEKDAYS.map((weekday) => ({
      weekday,
      name: WEEKDAY_NAMES[weekday].replace("周", ""),
      date: getDateLabelForWeekday(weekday),
      today: isCurrentWeek && weekday === today
    }));
    const sectionRows = sections.map((item, index) => ({
      ...item,
      top: index * rowHeight,
      height: rowHeight
    }));
    const gridCourses = (store.courses || [])
      .filter((course) => isCourseInWeek(course, normalizedWeek))
      .sort((a, b) => a.weekday - b.weekday || a.startSection - b.startSection)
      .map((course) => enrichCourse(course, sections))
      .map((course) => {
        const dayIndex = WEEKDAYS.indexOf(course.weekday);
        const startIndex = Math.max(0, Number(course.startSection) - 1);
        const span = Math.max(1, Number(course.endSection) - Number(course.startSection) + 1);
        return {
          ...course,
          dayIndex,
          left: dayIndex * dayWidth + 4,
          top: startIndex * rowHeight + 8,
          height: span * rowHeight - 16,
          shortLocation: course.location || "地点待补",
          cardText: `${course.name}\n@${course.location || "地点待补"}\n${course.teacher || ""}`.trim()
        };
      });

    this.setData({
      theme: store.theme,
      currentWeek: normalizedWeek,
      baseWeek,
      viewWeek: normalizedWeek,
      weekIndex: normalizedWeek - 1,
      isCurrentWeek,
      weekDays,
      sectionRows,
      gridCourses,
      gridHeight: sections.length * rowHeight
    });
  },

  onWeekChange(event) {
    const nextWeek = Number(event.detail.value) + 1;
    this.renderWeek(getStore(), nextWeek, this.data.baseWeek);
  },

  backToCurrentWeek() {
    this.renderWeek(getStore(), this.data.baseWeek, this.data.baseWeek);
  },

  openCourse(event) {
    const id = event.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/course/course?id=${id}` });
  }
});
