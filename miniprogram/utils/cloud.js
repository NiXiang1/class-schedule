const CLOUD_ENV_ID = "cloud1-d2gmqoqtke7022f28";
const PLACEHOLDER_ENV_ID = "replace-with-your-cloud-env-id";

let initialized = false;

function isCloudReady() {
  return Boolean(
    CLOUD_ENV_ID &&
    CLOUD_ENV_ID !== PLACEHOLDER_ENV_ID
  );
}

function initCloud() {
  if (!isCloudReady() || initialized) return false;
  if (!wx.cloud) return false;
  wx.cloud.init({
    env: CLOUD_ENV_ID,
    traceUser: true
  });
  initialized = true;
  return true;
}

function callCloudFunction(name, data) {
  if (!isCloudReady()) {
    return Promise.reject(new Error("还没有配置云开发环境 ID"));
  }
  if (!wx.cloud) {
    return Promise.reject(new Error("当前项目没有启用云开发能力"));
  }
  initCloud();
  return wx.cloud.callFunction({ name, data });
}

module.exports = {
  CLOUD_ENV_ID,
  isCloudReady,
  initCloud,
  callCloudFunction
};
