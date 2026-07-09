const FALLBACK_COLOR = "#0f766e";

function expandHex(value) {
  const text = String(value || "").trim();
  if (/^#[0-9a-fA-F]{3}$/.test(text)) {
    return `#${text[1]}${text[1]}${text[2]}${text[2]}${text[3]}${text[3]}`.toLowerCase();
  }
  if (/^#[0-9a-fA-F]{6}$/.test(text)) {
    return text.toLowerCase();
  }
  return "";
}

function hexToRgb(value) {
  const hex = expandHex(value);
  if (!hex) return null;
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16)
  };
}

function toHex(num) {
  return Math.max(0, Math.min(255, Math.round(num))).toString(16).padStart(2, "0");
}

function mixWithWhite(rgb, whiteAmount) {
  const amount = Math.max(0, Math.min(1, whiteAmount));
  return `#${toHex(rgb.r + (255 - rgb.r) * amount)}${toHex(rgb.g + (255 - rgb.g) * amount)}${toHex(rgb.b + (255 - rgb.b) * amount)}`;
}

function rgba(rgb, alpha) {
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

function normalizeTheme(theme = {}, options = {}) {
  const rawColor = String(theme.color || "").trim();
  const resolvedColor = expandHex(rawColor) || FALLBACK_COLOR;
  const color = options.preserveColorInput ? rawColor : resolvedColor;
  const rgb = hexToRgb(resolvedColor);
  const soft = options.deriveSoft ? mixWithWhite(rgb, 0.84) : (expandHex(theme.soft) || mixWithWhite(rgb, 0.84));
  const next = {
    ...theme,
    color,
    soft,
    border: rgba(rgb, 0.18),
    halo: rgba(rgb, 0.1),
    selected: rgba(rgb, 0.14)
  };

  next.vars = [
    `--theme-color: ${resolvedColor}`,
    `--theme-soft: ${next.soft}`,
    `--theme-border: ${next.border}`,
    `--theme-halo: ${next.halo}`,
    `--theme-selected: ${next.selected}`
  ].join("; ");

  return next;
}

module.exports = {
  normalizeTheme
};
