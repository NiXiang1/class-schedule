function getDeviceKey() {
  const info = wx.getSystemInfoSync ? wx.getSystemInfoSync() : {};
  return `${info.brand || "wx"}-${info.model || "mini"}-${info.platform || "app"}`;
}

function xorText(text, key) {
  const source = String(text || "");
  const secret = String(key || "njit");
  return source
    .split("")
    .map((char, index) => String.fromCharCode(char.charCodeAt(0) ^ secret.charCodeAt(index % secret.length)))
    .join("");
}

function encryptLocal(text) {
  if (!text) return "";
  return wx.arrayBufferToBase64
    ? wx.arrayBufferToBase64(new Uint8Array(xorText(text, getDeviceKey()).split("").map((char) => char.charCodeAt(0))).buffer)
    : text;
}

function decryptLocal(encoded) {
  if (!encoded || !wx.base64ToArrayBuffer) return "";
  try {
    const buffer = wx.base64ToArrayBuffer(encoded);
    const chars = Array.prototype.map.call(new Uint8Array(buffer), (code) => String.fromCharCode(code)).join("");
    return xorText(chars, getDeviceKey());
  } catch (error) {
    return "";
  }
}

module.exports = {
  encryptLocal,
  decryptLocal
};
