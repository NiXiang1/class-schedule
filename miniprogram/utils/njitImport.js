const { createId } = require("./schedule");

const WEEKDAY_MAP = {
  "周一": 1,
  "星期一": 1,
  "周二": 2,
  "星期二": 2,
  "周三": 3,
  "星期三": 3,
  "周四": 4,
  "星期四": 4,
  "周五": 5,
  "星期五": 5,
  "周六": 6,
  "星期六": 6,
  "周日": 0,
  "星期日": 0,
  "星期天": 0
};

function parseWeekday(text) {
  const numberMatch = String(text).match(/(?:星期|周|xqj|weekday|day)["':：\s]*(\d)/i);
  if (numberMatch) {
    const weekday = Number(numberMatch[1]);
    return weekday >= 1 && weekday <= 7 ? (weekday === 7 ? 0 : weekday) : 1;
  }
  const key = Object.keys(WEEKDAY_MAP).find((item) => text.includes(item));
  return key ? WEEKDAY_MAP[key] : 1;
}

function parseSections(text) {
  const match = text.match(/(\d+)\s*[-~至]\s*(\d+)\s*节/) || text.match(/第?\s*(\d+)\s*节/);
  if (!match) return { startSection: 1, endSection: 2 };
  return {
    startSection: Number(match[1]),
    endSection: Number(match[2] || match[1])
  };
}

function parseWeeks(text) {
  const match = text.match(/(\d+\s*-\s*\d+|\d+(?:\s*,\s*\d+)*)\s*周/);
  return match ? match[1].replace(/\s/g, "") : "1-16";
}

function parseWeekType(text) {
  if (text.includes("单周")) return "odd";
  if (text.includes("双周")) return "even";
  return "all";
}

function decodeHtml(text) {
  return String(text || "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'");
}

function normalizeRawText(text) {
  return decodeHtml(text)
    .replace(/<\/t[dh]>/gi, "，")
    .replace(/<\/tr>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\t/g, "，")
    .replace(/[ ]{2,}/g, " ")
    .trim();
}

function findValue(object, keys) {
  const source = object || {};
  const key = Object.keys(source).find((item) => keys.includes(item));
  return key ? source[key] : "";
}

function collectObjects(value, list = []) {
  if (Array.isArray(value)) {
    value.forEach((item) => collectObjects(item, list));
  } else if (value && typeof value === "object") {
    const keys = Object.keys(value);
    const looksLikeCourse = keys.some((key) => /kcmc|course|name|课程/.test(key)) &&
      keys.some((key) => /xq|week|day|星期|周/.test(key));
    if (looksLikeCourse) list.push(value);
    keys.forEach((key) => collectObjects(value[key], list));
  }
  return list;
}

function parseJsonSchedule(text, themeColor) {
  try {
    const parsed = JSON.parse(text);
    return collectObjects(parsed)
      .map((item) => {
        const name = findValue(item, ["kcmc", "courseName", "name", "课程名称", "课程名"]);
        if (!name) return null;
        const teacher = findValue(item, ["jsxm", "teacherName", "teacher", "skjs", "教师", "老师"]);
        const location = findValue(item, ["cdmc", "roomName", "room", "location", "教室", "地点"]);
        const weekdayRaw = findValue(item, ["xqj", "weekday", "dayOfWeek", "星期", "周几"]);
        const sectionRaw = findValue(item, ["jcdm", "sections", "jc", "节次", "上课节次"]);
        const weeksRaw = findValue(item, ["zcd", "weeks", "weekRange", "周次"]);
        const line = `${name}，周${weekdayRaw}，${sectionRaw}节，${weeksRaw}周，${location}，${teacher}`;
        const sections = parseSections(line);
        return {
          id: createId(),
          name: String(name).trim(),
          teacher: String(teacher || "").trim(),
          location: String(location || "").trim(),
          weekday: parseWeekday(String(weekdayRaw || line)),
          startSection: sections.startSection,
          endSection: sections.endSection,
          startTime: "",
          endTime: "",
          weeks: parseWeeks(line),
          weekType: parseWeekType(line),
          note: "由教务原始数据导入",
          color: themeColor || "#0f766e",
          reminderEnabled: true,
          source: "import"
        };
      })
      .filter(Boolean);
  } catch (error) {
    return [];
  }
}

function parsePastedSchedule(text, themeColor) {
  const rawText = String(text || "").trim();
  const jsonCourses = parseJsonSchedule(rawText, themeColor);
  if (jsonCourses.length) return jsonCourses;

  return normalizeRawText(rawText)
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(/[，,;；|]/).map((part) => part.trim()).filter(Boolean);
      const name = parts[0] || "未命名课程";
      const sections = parseSections(line);
      return {
        id: createId(),
        name,
        teacher: parts.find((part) => part.includes("老师")) || "",
        location: parts.find((part) => /楼|室|馆|中心|实验/.test(part)) || "",
        weekday: parseWeekday(line),
        startSection: sections.startSection,
        endSection: sections.endSection,
        startTime: "",
        endTime: "",
        weeks: parseWeeks(line),
        weekType: parseWeekType(line),
        note: "由粘贴文本导入",
        color: themeColor || "#0f766e",
        reminderEnabled: true,
        source: "import"
      };
    });
}

function importFromNjitPortal() {
  return Promise.reject(new Error("自动导入需要先适配南工程门户登录后的课表页面或接口。请复制下方适配清单，按清单提供去隐私的课表页面文本、HTML片段或接口JSON。"));
}

module.exports = {
  parsePastedSchedule,
  importFromNjitPortal
};
