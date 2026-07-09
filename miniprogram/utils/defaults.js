const DEFAULT_TERM_START = "2026-03-02";
const DEFAULT_WEEK_OVERRIDE = 0;

const BUILTIN_REMINDER_TEMPLATE = {
  name: "日程提醒",
  templateId: "CBlkcQ9Q4-J0BCl1OMmptKNr8W7f_rfQgrvm1nkoeAc",
  fields: {
    thing12: "课程名",
    time6: "日程时间",
    thing3: "地点",
    thing4: "备注"
  }
};

const DEFAULT_THEME = {
  name: "湖青",
  color: "#0f766e",
  soft: "#ccfbf1",
  mode: "glass"
};

const THEME_PRESETS = [
  { name: "湖青", color: "#0f766e", soft: "#ccfbf1" },
  { name: "天空蓝", color: "#2563eb", soft: "#dbeafe" },
  { name: "樱桃红", color: "#e11d48", soft: "#ffe4e6" },
  { name: "石墨灰", color: "#334155", soft: "#e2e8f0" },
  { name: "活力绿", color: "#16a34a", soft: "#dcfce7" }
];

const DEFAULT_SECTION_TIMES = [
  { section: 1, start: "08:00", end: "08:45" },
  { section: 2, start: "08:55", end: "09:40" },
  { section: 3, start: "10:00", end: "10:45" },
  { section: 4, start: "10:55", end: "11:40" },
  { section: 5, start: "14:00", end: "14:45" },
  { section: 6, start: "14:55", end: "15:40" },
  { section: 7, start: "16:00", end: "16:45" },
  { section: 8, start: "16:55", end: "17:40" },
  { section: 9, start: "18:30", end: "19:15" },
  { section: 10, start: "19:25", end: "20:10" }
];

const DEFAULT_REMINDER = {
  enabled: true,
  mode: "daily",
  dailyTime: "07:30",
  beforeMinutes: 30,
  templateId: BUILTIN_REMINDER_TEMPLATE.templateId,
  authorized: false,
  lastAuthorizedAt: "",
  lastSyncedAt: "",
  lastTestAt: ""
};

const DEFAULT_IMPORT = {
  portalUrl: "https://ehall.njit.edu.cn",
  outsidePortalUrl: "https://ehall.casb.njit.edu.cn:5443",
  username: "",
  encryptedPassword: "",
  rememberAccount: true,
  lastImportAt: ""
};

const SAMPLE_COURSES = [
  {
    id: "sample-advanced-math",
    name: "高等数学",
    teacher: "王老师",
    location: "至善楼 203",
    weekday: 1,
    startSection: 1,
    endSection: 2,
    startTime: "",
    endTime: "",
    weeks: "1-16",
    weekType: "all",
    note: "示例课程，可在编辑页删除或修改",
    color: "#0f766e",
    reminderEnabled: true,
    source: "manual"
  },
  {
    id: "sample-programming",
    name: "程序设计基础",
    teacher: "李老师",
    location: "计算中心 B401",
    weekday: 3,
    startSection: 3,
    endSection: 4,
    startTime: "",
    endTime: "",
    weeks: "1-12",
    weekType: "all",
    note: "",
    color: "#2563eb",
    reminderEnabled: true,
    source: "manual"
  },
  {
    id: "sample-english",
    name: "大学英语",
    teacher: "张老师",
    location: "文理楼 105",
    weekday: 5,
    startSection: 5,
    endSection: 6,
    startTime: "",
    endTime: "",
    weeks: "2-16",
    weekType: "even",
    note: "双周上课",
    color: "#e11d48",
    reminderEnabled: false,
    source: "manual"
  }
];

module.exports = {
  DEFAULT_TERM_START,
  DEFAULT_WEEK_OVERRIDE,
  DEFAULT_THEME,
  BUILTIN_REMINDER_TEMPLATE,
  THEME_PRESETS,
  DEFAULT_SECTION_TIMES,
  DEFAULT_REMINDER,
  DEFAULT_IMPORT,
  SAMPLE_COURSES
};
