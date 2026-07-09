const {
  DEFAULT_TERM_START,
  DEFAULT_WEEK_OVERRIDE,
  DEFAULT_THEME,
  BUILTIN_REMINDER_TEMPLATE,
  DEFAULT_SECTION_TIMES,
  DEFAULT_REMINDER,
  DEFAULT_IMPORT,
  SAMPLE_COURSES
} = require("./defaults");
const { normalizeTheme } = require("./theme");

const STORAGE_KEY = "njit_schedule_store_v1";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function getDefaultStore() {
  return {
    termStart: DEFAULT_TERM_START,
    weekOverride: DEFAULT_WEEK_OVERRIDE,
    theme: clone(DEFAULT_THEME),
    sectionTimes: clone(DEFAULT_SECTION_TIMES),
    reminder: clone(DEFAULT_REMINDER),
    importConfig: clone(DEFAULT_IMPORT),
    courses: clone(SAMPLE_COURSES)
  };
}

function mergeStore(raw) {
  const defaults = getDefaultStore();
  const rawReminder = raw && raw.reminder ? raw.reminder : {};
  const reminder = { ...defaults.reminder, ...rawReminder };
  if (!reminder.templateId && BUILTIN_REMINDER_TEMPLATE.templateId) {
    reminder.templateId = BUILTIN_REMINDER_TEMPLATE.templateId;
  }
  return {
    ...defaults,
    ...raw,
    theme: normalizeTheme({ ...defaults.theme, ...(raw && raw.theme) }),
    reminder,
    importConfig: { ...defaults.importConfig, ...(raw && raw.importConfig) },
    sectionTimes: raw && raw.sectionTimes ? raw.sectionTimes : defaults.sectionTimes,
    courses: raw && raw.courses ? raw.courses : defaults.courses
  };
}

function getStore() {
  return mergeStore(wx.getStorageSync(STORAGE_KEY) || {});
}

function saveStore(store) {
  wx.setStorageSync(STORAGE_KEY, store);
  return store;
}

function ensureStore() {
  const store = getStore();
  saveStore(store);
  return store;
}

function updateStore(updater) {
  const store = getStore();
  const next = updater(clone(store));
  saveStore(next);
  return next;
}

function applyTheme(theme) {
  const nextTheme = normalizeTheme(theme);
  if (wx.setNavigationBarColor) {
    wx.setNavigationBarColor({
      frontColor: "#000000",
      backgroundColor: "#f7fbff"
    });
  }
  if (wx.setTabBarStyle) {
    wx.setTabBarStyle({
      color: "#667085",
      selectedColor: nextTheme.color,
      backgroundColor: "#ffffff",
      borderStyle: "white"
    });
  }
}

function resetStore() {
  const store = getDefaultStore();
  saveStore(store);
  return store;
}

module.exports = {
  STORAGE_KEY,
  getDefaultStore,
  getStore,
  saveStore,
  ensureStore,
  updateStore,
  applyTheme,
  resetStore
};
