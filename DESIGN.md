---
name: "南京工程学院课表微信小程序"
description: "A calm iOS-like course schedule tool for fast daily campus use."
colors:
  primary: "#0f766e"
  primary-soft: "#ccfbf1"
  sky-accent: "#2563eb"
  cherry-danger: "#e11d48"
  graphite: "#334155"
  success-green: "#16a34a"
  ink: "#101828"
  text-muted: "#526070"
  text-secondary: "#405164"
  line: "#d7dde5"
  page-top: "#f7fbff"
  page-bg: "#f5f8fb"
  page-bottom: "#f8fafc"
  panel: "#ffffff"
  danger-bg: "#fee4e2"
  warning-bg: "#fff7ed"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Display, PingFang SC, Helvetica Neue, Arial, sans-serif"
    fontSize: "46rpx"
    fontWeight: 850
    lineHeight: 1.12
    letterSpacing: "0"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Display, PingFang SC, Helvetica Neue, Arial, sans-serif"
    fontSize: "33rpx"
    fontWeight: 850
    lineHeight: 1.25
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Display, PingFang SC, Helvetica Neue, Arial, sans-serif"
    fontSize: "27rpx"
    fontWeight: 400
    lineHeight: 1.46
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Display, PingFang SC, Helvetica Neue, Arial, sans-serif"
    fontSize: "25rpx"
    fontWeight: 720
    lineHeight: 1.35
rounded:
  preview-field: "11px"
  preview-button: "12px"
  preview-card: "14px"
  sm: "18rpx"
  md: "22rpx"
  lg: "24rpx"
  xl: "28rpx"
  pill: "999rpx"
spacing:
  xs: "8rpx"
  sm: "14rpx"
  md: "18rpx"
  lg: "24rpx"
  xl: "28rpx"
  screen-x: "28rpx"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.panel}"
    rounded: "{rounded.lg}"
    padding: "0 24rpx"
    height: "92rpx"
    typography: "{typography.title}"
  button-secondary:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.primary}"
    rounded: "{rounded.lg}"
    padding: "0 24rpx"
    height: "92rpx"
    typography: "{typography.title}"
  course-card:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "24rpx"
    typography: "{typography.title}"
  text-field:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "21rpx 22rpx"
    height: "88rpx"
    typography: "{typography.body}"
---

# Design System: 南京工程学院课表微信小程序

## 1. Overview

**Creative North Star: "The Pocket Campus Companion"**

This design system should feel like a small iOS utility that lives quietly in a student's pocket. It is round, calm, and readable; it makes class time, place, and reminders immediately obvious without turning the screen into a poster.

The interface is product-first. Every surface should support a fast task: check today's class, open a course detail, edit a course, or confirm reminder state. Decoration is allowed only when it improves confidence or touch clarity. The system explicitly rejects the anti-references in PRODUCT.md: 花哨, 厚重玻璃拟态, 营销风大卡片, 过度装饰动画, excessive gradients, glowing surfaces, and concept-app theatrics.

**Key Characteristics:**
- iOS-like rounded controls with generous touch targets.
- Soft neutral surfaces with one restrained campus-teal accent.
- Large, readable Chinese text and strong hierarchy.
- Course color appears as a small dot or compact marker, never a thick side stripe.
- Motion is weak and tactile: press feedback only, no decorative entrance choreography.

## 2. Colors

The palette is a restrained cool-neutral system carried by one deep teal accent. It should feel fresh in daylight, legible in hallways, and calm when checked quickly before class.

### Primary
- **Campus Teal**: The main action and selection color. Use for primary buttons, active tab color, today's status, course reminder affordances, and tiny course markers. It should remain rare enough to guide attention.
- **Campus Teal Mist**: The soft selected state and tag fill. Use for chips, current-week cues, and low-intensity status panels.

### Secondary
- **Sky Signal**: Reserved for informational states such as logs, dry-run markers, or secondary status categories. Do not use it as decoration.
- **Cherry Alert**: Used for reminder authorization prompts, failed states, and destructive attention. It must be paired with clear text, not used as a vague highlight.
- **Success Green**: Used only for successful sync, enabled cloud state, and positive completion.

### Neutral
- **Ink**: Main text and course names.
- **Slate Text**: Secondary text, labels, metadata, and form helper copy.
- **Quiet Line**: Borders and dividers.
- **Cool Page**: The app background gradient from near-white to cool gray-blue.
- **White Panel**: Cards, forms, course cards, and elevated panels.

### Named Rules

**The One Accent Rule.** Campus Teal is the voice of the app. Any screen that starts using multiple saturated colors as decoration is off-brand.

**The No Heavy Glass Rule.** Panels may be translucent in spirit, but they must read as clean iOS surfaces. Heavy blur, glowing gradients, and frosted poster effects are forbidden.

**The Dot, Not Stripe Rule.** Course color may appear as a small dot, pill, or compact marker. Thick `border-left` accent stripes are prohibited on core course cards.

## 3. Typography

**Display Font:** System stack with SF Pro Display first, then PingFang SC and standard sans-serif fallbacks.
**Body Font:** Same system stack.
**Label/Mono Font:** No separate label or mono family.

**Character:** One familiar product sans does all the work. The typography should feel native to iOS and WeChat: clear, compact, and predictable, with enough weight to make course names easy to scan.

### Hierarchy
- **Display** (850, 46rpx, 1.12): Page titles such as 今天的课, 本周课表, 课程详情, 新增课程.
- **Headline** (850, 33rpx, 1.25): Course names, primary card titles, and important panel headers.
- **Title** (800-850, 29-31rpx, 1.3): Section titles, detail values, and button text.
- **Body** (400-500, 25-27rpx, 1.46-1.5): Subtitles, course metadata, explanatory text, and helper copy.
- **Label** (720-760, 23-25rpx, no uppercase tracking): Field labels, chips, tags, and compact status text.

### Named Rules

**The No Tiny Metadata Rule.** Metadata may be secondary, but it cannot be whisper-small. Course time, classroom, and teacher text should stay at or above 25rpx unless the weekly grid physically requires a smaller size.

**The No Display Labels Rule.** Inputs, buttons, and tags use product weights and sizes. Never use decorative display styling for UI labels.

## 4. Elevation

The system uses tonal layering first and shadows second. Most panels sit on a cool page background with a thin border and a very light shadow. The effect should be tactile, not floating. Depth is there to separate touchable surfaces, not to create a dramatic glass stack.

### Shadow Vocabulary
- **Panel Lift** (`0 6rpx 14rpx rgba(15, 23, 42, 0.05)`): Default for cards and forms.
- **Course Grid Lift** (`0 8rpx 18rpx rgba(15, 23, 42, 0.08)`): Only for compact colored course blocks in the weekly timetable where separation is necessary.
- **Soft Marker Halo** (`0 0 0 8rpx rgba(15, 118, 110, 0.1)`): Tiny course dots or status dots only.

### Named Rules

**The Surface First Rule.** Prefer background, border, and spacing before adding shadow. If a card needs a giant shadow to be readable, the layout is wrong.

**The No Ghost-Card Rule.** Do not pair a decorative one-pixel border with a large blur shadow. Borders are structural; shadows are subtle.

## 5. Components

### Buttons
- **Shape:** Rounded iOS-style rectangle (24rpx).
- **Primary:** Campus Teal background with white text, 92rpx minimum height, bold centered label.
- **Secondary:** White panel background, Campus Teal text, thin teal border, same height as primary.
- **Danger:** Soft red background with dark red text, same shape and height as other buttons.
- **Active State:** Press feedback uses `scale(0.985)` and slight opacity reduction. No bounce, no elastic animation.

### Chips
- **Style:** Full pill (999rpx), Campus Teal text, Campus Teal Mist fill, compact padding.
- **Use:** Week type, source labels, status labels, and simple action prompts.
- **Rule:** Chips are not decorative confetti. They must communicate state or category.

### Cards / Containers
- **Corner Style:** Round but controlled (28rpx for main panels and course cards).
- **Background:** White panel or high-opacity white. Avoid smoky glass.
- **Shadow Strategy:** Panel Lift only.
- **Border:** Thin cool line. No thick colored side borders on core cards.
- **Internal Padding:** 24rpx for normal cards and forms, 26-28rpx for detail hero cards.

### Inputs / Fields
- **Style:** White fill, thin cool border, 22rpx radius, 88rpx minimum height.
- **Text:** 29rpx input text, placeholder color strong enough to read.
- **Focus:** Keep native WeChat focus behavior; do not invent custom controls.
- **Error / Disabled:** Use inline explanation and existing semantic colors rather than hidden-only color changes.

### Navigation
- **Style:** Native WeChat top bar plus tab bar. Selected tab uses Campus Teal; inactive tabs use muted slate.
- **Mobile Treatment:** Five tabs maximum. Do not add decorative nav chrome or custom scrollbars.

### Course Card
- **Character:** The signature surface of the app.
- **Structure:** Course name first, time and section second, location and teacher third, optional note last.
- **Color Use:** Small course dot or compact marker. The card remains white so text stays readable.
- **Interaction:** Entire card is tappable and uses light press feedback.

### Weekly Course Block
- **Character:** Dense but readable.
- **Structure:** Narrow colored vertical card inside a seven-day grid.
- **Text:** Larger than typical dense metadata when possible, white on saturated course color.
- **Rule:** If text no longer fits, reduce content before reducing font below legibility.

## 6. Do's and Don'ts

### Do:
- **Do** preserve the iOS-like personality: round, clean, familiar, and quiet.
- **Do** keep the primary path obvious: today's class, time, place, and reminder state first.
- **Do** use Campus Teal for primary actions, selected states, and meaningful status.
- **Do** use white panels, cool page backgrounds, and thin borders for structure.
- **Do** keep touch targets large: primary controls should be around 88-92rpx high.
- **Do** keep Chinese text readable: course names around 32-33rpx, metadata around 25rpx, page titles around 46rpx.
- **Do** show course color with small dots, compact markers, or full weekly course blocks where needed.

### Don't:
- **Don't** make the interface 花哨.
- **Don't** use 厚重玻璃拟态, heavy blur, glow stacks, or smoky translucent cards.
- **Don't** create 营销风大卡片堆叠 or landing-page-style hero sections.
- **Don't** add 过度装饰动画. Motion is for touch feedback and state change only.
- **Don't** use thick `border-left` or `border-right` colored accent stripes on core cards.
- **Don't** sacrifice contrast for softness. Muted text must remain readable on tinted backgrounds.
- **Don't** introduce multiple unrelated accent colors on one screen.
- **Don't** change business logic while polishing UI.
