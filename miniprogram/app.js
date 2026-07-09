const { ensureStore, applyTheme } = require("./utils/store");
const { initCloud } = require("./utils/cloud");

App({
  globalData: {
    theme: null
  },

  onLaunch() {
    const store = ensureStore();
    this.globalData.theme = store.theme;
    applyTheme(store.theme);

    initCloud();
  }
});
