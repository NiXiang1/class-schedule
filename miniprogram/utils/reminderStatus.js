function pad(num) {
  return num < 10 ? `0${num}` : `${num}`;
}

function dateKey(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function isAuthorizedToday(reminder, now = new Date()) {
  if (!reminder || !reminder.lastAuthorizedAt) return false;
  return dateKey(reminder.lastAuthorizedAt) === dateKey(now);
}

function getReminderAuthStatus(store, todayCourses = [], now = new Date()) {
  const reminder = store.reminder || {};
  const enabledCourseCount = todayCourses.filter((course) => course.reminderEnabled !== false).length;
  const authorizedToday = isAuthorizedToday(reminder, now);
  const shouldRemindToday = Boolean(reminder.enabled && reminder.templateId && enabledCourseCount);

  return {
    authorizedToday,
    shouldRemindToday,
    needsAuthorization: shouldRemindToday && !authorizedToday,
    todayAuthText: authorizedToday ? "今日已补授权" : "今日待补授权",
    estimateText: authorizedToday ? "预计可发送 1 次提醒" : "授权后通常可发送 1 次提醒",
    detailText: "一次性订阅额度以微信实际结果为准，用完后需要再次授权。"
  };
}

module.exports = {
  dateKey,
  isAuthorizedToday,
  getReminderAuthStatus
};
