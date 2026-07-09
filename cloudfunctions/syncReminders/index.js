const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const db = cloud.database();
  const reminder = event.reminder || {};
  const courses = Array.isArray(event.courses) ? event.courses : [];
  const sectionTimes = Array.isArray(event.sectionTimes) ? event.sectionTimes : [];

  await db.collection("reminder_settings").doc(wxContext.OPENID).set({
    data: {
      openid: wxContext.OPENID,
      reminder,
      termStart: event.termStart || "",
      weekOverride: Number(event.weekOverride) || 0,
      sectionTimes,
      courses: courses.map((course) => ({
        id: course.id,
        name: course.name,
        teacher: course.teacher,
        location: course.location,
        weekday: course.weekday,
        startSection: course.startSection,
        endSection: course.endSection,
        startTime: course.startTime,
        endTime: course.endTime,
        weeks: course.weeks,
        weekType: course.weekType,
        reminderEnabled: course.reminderEnabled
      })),
      updatedAt: db.serverDate()
    }
  });

  return {
    ok: true,
    openid: wxContext.OPENID
  };
};
