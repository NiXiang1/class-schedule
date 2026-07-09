const WEEKDAY_NAMES = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

function pad(num) {
  return num < 10 ? `0${num}` : `${num}`;
}

function formatDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function getCurrentWeek(termStart, now = new Date(), weekOverride = 0) {
  const manualWeek = Number(weekOverride);
  if (Number.isFinite(manualWeek) && manualWeek > 0) return manualWeek;
  const start = new Date(`${termStart}T00:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = today.getTime() - start.getTime();
  if (diff < 0) return 1;
  return Math.floor(diff / (7 * 24 * 60 * 60 * 1000)) + 1;
}

function parseWeekNumbers(weeks) {
  if (!weeks) return [];
  const values = [];
  String(weeks)
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .forEach((part) => {
      if (part.includes("-")) {
        const [start, end] = part.split("-").map((item) => Number(item.trim()));
        if (Number.isFinite(start) && Number.isFinite(end)) {
          for (let week = start; week <= end; week += 1) values.push(week);
        }
      } else {
        const week = Number(part);
        if (Number.isFinite(week)) values.push(week);
      }
    });
  return Array.from(new Set(values)).sort((a, b) => a - b);
}

function isCourseInWeek(course, week) {
  const weekNumbers = parseWeekNumbers(course.weeks);
  const inRange = weekNumbers.length ? weekNumbers.includes(week) : true;
  if (!inRange) return false;
  if (course.weekType === "odd") return week % 2 === 1;
  if (course.weekType === "even") return week % 2 === 0;
  return true;
}

function doWeekTypesOverlap(left, right) {
  const leftType = left.weekType || "all";
  const rightType = right.weekType || "all";
  if (leftType === "all" || rightType === "all") return true;
  return leftType === rightType;
}

function doWeekNumbersOverlap(left, right) {
  const leftWeeks = parseWeekNumbers(left.weeks);
  const rightWeeks = parseWeekNumbers(right.weeks);
  if (!leftWeeks.length || !rightWeeks.length) return true;
  return leftWeeks.some((week) => rightWeeks.includes(week));
}

function doSectionsOverlap(left, right) {
  const leftStart = Number(left.startSection);
  const leftEnd = Number(left.endSection);
  const rightStart = Number(right.startSection);
  const rightEnd = Number(right.endSection);
  if (![leftStart, leftEnd, rightStart, rightEnd].every(Number.isFinite)) return false;
  return leftStart <= rightEnd && rightStart <= leftEnd;
}

function isCourseConflict(left, right) {
  if (!left || !right) return false;
  if (left.id && right.id && left.id === right.id) return false;
  if (Number(left.weekday) !== Number(right.weekday)) return false;
  return doSectionsOverlap(left, right) && doWeekNumbersOverlap(left, right) && doWeekTypesOverlap(left, right);
}

function findCourseConflicts(course, courses) {
  return (courses || []).filter((item) => isCourseConflict(course, item));
}

function findBatchCourseConflicts(incomingCourses, existingCourses) {
  const conflicts = [];
  const combined = [...(existingCourses || [])];
  (incomingCourses || []).forEach((course) => {
    const matched = findCourseConflicts(course, combined);
    if (matched.length) {
      conflicts.push({ course, conflicts: matched });
    }
    combined.push(course);
  });
  return conflicts;
}

function formatConflict(course, conflict, sectionTimes) {
  const left = enrichCourse(course, sectionTimes || []);
  const right = enrichCourse(conflict, sectionTimes || []);
  return `${left.weekdayName} ${left.displaySections}：${left.name} 和 ${right.name}`;
}

function getSectionTime(sectionTimes, startSection, endSection) {
  const start = sectionTimes.find((item) => item.section === Number(startSection));
  const end = sectionTimes.find((item) => item.section === Number(endSection));
  return {
    start: start ? start.start : "",
    end: end ? end.end : ""
  };
}

function enrichCourse(course, sectionTimes) {
  const sectionTime = getSectionTime(sectionTimes, course.startSection, course.endSection);
  return {
    ...course,
    weekdayName: WEEKDAY_NAMES[course.weekday],
    displaySections: `${course.startSection}-${course.endSection}节`,
    displayTime: course.startTime && course.endTime ? `${course.startTime}-${course.endTime}` : `${sectionTime.start}-${sectionTime.end}`,
    displayWeekType: course.weekType === "odd" ? "单周" : course.weekType === "even" ? "双周" : "每周"
  };
}

function getTodayCourses(store, now = new Date()) {
  const week = getCurrentWeek(store.termStart, now, store.weekOverride);
  const weekday = now.getDay();
  return store.courses
    .filter((course) => course.weekday === weekday && isCourseInWeek(course, week))
    .sort((a, b) => a.startSection - b.startSection)
    .map((course) => enrichCourse(course, store.sectionTimes));
}

function getWeekCourses(store) {
  const week = getCurrentWeek(store.termStart, new Date(), store.weekOverride);
  return [1, 2, 3, 4, 5, 6, 0].map((weekday) => ({
    weekday,
    name: WEEKDAY_NAMES[weekday],
    courses: store.courses
      .filter((course) => course.weekday === weekday && isCourseInWeek(course, week))
      .sort((a, b) => a.startSection - b.startSection)
      .map((course) => enrichCourse(course, store.sectionTimes))
  }));
}

function createId() {
  return `course-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

module.exports = {
  WEEKDAY_NAMES,
  formatDate,
  getCurrentWeek,
  parseWeekNumbers,
  isCourseInWeek,
  findCourseConflicts,
  findBatchCourseConflicts,
  formatConflict,
  enrichCourse,
  getTodayCourses,
  getWeekCourses,
  createId
};
