const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const CHINA_TIME_OFFSET_MS = 8 * 60 * 60 * 1000;

function getChinaTimeParts(date) {
  const shifted = new Date(date.getTime() + CHINA_TIME_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  return {
    year,
    month,
    day,
    weekday: shifted.getUTCDay(),
    hours: shifted.getUTCHours(),
    minutes: shifted.getUTCMinutes(),
    todayKey: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    dayStartTime: Date.UTC(year, month - 1, day) - CHINA_TIME_OFFSET_MS
  };
}

function getCurrentWeek(termStart, chinaTime, weekOverride = 0) {
  const manualWeek = Number(weekOverride);
  if (Number.isFinite(manualWeek) && manualWeek > 0) return manualWeek;
  if (!termStart) return 1;
  const start = new Date(`${termStart}T00:00:00+08:00`);
  const diff = chinaTime.dayStartTime - start.getTime();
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
        const range = part.split("-").map((item) => Number(item.trim()));
        for (let week = range[0]; week <= range[1]; week += 1) values.push(week);
      } else {
        values.push(Number(part));
      }
    });
  return values.filter(Number.isFinite);
}

function isCourseInWeek(course, week) {
  const weeks = parseWeekNumbers(course.weeks);
  if (weeks.length && !weeks.includes(week)) return false;
  if (course.weekType === "odd") return week % 2 === 1;
  if (course.weekType === "even") return week % 2 === 0;
  return true;
}

function getDisplayTime(course, sectionTimes) {
  if (course.startTime && course.endTime) return `${course.startTime}-${course.endTime}`;
  const start = sectionTimes.find((item) => item.section === Number(course.startSection));
  const end = sectionTimes.find((item) => item.section === Number(course.endSection));
  return `${start ? start.start : ""}-${end ? end.end : ""}`;
}

function minutesOfDay(value) {
  const match = String(value || "").match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return 0;
  return Number(match[1]) * 60 + Number(match[2]);
}

function truncate(value, maxLength) {
  const text = String(value || "");
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

function buildCourseName(courses) {
  if (!courses || !courses.length) return "今日课程";
  if (courses.length === 1) return courses[0].name || "上课提醒";
  return truncate(courses.map((course) => course.name).join("、"), 20);
}

function buildLocation(courses) {
  if (!courses || !courses.length) return "查看课表";
  const locations = Array.from(new Set(courses.map((course) => course.location).filter(Boolean)));
  return truncate(locations.join("、") || "查看课表", 20);
}

function buildRemark(courses, mode) {
  if (!courses || !courses.length) return "今天没有课程";
  if (mode === "perCourse") {
    const course = courses[0];
    return truncate(`${course.teacher || "老师待定"} ${course.startSection}-${course.endSection}节`, 20);
  }
  return truncate(`今天共 ${courses.length} 门课，打开查看详情`, 20);
}

function buildReminderTime(todayKey, value) {
  const time = String(value || "07:30").split("-")[0];
  return `${todayKey} ${time}`;
}

function buildLogData(item, reminder, message, todayKey, status, extra = {}) {
  const courses = message.courses || [];
  return {
    openid: item.openid,
    sendKey: `${item.openid}-${todayKey}-${reminder.mode}-${message.remindAt}-${courses.map((course) => course.id).join("_")}${message.test ? "-test" : ""}`,
    status,
    mode: reminder.mode || "daily",
    test: Boolean(message.test),
    dryRun: Boolean(message.dryRun),
    title: message.title || "课程提醒",
    courseName: buildCourseName(courses),
    remindAt: buildReminderTime(todayKey, message.remindAt || reminder.dailyTime),
    location: buildLocation(courses),
    remark: buildRemark(courses, reminder.mode),
    courseCount: courses.length,
    ...extra
  };
}

async function sendMessage(db, item, reminder, message, todayKey) {
  const logData = {
    ...buildLogData(item, reminder, message, todayKey, message.dryRun ? "dry_run" : "sent"),
    createdAt: db.serverDate()
  };
  const sendKey = logData.sendKey;

  if (message.dryRun) {
    await db.collection("reminder_logs").add({ data: logData });
    return { dryRun: true, sent: false };
  }

  if (!message.test) {
    const existed = await db.collection("reminder_logs").where({ sendKey }).count();
    if (existed.total) return { skipped: true };
  }

  await cloud.openapi.subscribeMessage.send({
    touser: item.openid,
    templateId: reminder.templateId,
    page: "pages/today/today",
    data: {
      thing1: { value: buildCourseName(message.courses) },
      thing12: { value: buildCourseName(message.courses) },
      time2: { value: buildReminderTime(todayKey, message.remindAt || reminder.dailyTime) },
      time6: { value: buildReminderTime(todayKey, message.remindAt || reminder.dailyTime) },
      thing3: { value: buildLocation(message.courses) },
      thing4: { value: buildRemark(message.courses, reminder.mode) }
    }
  });

  await db.collection("reminder_logs").add({
    data: logData
  });

  return { sent: true };
}

function getRunDate(event) {
  if (!event.now) return new Date();
  const date = new Date(event.now);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

exports.main = async (event = {}) => {
  const db = cloud.database();
  const wxContext = cloud.getWXContext();
  const now = getRunDate(event);
  const chinaTime = getChinaTimeParts(now);
  const todayKey = chinaTime.todayKey;
  const currentMinutes = chinaTime.hours * 60 + chinaTime.minutes;
  const manualUserOnly = event.test || event.dryRun || event.manual;
  let settings = event.test && Array.isArray(event.courses)
    ? {
      data: [{
        openid: wxContext.OPENID,
        reminder: event.reminder || {},
        termStart: event.termStart || "",
        weekOverride: Number(event.weekOverride) || 0,
        sectionTimes: Array.isArray(event.sectionTimes) ? event.sectionTimes : [],
        courses: event.courses
      }]
    }
    : await db.collection("reminder_settings").where({
      "reminder.enabled": true,
      "reminder.authorized": true
    }).get();

  if (manualUserOnly && !Array.isArray(event.courses)) {
    settings = await db.collection("reminder_settings").where({ openid: wxContext.OPENID }).get();
  }

  const results = [];

  for (const item of settings.data) {
    const reminder = item.reminder || {};
    if (!reminder.templateId) continue;

    const week = getCurrentWeek(item.termStart, chinaTime, item.weekOverride);
    const weekday = chinaTime.weekday;
    const todayCourses = (item.courses || [])
      .filter((course) => course.reminderEnabled !== false)
      .filter((course) => course.weekday === weekday && isCourseInWeek(course, week))
      .sort((a, b) => a.startSection - b.startSection)
      .map((course) => ({
        ...course,
        displayTime: getDisplayTime(course, item.sectionTimes || [])
      }));

    const enabledCourses = (item.courses || [])
      .filter((course) => course.reminderEnabled !== false)
      .sort((a, b) => a.weekday - b.weekday || a.startSection - b.startSection)
      .map((course) => ({
        ...course,
        displayTime: getDisplayTime(course, item.sectionTimes || [])
      }));

    if (!todayCourses.length && !event.test && !event.dryRun) continue;

    let messages = [];
    if (event.test) {
      const course = todayCourses[0] || enabledCourses[0];
      if (!course) {
        return { ok: false, sent: false, message: "没有可测试的课程，请先添加课程并开启单课提醒。" };
      }
      messages = [{
        title: "测试提醒",
        courses: [course],
        remindAt: (course.displayTime || reminder.dailyTime || "07:30").split("-")[0],
        test: true
      }];
    } else if (event.dryRun) {
      if (reminder.mode === "perCourse") {
        messages = todayCourses
          .filter((course) => {
            const start = minutesOfDay((course.displayTime || "").split("-")[0]);
            return Math.abs(start - Number(reminder.beforeMinutes || 30) - currentMinutes) <= 5;
          })
          .map((course) => ({
            title: "模拟课前提醒",
            courses: [course],
            remindAt: (course.displayTime || "").split("-")[0],
            dryRun: true
          }));
      } else if (Math.abs(minutesOfDay(reminder.dailyTime || "07:30") - currentMinutes) <= 5) {
        messages = [{
          title: "模拟今日课程提醒",
          courses: todayCourses,
          remindAt: reminder.dailyTime || "07:30",
          dryRun: true
        }];
      }
    } else if (reminder.mode === "perCourse") {
      messages = todayCourses
        .filter((course) => {
          const start = minutesOfDay((course.displayTime || "").split("-")[0]);
          return Math.abs(start - Number(reminder.beforeMinutes || 30) - currentMinutes) <= 5;
        })
        .map((course) => ({
          title: "上课提醒",
          courses: [course],
          remindAt: (course.displayTime || "").split("-")[0]
        }));
    } else if (Math.abs(minutesOfDay(reminder.dailyTime || "07:30") - currentMinutes) <= 5) {
      messages = [{
        title: "今日课程提醒",
        courses: todayCourses,
        remindAt: reminder.dailyTime || "07:30"
      }];
    }

    if (event.dryRun && !messages.length) {
      await db.collection("reminder_logs").add({
        data: {
          openid: item.openid,
          sendKey: `${item.openid}-${todayKey}-dry-run-no-match-${now.getTime()}`,
          status: "dry_run",
          mode: reminder.mode || "daily",
          test: false,
          dryRun: true,
          title: "模拟定时检查",
          courseName: "当前无命中提醒",
          remindAt: buildReminderTime(todayKey, reminder.dailyTime || "07:30"),
          location: "无需发送",
          remark: reminder.mode === "perCourse" ? "当前时间未到课前提醒窗口" : "当前时间未到汇总提醒时间",
          courseCount: 0,
          createdAt: db.serverDate()
        }
      });
      results.push({ openid: item.openid, ok: true, dryRun: true, matched: false });
      continue;
    }

    for (const message of messages) {
      try {
        const result = await sendMessage(db, item, reminder, message, todayKey);
        results.push({ openid: item.openid, ok: true, ...result });
      } catch (error) {
        await db.collection("reminder_logs").add({
          data: {
            ...buildLogData(item, reminder, message, todayKey, "failed", {
              errorMessage: error.message
            }),
            createdAt: db.serverDate()
          }
        });
        results.push({ openid: item.openid, ok: false, message: error.message });
      }
    }
  }

  const sent = results.some((item) => item.sent);
  const failed = results.find((item) => item.ok === false);
  return {
    ok: true,
    sent,
    dryRun: Boolean(event.dryRun),
    message: sent ? "已发送" : (failed ? failed.message : (event.dryRun ? "模拟完成：当前时间没有符合发送条件的提醒。" : (event.test ? "没有找到可测试课程。" : "没有符合当前时间的提醒"))),
    results
  };
};
