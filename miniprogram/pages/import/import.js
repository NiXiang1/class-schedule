const { getStore, updateStore } = require("../../utils/store");
const { encryptLocal, decryptLocal } = require("../../utils/crypto");
const { parsePastedSchedule, importFromNjitPortal } = require("../../utils/njitImport");
const { enrichCourse, findBatchCourseConflicts, formatConflict } = require("../../utils/schedule");

function courseKey(course) {
  return [
    String(course.name || "").trim(),
    course.weekday,
    course.startSection,
    course.endSection,
    String(course.weeks || "").trim(),
    course.weekType || "all"
  ].join("|");
}

function cleanCourse(course) {
  const {
    weekdayName,
    displaySections,
    displayTime,
    displayWeekType,
    ...rest
  } = course;
  return rest;
}

Page({
  data: {
    theme: {},
    importConfig: {},
    password: "",
    pasteText: "",
    loading: false,
    previewCourses: [],
    previewConflictTexts: [],
    importMode: "merge",
    importModeOptions: ["合并去重", "覆盖旧导入", "直接追加"],
    importModeIndex: 0,
    importSummary: ""
  },

  onShow() {
    const store = getStore();
    this.setData({
      theme: store.theme,
      importConfig: store.importConfig,
      password: decryptLocal(store.importConfig.encryptedPassword)
    });
  },

  onConfigInput(event) {
    const key = event.currentTarget.dataset.key;
    this.setData({ [`importConfig.${key}`]: event.detail.value });
  },

  onPasswordInput(event) {
    this.setData({ password: event.detail.value });
  },

  onRememberChange(event) {
    this.setData({ "importConfig.rememberAccount": event.detail.value });
  },

  onPasteInput(event) {
    this.setData({
      pasteText: event.detail.value,
      previewCourses: [],
      previewConflictTexts: [],
      importSummary: ""
    });
  },

  onImportModeChange(event) {
    const index = Number(event.detail.value);
    const values = ["merge", "replace", "append"];
    const mode = values[index] || "merge";
    const store = getStore();
    this.setData({
      importModeIndex: index,
      importMode: mode,
      previewConflictTexts: this.getImportConflictTexts(this.data.previewCourses, mode, store)
    });
    this.updateImportSummary(this.data.previewCourses, mode);
  },

  copyAdapterChecklist() {
    const content = [
      "南工程课表自动导入适配资料（请去掉姓名、学号、账号、密码）：",
      "1. 登录 https://ehall.njit.edu.cn 后，进入课表页面的路径或页面标题。",
      "2. 课表页面复制出来的原始文字，保留课程名、周几、节次、周次、地点、老师。",
      "3. 如果会用浏览器开发者工具：Network 里课表接口的 URL、请求方式、返回 JSON 示例。",
      "4. 如果不能抓接口：课表表格 HTML 片段或去隐私截图。",
      "5. 说明登录时是否出现验证码、短信、人机验证、VPN 或统一身份认证跳转。"
    ].join("\n");
    wx.setClipboardData({
      data: content,
      success: () => wx.showToast({ title: "清单已复制", icon: "success" })
    });
  },

  saveAccount() {
    const importConfig = {
      ...this.data.importConfig,
      encryptedPassword: this.data.importConfig.rememberAccount ? encryptLocal(this.data.password) : ""
    };
    updateStore((store) => {
      store.importConfig = importConfig;
      return store;
    });
    wx.showToast({ title: "已保存", icon: "success" });
  },

  importPortal() {
    this.saveAccount();
    this.setData({ loading: true });
    importFromNjitPortal({
      username: this.data.importConfig.username,
      password: this.data.password,
      portalUrl: this.data.importConfig.portalUrl
    })
      .then((courses) => this.previewPortalCourses(courses))
      .catch((error) => {
        wx.showModal({
          title: "需要适配资料",
          content: error.message,
          confirmText: "知道了",
          showCancel: false,
          success: () => {
            wx.pageScrollTo({ scrollTop: 900, duration: 240 });
          }
        });
      })
      .finally(() => this.setData({ loading: false }));
  },

  previewPaste() {
    const courses = parsePastedSchedule(this.data.pasteText, this.data.theme.color);
    if (!courses.length) {
      wx.showToast({ title: "请先粘贴课表内容", icon: "none" });
      return;
    }
    this.setPreviewCourses(courses);
    wx.showToast({ title: "已生成预览", icon: "success" });
  },

  previewPortalCourses(courses) {
    if (!courses.length) {
      wx.showToast({ title: "没有识别到课程", icon: "none" });
      return;
    }
    this.setPreviewCourses(courses);
    wx.pageScrollTo({ scrollTop: 900, duration: 240 });
  },

  setPreviewCourses(courses) {
    const store = getStore();
    const previewCourses = courses.map((course) => enrichCourse(course, store.sectionTimes));
    const previewConflictTexts = this.getImportConflictTexts(previewCourses, this.data.importMode, store);
    this.setData({ previewCourses, previewConflictTexts });
    this.updateImportSummary(previewCourses, this.data.importMode);
  },

  updateImportSummary(courses, mode) {
    const store = getStore();
    const importedKeys = courses.map(courseKey);
    const duplicateCount = store.courses.filter((course) => importedKeys.includes(courseKey(course))).length;
    const oldImportCount = store.courses.filter((course) => course.source === "import").length;
    const textMap = {
      merge: `将导入 ${courses.length} 门课，自动跳过/替换 ${duplicateCount} 条重复课程。`,
      replace: `将先移除 ${oldImportCount} 条旧导入课程，再导入 ${courses.length} 门课。`,
      append: `将直接追加 ${courses.length} 门课，不做去重。`
    };
    this.setData({ importSummary: textMap[mode] || textMap.merge });
  },

  getImportBaseCourses(mode, store, incomingCourses = this.data.previewCourses) {
    if (mode === "replace") {
      return store.courses.filter((course) => course.source !== "import");
    }
    if (mode === "merge") {
      const importedKeys = incomingCourses.map(courseKey);
      return store.courses.filter((course) => (
        course.source !== "import" && !importedKeys.includes(courseKey(course))
      ));
    }
    return store.courses;
  },

  getImportConflictTexts(courses, mode, store = getStore()) {
    const cleanedCourses = courses.map(cleanCourse);
    const conflicts = findBatchCourseConflicts(cleanedCourses, this.getImportBaseCourses(mode, store, cleanedCourses));
    return conflicts.slice(0, 5).map((item) => formatConflict(item.course, item.conflicts[0], store.sectionTimes));
  },

  confirmImportPreview() {
    if (!this.data.previewCourses.length) {
      wx.showToast({ title: "请先生成预览", icon: "none" });
      return;
    }
    const modeTitle = this.data.importModeOptions[this.data.importModeIndex];
    const store = getStore();
    const conflictTexts = this.getImportConflictTexts(this.data.previewCourses, this.data.importMode, store);
    const conflictText = conflictTexts.length ? `\n\n发现 ${conflictTexts.length} 处课程冲突，第一处：${conflictTexts[0]}。` : "";
    wx.showModal({
      title: "确认导入",
      content: `${modeTitle}：${this.data.importSummary}${conflictText}`,
      cancelText: conflictTexts.length ? "先检查" : "取消",
      confirmText: conflictTexts.length ? "仍导入" : "确认",
      success: (res) => {
        if (!res.confirm) return;
        this.mergeImportedCourses(this.data.previewCourses.map(cleanCourse), this.data.importMode);
      }
    });
  },

  mergeImportedCourses(courses, mode = "merge") {
    updateStore((store) => {
      if (mode === "replace") {
        store.courses = store.courses.filter((course) => course.source !== "import").concat(courses);
      } else if (mode === "append") {
        store.courses = store.courses.concat(courses);
      } else {
        const importedKeys = courses.map(courseKey);
        const keptCourses = store.courses.filter((course) => (
          course.source !== "import" && !importedKeys.includes(courseKey(course))
        ));
        store.courses = keptCourses.concat(courses);
      }
      store.importConfig.lastImportAt = new Date().toISOString();
      return store;
    });
    wx.showToast({ title: "导入成功", icon: "success" });
    wx.switchTab({ url: "/pages/week/week" });
  }
});
